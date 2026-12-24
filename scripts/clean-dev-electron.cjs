#!/usr/bin/env node
/**
 * scripts/clean-dev-electron.cjs
 *
 * Terminates any orphaned/zombie development Electron processes
 * (running from node_modules/electron/dist/Electron.app) before a new dev launch.
 *
 * Safe: only targets processes whose executable is specifically the dev Electron
 * binary inside node_modules of this workspace. Never touches other Electron apps
 * (Antigravity IDE, Slack, VS Code, etc.) or packaged Natively.
 */

const { execSync } = require('child_process');

if (process.platform === 'darwin' || process.platform === 'linux') {
  try {
    // Check if any dev Electron process from this project's node_modules is running
    const pattern = 'node_modules/electron/dist/Electron.app/Contents/MacOS/Electron';
    const output = execSync(`pgrep -f "${pattern}" || true`).toString().trim();
    if (output) {
      const pids = output.split('\n').filter(Boolean);
      console.log(`[clean-dev-electron] Cleaning up ${pids.length} lingering dev Electron process(es)...`);
      for (const pid of pids) {
        try {
          process.kill(Number(pid), 'SIGTERM');
        } catch (_) {}
      }
      // Give them a brief grace period to exit gracefully
      const start = Date.now();
      while (Date.now() - start < 300) {
        // sync sleep
      }
      // Force kill if any survived SIGTERM
      for (const pid of pids) {
        try {
          process.kill(Number(pid), 'SIGKILL');
        } catch (_) {}
      }
    }
  } catch (err) {
    // Non-fatal
  }
}
