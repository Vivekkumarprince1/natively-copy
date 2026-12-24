// electron/services/__tests__/PhoneMirrorScreenshotSync.test.mjs
import { test, describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import os from 'node:os';
import fs from 'node:fs';
import Module from 'node:module';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const COMPILED_HELPER = path.resolve(__dirname, '../../../dist-electron/electron/ScreenshotHelper.js');
const COMPILED_MIRROR = path.resolve(__dirname, '../../../dist-electron/electron/services/PhoneMirrorService.js');
const COMPILED_CLIENT = path.resolve(__dirname, '../../../dist-electron/electron/services/phoneMirrorClient.js');

describe('PhoneMirror and Screenshot Integration', () => {
  let tmpDir;
  let ScreenshotHelper;
  let PhoneMirrorService;
  let PHONE_MIRROR_HTML;

  before(async () => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pm-ss-sync-'));

    const fakeElectron = {
      app: {
        getPath(name) {
          return tmpDir;
        }
      },
      desktopCapturer: {
        async getSources() {
          return [];
        }
      },
      screen: {
        getPrimaryDisplay() {
          return { id: 1, bounds: { x: 0, y: 0, width: 1440, height: 900 }, scaleFactor: 2 };
        },
        getAllDisplays() {
          return [{ id: 1, bounds: { x: 0, y: 0, width: 1440, height: 900 }, scaleFactor: 2 }];
        }
      },
      systemPreferences: {
        getMediaAccessStatus() {
          return 'granted';
        }
      },
      nativeImage: {
        createFromPath() {
          return {
            isEmpty: () => false,
            getSize: () => ({ width: 200, height: 100 }),
            resize: () => ({
              toDataURL: () => 'data:image/png;base64,mockpreview'
            })
          };
        }
      }
    };

    const origLoad = Module._load;
    Module._load = function (request, parent, isMain) {
      if (request === 'electron') {
        return fakeElectron;
      }
      return origLoad.apply(this, arguments);
    };

    const helperMod = await import(`${COMPILED_HELPER}?t=${Date.now()}`);
    ScreenshotHelper = helperMod.ScreenshotHelper;

    const mirrorMod = await import(`${COMPILED_MIRROR}?t=${Date.now()}`);
    PhoneMirrorService = mirrorMod.PhoneMirrorService;

    const clientMod = await import(`${COMPILED_CLIENT}?t=${Date.now()}`);
    PHONE_MIRROR_HTML = clientMod.PHONE_MIRROR_HTML;
  });

  after(() => {
    try {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    } catch {}
  });

  test('ScreenshotHelper.saveImageToQueue saves buffer and pushes to queue', async () => {
    const helper = new ScreenshotHelper('queue');
    const dummyBuffer = Buffer.from('test-image-content-png', 'utf8');

    const savedPath = await helper.saveImageToQueue(dummyBuffer);
    assert.ok(fs.existsSync(savedPath), 'Saved file must exist on disk');
    const readBack = fs.readFileSync(savedPath, 'utf8');
    assert.equal(readBack, 'test-image-content-png');

    const queue = helper.getScreenshotQueue();
    assert.ok(queue.includes(savedPath), 'Saved image path must be in screenshot queue');
  });

  test('ScreenshotHelper.saveImageToQueue respects MAX_SCREENSHOTS cap (5)', async () => {
    const helper = new ScreenshotHelper('queue');
    const paths = [];
    for (let i = 0; i < 7; i++) {
      const p = await helper.saveImageToQueue(Buffer.from(`image-${i}`));
      paths.push(p);
    }
    const queue = helper.getScreenshotQueue();
    assert.equal(queue.length, 5, 'Queue length must be capped at 5');
    assert.equal(queue[queue.length - 1], paths[paths.length - 1], 'Latest image must be in queue');
    assert.ok(!queue.includes(paths[0]), 'Oldest image must be evicted from queue');
  });

  test('PhoneMirrorService.publishAck broadcasts preview when provided', () => {
    const pm = PhoneMirrorService.getInstance();
    let published = null;
    pm.isRunning = () => true;
    pm.broadcast = (event) => {
      published = event;
    };

    pm.publishAck('screenshot', 'Screenshot captured — queued for AI', 'data:image/png;base64,abc123preview');
    assert.ok(published);
    assert.equal(published.type, 'ack');
    assert.equal(published.action, 'screenshot');
    assert.equal(published.preview, 'data:image/png;base64,abc123preview');
  });

  test('phoneMirrorClient HTML contains camera upload button, file input, and preview rendering', () => {
    assert.ok(PHONE_MIRROR_HTML.includes('id="screenshotBtn"'), 'Must contain desktop screenshot button');
    assert.ok(PHONE_MIRROR_HTML.includes('id="cameraUploadBtn"'), 'Must contain mobile photo upload button');
    assert.ok(PHONE_MIRROR_HTML.includes('id="phoneCameraInput"'), 'Must contain file input for camera/gallery');
    assert.ok(PHONE_MIRROR_HTML.includes('accept="image/*"'), 'File input must accept images');
    assert.ok(PHONE_MIRROR_HTML.includes("type: 'upload-image'"), 'Must send upload-image command');
    assert.ok(PHONE_MIRROR_HTML.includes('Screenshot Preview'), 'Must render thumbnail preview on screenshot-queued cards');
  });
});
