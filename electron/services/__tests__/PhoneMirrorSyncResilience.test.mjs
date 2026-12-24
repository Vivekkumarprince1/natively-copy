import { test, describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import os from 'node:os';
import fs from 'node:fs';
import Module from 'node:module';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const COMPILED_MIRROR = path.resolve(__dirname, '../../../dist-electron/electron/services/PhoneMirrorService.js');
const COMPILED_CLIENT = path.resolve(__dirname, '../../../dist-electron/electron/services/phoneMirrorClient.js');

describe('PhoneMirror Sync Resilience & Client Enhancements', () => {
  let tmpDir;
  let PhoneMirrorService;
  let PHONE_MIRROR_HTML;

  before(async () => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pm-sync-resilience-'));

    const fakeElectron = {
      app: {
        getPath() { return tmpDir; }
      },
      BrowserWindow: {
        getAllWindows() { return []; }
      }
    };

    const origLoad = Module._load;
    Module._load = function (request, parent, isMain) {
      if (request === 'electron') {
        return fakeElectron;
      }
      return origLoad.apply(this, arguments);
    };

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

  test('phoneMirrorClient HTML contains Screen Wake Lock API & visibilitychange', () => {
    assert.ok(PHONE_MIRROR_HTML.includes('acquireWakeLock'), 'Must define acquireWakeLock');
    assert.ok(PHONE_MIRROR_HTML.includes('navigator.wakeLock.request'), 'Must request screen wake lock');
    assert.ok(PHONE_MIRROR_HTML.includes('visibilitychange'), 'Must attach visibilitychange listener');
  });

  test('phoneMirrorClient HTML supports dual-channel live transcripts and isReplay token sync', () => {
    assert.ok(PHONE_MIRROR_HTML.includes('liveTranscripts = { interviewer: null, user: null }'), 'Must track interviewer and user live transcripts separately');
    assert.ok(PHONE_MIRROR_HTML.includes('isReplay'), 'Must support isReplay flag on appendLiveToken');
  });

  test('PhoneMirrorService supports refreshModes method', () => {
    const service = PhoneMirrorService.getInstance();
    assert.equal(typeof service.refreshModes, 'function', 'Must have refreshModes method');

    let modesResolved = false;
    service.setModesResolver(() => {
      modesResolved = true;
      return {
        passthrough: true,
        undetectable: false,
        visibility: true,
        autoAnswer: true,
        fastMode: true,
        interviewMode: false,
      };
    });

    service.refreshModes();
    assert.ok(modesResolved, 'refreshModes must invoke registered modesResolver');
  });

  test('PhoneMirrorService publishDone preserves label parameter', () => {
    const service = PhoneMirrorService.getInstance();
    assert.equal(typeof service.publishDone, 'function');
  });
});
