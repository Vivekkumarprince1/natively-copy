/**
 * Stealth Preload Script for Natively Embedded Browser
 *
 * Runs at document-start before any page scripts or iframes execute.
 * Masks Chromium/Electron automation signals, strips navigator.webdriver,
 * polyfills standard window.chrome APIs, and emulates genuine Chrome client hints.
 *
 * Essential for bypassing Cloudflare Turnstile bot detection on login pages
 * (ChatGPT, Grok, Claude, Google OAuth, etc.).
 */

function applyStealth(win: any) {
  if (!win) return;

  // 1. Remove and mask navigator.webdriver to false (standard Chrome behavior, NOT undefined)
  try {
    if (win.Navigator && win.Navigator.prototype) {
      if (win.navigator.webdriver === true) {
        delete win.Navigator.prototype.webdriver;
        Object.defineProperty(win.Navigator.prototype, 'webdriver', {
          get: function() { return false; },
          configurable: true,
          enumerable: true
        });
      }
    }
    if (win.navigator && win.navigator.webdriver === true) {
      delete win.navigator.webdriver;
      Object.defineProperty(win.navigator, 'webdriver', {
        get: function() { return false; },
        configurable: true,
        enumerable: true
      });
    }
  } catch (e) {}

  // 2. Realistic window.chrome object (without extension-only APIs that trigger bot detection)
  try {
    if (!win.chrome) {
      win.chrome = {};
    }
    var winChrome = win.chrome;

    if (!winChrome.app) {
      winChrome.app = {
        isInstalled: false,
        InstallState: { DISABLED: 'disabled', INSTALLED: 'installed', NOT_INSTALLED: 'not_installed' },
        RunningState: { CANNOT_RUN: 'cannot_run', READY_TO_RUN: 'ready_to_run', RUNNING: 'running' },
        getDetails: function() { return null; },
        getIsInstalled: function() { return false; },
        installState: function() {},
        runningState: function() { return 'cannot_run'; }
      };
    }

    if (!winChrome.csi) {
      winChrome.csi = function() {
        return {
          onloadT: Date.now(),
          pageT: Date.now(),
          startE: Date.now(),
          tran: 15
        };
      };
    }

    if (!winChrome.loadTimes) {
      winChrome.loadTimes = function() {
        var now = Date.now() / 1000;
        return {
          commitLoadTime: now,
          connectionInfo: 'h2',
          finishDocumentLoadTime: now,
          finishLoadTime: now,
          firstPaintAfterLoadTime: 0,
          firstPaintTime: now,
          navigationType: 'Other',
          npnNegotiatedProtocol: 'h2',
          requestTime: now - 0.05,
          startLoadTime: now - 0.05,
          wasAlternateProtocolAvailable: false,
          wasFetchedViaSpdy: true,
          wasNpnNegotiated: true
        };
      };
    }
  } catch (e) {}

  // 3. UserAgentData matching underlying Chromium version
  try {
    if (win.navigator && win.navigator.userAgentData) {
      var isMacPlatform = /mac/i.test(win.navigator.platform || win.navigator.userAgent);
      var match = win.navigator.userAgent.match(/Chrome\/(\d+)/);
      var chromeMajor = match ? match[1] : '150';

      var cleanBrands = [
        { brand: 'Google Chrome', version: chromeMajor },
        { brand: 'Chromium', version: chromeMajor },
        { brand: 'Not?A_Brand', version: '24' }
      ];

      var uad = {
        brands: cleanBrands,
        mobile: false,
        platform: isMacPlatform ? 'macOS' : 'Windows',
        getHighEntropyValues: function(hints: any) {
          return Promise.resolve({
            architecture: isMacPlatform ? 'arm' : 'x86',
            bitness: '64',
            brands: cleanBrands,
            fullVersionList: [
              { brand: 'Google Chrome', version: chromeMajor + '.0.7871.47' },
              { brand: 'Chromium', version: chromeMajor + '.0.7871.47' },
              { brand: 'Not?A_Brand', version: '24.0.0.0' }
            ],
            mobile: false,
            model: '',
            platform: isMacPlatform ? 'macOS' : 'Windows',
            platformVersion: isMacPlatform ? '15.0.0' : '10.0.0'
          });
        },
        toJSON: function() {
          return {
            brands: cleanBrands,
            mobile: false,
            platform: isMacPlatform ? 'macOS' : 'Windows'
          };
        }
      };

      Object.defineProperty(win.navigator, 'userAgentData', {
        get: function() { return uad; },
        configurable: true,
        enumerable: true
      });
    }
  } catch (e) {}

  // 4. Ensure window.outerWidth and window.outerHeight are never 0 in webview guests
  try {
    if (win.outerWidth === 0) {
      Object.defineProperty(win, 'outerWidth', {
        get: function() { return win.innerWidth || 1280; },
        configurable: true
      });
    }
    if (win.outerHeight === 0) {
      Object.defineProperty(win, 'outerHeight', {
        get: function() { return win.innerHeight || 800; },
        configurable: true
      });
    }
  } catch (e) {}

  // 5. Normal permissions query
  try {
    if (win.navigator && win.navigator.permissions && win.navigator.permissions.query) {
      var origQuery = win.navigator.permissions.query.bind(win.navigator.permissions);
      win.navigator.permissions.query = function(params: any) {
        if (params && params.name === 'notifications') {
          return Promise.resolve({
            state: typeof Notification !== 'undefined' ? Notification.permission : 'default',
            onchange: null
          });
        }
        return origQuery(params);
      };
    }
  } catch (e) {}
}

// Apply directly in current context
try {
  applyStealth(typeof window !== 'undefined' ? window : globalThis);
} catch (e) {}

// Also execute in main world via webFrame if available
try {
  const electron = typeof require === 'function' ? require('electron') : null;
  const webFrame = electron?.webFrame;
  if (webFrame && typeof webFrame.executeJavaScript === 'function') {
    const fnStr = applyStealth.toString();
    webFrame.executeJavaScript(`(${fnStr})(window);`).catch(() => {});
  }
} catch (err) {}
