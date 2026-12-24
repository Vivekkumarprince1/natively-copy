import { spawn, execSync, type ChildProcess } from 'child_process';
import { EventEmitter } from 'events';
import * as fs from 'fs';
import * as path from 'path';

export type AutoTypeState = 'idle' | 'countdown' | 'typing' | 'done' | 'cancelled' | 'error';

export interface AutoTypeOptions {
  mode?: 'char' | 'line';
  charDelayMs?: number;
  lineDelayMs?: number;
  countdownSec?: number;
}

export interface AutoTypeStatus {
  state: AutoTypeState;
  countdown?: number;
  progress?: number;
  error?: string;
  needsPermission?: boolean;
}

/**
 * AutoTypeService: Simulates keyboard typing directly at the OS level to insert
 * code letter-by-letter into the user's active window/editor.
 *
 * Why this is needed:
 * Online coding assessments and proctoring environments track the clipboard and
 * 'paste' events (preventing pasting from external apps like Natively).
 * Simulating native OS keystrokes letter-by-letter dispatches real keydown/keypress/input events
 * without triggering any clipboard or paste security hooks.
 */
export class AutoTypeService extends EventEmitter {
  private static instance: AutoTypeService | null = null;

  private activeChildProcess: ChildProcess | null = null;
  private countdownTimer: NodeJS.Timeout | null = null;
  private statusResetTimer: NodeJS.Timeout | null = null;
  private currentStatus: AutoTypeStatus = { state: 'idle' };
  private pendingPromiseResolve: ((res: { success: boolean; error?: string; needsPermission?: boolean }) => void) | null = null;

  private constructor() {
    super();
  }

  public static getInstance(): AutoTypeService {
    if (!AutoTypeService.instance) {
      AutoTypeService.instance = new AutoTypeService();
    }
    return AutoTypeService.instance;
  }

  public getStatus(): AutoTypeStatus {
    return { ...this.currentStatus };
  }

  private setStatus(status: AutoTypeStatus): void {
    this.currentStatus = status;
    this.emit('status', this.currentStatus);

    if (status.state === 'done' || status.state === 'cancelled' || status.state === 'error') {
      if (this.statusResetTimer) clearTimeout(this.statusResetTimer);
      const timeoutMs = status.state === 'error' ? 8000 : 3500;
      this.statusResetTimer = setTimeout(() => {
        if (this.currentStatus.state === status.state) {
          this.currentStatus = { state: 'idle' };
          this.emit('status', this.currentStatus);
        }
      }, timeoutMs);
      if (typeof this.statusResetTimer.unref === 'function') {
        this.statusResetTimer.unref();
      }
    }
  }

  /**
   * Check if the app has macOS Accessibility trust.
   */
  public checkPermission(): boolean {
    if (process.platform === 'win32') return true;
    if (process.platform !== 'darwin') return false;
    try {
      const { systemPreferences } = require('electron');
      return systemPreferences?.isTrustedAccessibilityClient ? systemPreferences.isTrustedAccessibilityClient(false) : true;
    } catch {
      return true;
    }
  }

  /**
   * Request macOS Accessibility permission via system dialog.
   */
  public requestPermission(): boolean {
    if (process.platform === 'win32') return true;
    if (process.platform !== 'darwin') return false;
    try {
      const { systemPreferences } = require('electron');
      return systemPreferences?.isTrustedAccessibilityClient ? systemPreferences.isTrustedAccessibilityClient(true) : false;
    } catch {
      return false;
    }
  }

  /**
   * Open macOS Privacy & Security > Accessibility pane.
   */
  public openAccessibilitySettings(): void {
    if (process.platform !== 'darwin') return;
    try {
      const { shell } = require('electron');
      shell.openExternal('x-apple.systempreferences:com.apple.preference.security?Privacy_Accessibility');
    } catch (e) {
      console.error('[AutoTypeService] Failed to open accessibility settings:', e);
    }
  }

  /**
   * Cancel any in-progress typing or countdown.
   */
  public cancel(): void {
    if (this.countdownTimer) {
      clearInterval(this.countdownTimer);
      this.countdownTimer = null;
    }
    if (this.activeChildProcess) {
      try {
        if (process.platform === 'win32' && this.activeChildProcess.pid) {
          spawn('taskkill', ['/pid', String(this.activeChildProcess.pid), '/f', '/t']);
        } else {
          this.activeChildProcess.kill('SIGTERM');
        }
      } catch (_) {}
      this.activeChildProcess = null;
    }
    if (this.pendingPromiseResolve) {
      const r = this.pendingPromiseResolve;
      this.pendingPromiseResolve = null;
      r({ success: false, error: 'Auto-type cancelled' });
    }
    console.log('[AutoTypeService] Auto-type cancelled');
    this.setStatus({ state: 'cancelled' });
  }

  /**
   * Start typing the specified code letter-by-letter into the active window.
   */
  public async typeText(
    text: string,
    options?: AutoTypeOptions,
  ): Promise<{ success: boolean; error?: string; needsPermission?: boolean }> {
    const trimmed = text != null ? String(text) : '';
    if (!trimmed.trim()) {
      return { success: false, error: 'No code provided to type' };
    }

    // Cancel any existing run
    this.cancel();

    const countdownSec = Math.max(0, options?.countdownSec ?? 2);
    const mode = options?.mode || 'char';
    const charDelayMs = options?.charDelayMs ?? 12;
    const lineDelayMs = options?.lineDelayMs ?? 20;

    console.log(`[AutoTypeService] Starting letter-by-letter auto-type: mode=${mode}, charDelay=${charDelayMs}ms, countdownSec=${countdownSec}s, length=${trimmed.length} chars`);

    return new Promise((resolve) => {
      this.pendingPromiseResolve = (res) => {
        this.pendingPromiseResolve = null;
        resolve(res);
      };

      let remaining = countdownSec;

      if (remaining > 0) {
        this.setStatus({ state: 'countdown', countdown: remaining });

        this.countdownTimer = setInterval(() => {
          remaining -= 1;
          if (remaining > 0) {
            console.log(`[AutoTypeService] Countdown: ${remaining}s...`);
            this.setStatus({ state: 'countdown', countdown: remaining });
          } else {
            if (this.countdownTimer) {
              clearInterval(this.countdownTimer);
              this.countdownTimer = null;
            }
            this.executeTyping(trimmed, { mode, charDelayMs, lineDelayMs })
              .then((res) => {
                if (this.pendingPromiseResolve) {
                  this.pendingPromiseResolve(res);
                }
              })
              .catch((err) => {
                if (this.pendingPromiseResolve) {
                  this.pendingPromiseResolve({ success: false, error: err.message });
                }
              });
          }
        }, 1000);
        if (typeof this.countdownTimer.unref === 'function') {
          this.countdownTimer.unref();
        }
      } else {
        this.executeTyping(trimmed, { mode, charDelayMs, lineDelayMs })
          .then((res) => {
            if (this.pendingPromiseResolve) {
              this.pendingPromiseResolve(res);
            }
          })
          .catch((err) => {
            if (this.pendingPromiseResolve) {
              this.pendingPromiseResolve({ success: false, error: err.message });
            }
          });
      }
    });
  }

  public getAutotypeMacBinary(): string | null {
    if (process.platform !== 'darwin') return null;
    const candidates = [
      path.join(__dirname, '../../bin/autotype-mac'),
      path.join(__dirname, '../bin/autotype-mac'),
      path.join(__dirname, 'bin/autotype-mac'),
      path.join(process.cwd(), 'bin/autotype-mac'),
      typeof (process as any).resourcesPath === 'string'
        ? path.join((process as any).resourcesPath, 'bin/autotype-mac')
        : null,
    ].filter(Boolean) as string[];

    for (const p of candidates) {
      try {
        if (fs.existsSync(p)) {
          return p;
        }
      } catch (_) {}
    }

    // If not yet compiled, compile on the fly using clang
    try {
      const src = path.join(__dirname, '../../scripts/autotype-mac.c');
      const target = path.join(__dirname, '../../bin/autotype-mac');
      if (fs.existsSync(src)) {
        fs.mkdirSync(path.dirname(target), { recursive: true });
        execSync(
          `clang -O3 -framework ApplicationServices -framework CoreFoundation "${src}" -o "${target}" && chmod +x "${target}"`,
          { stdio: 'ignore' }
        );
        if (fs.existsSync(target)) return target;
      }
    } catch (e) {
      console.warn('[AutoTypeService] On-the-fly clang compilation skipped:', e);
    }

    return null;
  }

  private executeTyping(
    text: string,
    opts: { mode: 'char' | 'line'; charDelayMs: number; lineDelayMs: number },
  ): Promise<{ success: boolean; error?: string; needsPermission?: boolean }> {
    return new Promise((resolve) => {
      this.setStatus({ state: 'typing' });
      console.log(`[AutoTypeService] Executing letter-by-letter keystrokes (delay=${opts.charDelayMs}ms, chars=${text.length})`);

      if (process.platform === 'darwin') {
        const autotypeBin = this.getAutotypeMacBinary();
        if (autotypeBin) {
          console.log(`[AutoTypeService] Launching native autotype-mac binary: ${autotypeBin}`);
          const child = spawn(autotypeBin, ['--delay-ms', String(opts.charDelayMs)], {
            stdio: ['pipe', 'pipe', 'pipe'],
          });

          this.activeChildProcess = child;

          let stderr = '';
          child.stderr?.on('data', (d) => {
            stderr += d.toString();
          });

          child.stdin?.write(text);
          child.stdin?.end();

          child.on('close', (code, signal) => {
            this.activeChildProcess = null;
            if (signal === 'SIGTERM') {
              console.log('[AutoTypeService] autotype-mac terminated by SIGTERM (cancelled)');
              this.setStatus({ state: 'cancelled' });
              resolve({ success: false, error: 'Auto-type cancelled' });
            } else if (code === 0) {
              console.log('[AutoTypeService] autotype-mac successfully typed all characters letter-by-letter!');
              this.setStatus({ state: 'done' });
              resolve({ success: true });
            } else {
              const err = stderr.trim() || `Process exited with code ${code}`;
              console.error('[AutoTypeService] autotype-mac error:', err);
              // Fallback to AppleScript if native binary encountered an issue
              this.executeAppleScriptTyping(text, opts, resolve);
            }
          });

          child.on('error', (err) => {
            this.activeChildProcess = null;
            console.error('[AutoTypeService] autotype-mac spawn error, falling back to AppleScript:', err);
            this.executeAppleScriptTyping(text, opts, resolve);
          });
          return;
        }

        // Fallback: AppleScript letter-by-letter typing
        this.executeAppleScriptTyping(text, opts, resolve);
      } else if (process.platform === 'win32') {
        const psScript = `
$json = [Console]::In.ReadToEnd() | ConvertFrom-Json
$chars = $json.text.ToCharArray()
Add-Type -AssemblyName System.Windows.Forms
foreach ($c in $chars) {
    if ($c -eq "\`n") {
        [System.Windows.Forms.SendKeys]::SendWait("{ENTER}")
        Start-Sleep -Milliseconds ${opts.lineDelayMs}
    } elseif ($c -eq "\`r") {
        # ignore CR
    } elseif ($c -eq "\`t") {
        [System.Windows.Forms.SendKeys]::SendWait("{TAB}")
        Start-Sleep -Milliseconds ${opts.charDelayMs}
    } else {
        $escaped = "$c" -replace '[+^%~(){}[\]]', '{$&}'
        [System.Windows.Forms.SendKeys]::SendWait($escaped)
        Start-Sleep -Milliseconds ${opts.charDelayMs}
    }
}
`;
        const payload = JSON.stringify({ text });
        const child = spawn('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', psScript], {
          stdio: ['pipe', 'pipe', 'pipe'],
        });

        this.activeChildProcess = child;

        let stderr = '';
        child.stderr?.on('data', (d) => {
          stderr += d.toString();
        });

        child.stdin?.write(payload);
        child.stdin?.end();

        child.on('close', (code) => {
          this.activeChildProcess = null;
          if (code === 0) {
            console.log('[AutoTypeService] Windows letter-by-letter typing completed successfully');
            this.setStatus({ state: 'done' });
            resolve({ success: true });
          } else {
            const err = stderr.trim() || `Process exited with code ${code}`;
            console.error('[AutoTypeService] PowerShell error:', err);
            this.setStatus({ state: 'error', error: err });
            resolve({ success: false, error: err });
          }
        });

        child.on('error', (err) => {
          this.activeChildProcess = null;
          console.error('[AutoTypeService] PowerShell spawn error:', err);
          this.setStatus({ state: 'error', error: err.message });
          resolve({ success: false, error: err.message });
        });
      } else {
        const err = 'Auto-type is not supported on this platform';
        this.setStatus({ state: 'error', error: err });
        resolve({ success: false, error: err });
      }
    });
  }

  private executeAppleScriptTyping(
    text: string,
    opts: { charDelayMs: number; lineDelayMs: number },
    resolve: (res: { success: boolean; error?: string; needsPermission?: boolean }) => void,
  ): void {
    console.log('[AutoTypeService] Starting AppleScript letter-by-letter typing');
    const delaySec = (Math.max(1, opts.charDelayMs) / 1000).toFixed(3);
    const lineDelaySec = (Math.max(1, opts.lineDelayMs) / 1000).toFixed(3);
    const escapeAppleScript = (str: string) => str.replace(/\\/g, '\\\\').replace(/"/g, '\\"');

    const lines = text.split('\n');
    let script = 'tell application "System Events"\n';
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      if (line.length > 0) {
        script += `  repeat with c in characters of "${escapeAppleScript(line)}"\n`;
        script += `    keystroke c\n`;
        script += `    delay ${delaySec}\n`;
        script += `  end repeat\n`;
      }
      if (i < lines.length - 1) {
        script += `  key code 36\n`; // Return key
        script += `  delay ${lineDelaySec}\n`;
      }
    }
    script += 'end tell\n';

    const child = spawn('osascript', ['-'], {
      stdio: ['pipe', 'pipe', 'pipe'],
    });

    this.activeChildProcess = child;

    let stderr = '';
    child.stderr?.on('data', (d) => {
      stderr += d.toString();
    });

    child.stdin?.write(script);
    child.stdin?.end();

    child.on('close', (code, signal) => {
      this.activeChildProcess = null;
      if (signal === 'SIGTERM') {
        console.log('[AutoTypeService] osascript terminated by SIGTERM (cancelled)');
        this.setStatus({ state: 'cancelled' });
        resolve({ success: false, error: 'Auto-type cancelled' });
      } else if (code === 0) {
        console.log('[AutoTypeService] osascript letter-by-letter typing finished successfully');
        this.setStatus({ state: 'done' });
        resolve({ success: true });
      } else {
        const err = stderr.trim() || `Process exited with code ${code}`;
        console.error('[AutoTypeService] osascript error:', err);
        const isPermError = err.includes('-54') || err.includes('-600') || err.includes('-1743') || /not permitted|permission|not authorized/i.test(err);
        const errorMsg = isPermError
          ? 'Accessibility permission required to type directly into active app. Please grant Accessibility in System Settings.'
          : `Auto-type error: ${err}`;

        this.setStatus({ state: 'error', error: errorMsg, needsPermission: isPermError });
        resolve({ success: false, error: errorMsg, needsPermission: isPermError });
      }
    });

    child.on('error', (err) => {
      this.activeChildProcess = null;
      console.error('[AutoTypeService] osascript spawn error:', err);
      this.setStatus({ state: 'error', error: err.message });
      resolve({ success: false, error: err.message });
    });
  }
}
