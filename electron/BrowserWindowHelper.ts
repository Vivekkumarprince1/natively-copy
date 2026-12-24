import { BrowserWindow, screen, app } from 'electron';
import path from 'node:path';

const isDev = process.env.NODE_ENV === 'development';

const startUrl = isDev
  ? 'http://localhost:5180'
  : `file://${path.join(app.getAppPath(), 'dist/index.html')}`;

export class BrowserWindowHelper {
  private window: BrowserWindow | null = null;
  private contentProtection: boolean = true;
  private isUndetectable: boolean = true;
  private initialUrl: string = 'https://www.google.com';

  constructor() {}

  public getWindow(): BrowserWindow | null {
    return this.window;
  }

  public isVisible(): boolean {
    return !!this.window && !this.window.isDestroyed() && this.window.isVisible();
  }

  public getInitialUrl(): string {
    return this.initialUrl;
  }

  public showWindow(targetUrl?: string): void {
    if (targetUrl) {
      this.initialUrl = targetUrl;
    }

    if (!this.window || this.window.isDestroyed()) {
      this.createWindow(targetUrl);
      return;
    }

    if (targetUrl) {
      try {
        this.window.webContents.send('stealth-browser:navigate', targetUrl);
      } catch (e) {
        console.warn('[BrowserWindowHelper] Failed to send navigate event:', e);
      }
    }

    this.window.setContentProtection(this.contentProtection);
    this.window.show();
    this.window.focus();
  }

  public hideWindow(): void {
    if (this.window && !this.window.isDestroyed()) {
      this.window.hide();
    }
  }

  public toggleWindow(targetUrl?: string): boolean {
    if (this.isVisible()) {
      this.hideWindow();
      return false;
    } else {
      this.showWindow(targetUrl);
      return true;
    }
  }

  public closeWindow(): void {
    if (this.window && !this.window.isDestroyed()) {
      this.window.close();
      this.window = null;
    }
  }

  public setContentProtection(enable: boolean): void {
    if (this.contentProtection === enable) return;
    this.contentProtection = enable;
    if (this.window && !this.window.isDestroyed()) {
      this.window.setContentProtection(enable);
    }
  }

  public syncStealthMode(isUndetectable: boolean): void {
    this.isUndetectable = isUndetectable;
    if (this.window && !this.window.isDestroyed()) {
      this.window.setSkipTaskbar(isUndetectable);
      this.window.setContentProtection(this.contentProtection);
    }
  }

  public setAlwaysOnTop(alwaysOnTop: boolean): void {
    if (this.window && !this.window.isDestroyed()) {
      this.window.setAlwaysOnTop(alwaysOnTop, alwaysOnTop ? 'floating' : 'normal');
    }
  }

  public minimizeWindow(): void {
    if (this.window && !this.window.isDestroyed()) {
      this.window.minimize();
    }
  }

  public maximizeWindow(): void {
    if (this.window && !this.window.isDestroyed()) {
      if (this.window.isMaximized()) {
        this.window.unmaximize();
      } else {
        this.window.maximize();
      }
    }
  }

  private createWindow(urlToLoad?: string): void {
    const primaryDisplay = screen.getPrimaryDisplay();
    const workArea = primaryDisplay.workArea;

    const defaultWidth = Math.min(1080, Math.floor(workArea.width * 0.85));
    const defaultHeight = Math.min(740, Math.floor(workArea.height * 0.85));
    const x = Math.round(workArea.x + (workArea.width - defaultWidth) / 2);
    const y = Math.round(workArea.y + (workArea.height - defaultHeight) / 2);

    const isMac = process.platform === 'darwin';

    this.window = new BrowserWindow({
      width: defaultWidth,
      height: defaultHeight,
      minWidth: 520,
      minHeight: 400,
      x,
      y,
      frame: false,
      transparent: false,
      backgroundColor: '#121214',
      title: 'System Viewer',
      show: false,
      skipTaskbar: this.isUndetectable,
      webPreferences: {
        nodeIntegration: false,
        contextIsolation: true,
        preload: path.join(__dirname, 'preload.js'),
        webviewTag: true,
        backgroundThrottling: false,
      },
    });

    // Enforce content protection unconditionally to guarantee screen-share invisibility
    this.window.setContentProtection(this.contentProtection);

    if (isMac) {
      try {
        const { loadNativeModule } = require('./audio/nativeModuleLoader');
        const native = loadNativeModule();
        if (native && typeof native.applyStealthToWindow === 'function') {
          native.applyStealthToWindow(this.window.getNativeWindowHandle());
        }
      } catch (e) {
        console.warn('[BrowserWindowHelper] applyStealthToWindow error:', e);
      }
    }

    const target = urlToLoad || this.initialUrl;
    this.initialUrl = target;
    const windowUrl = `${startUrl}?window=browser`;

    this.window.loadURL(windowUrl).catch((err) => {
      console.error('[BrowserWindowHelper] Failed to load URL:', err);
    });

    this.window.once('ready-to-show', () => {
      if (this.window && !this.window.isDestroyed()) {
        this.window.setContentProtection(this.contentProtection);
        this.window.show();
        this.window.focus();
        if (target) {
          try {
            this.window.webContents.send('stealth-browser:navigate', target);
          } catch {}
        }
      }
    });

    this.window.on('closed', () => {
      this.window = null;
    });
  }
}
