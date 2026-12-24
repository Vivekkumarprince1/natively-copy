// Regression test for the "pre-warm runs inside the deferred teardown body"
// bug.
//
// Symptom: MicrophoneCapture.stop() used to schedule a setImmediate that
// did TWO things in one body:
//   1. monitor.stop() — release the cpal stream / HAL handle
//   2. this.monitor = new RustMicCapture(...) — pre-warm the next start
// Side effects:
//   - With the awaitable-stop contract from Issue 4, `await capture.stop()`
//     would resolve only after BOTH ran. Pre-warm is wasted work when the
//     wrapper is being destroyed (device swap, aborted init, app quit) —
//     so destroy() would force callers to wait for an FFI constructor that
//     was about to be nulled out anyway.
//   - On `before-quit`, pre-warm would grab the OS mic for a process about
//     to die — leaking a native handle past V8 teardown.
//
// Fix:
//   - Pull pre-warm OUT of the setImmediate body. The body now only does
//     monitor.stop() and resolves the teardown promise.
//   - Pre-warm runs in a separate .then() chained off the teardown promise.
//   - A new `preWarmEnabled` instance flag gates the .then() body.
//   - destroy() flips preWarmEnabled=false BEFORE calling stop() so the
//     post-teardown pre-warm is skipped.
//   - main.ts can also call `disablePreWarm()` directly on a capture in
//     contexts where the wrapper will be reused but the next start is not
//     imminent (aborted init, app quit).
//
// Strategy: same fake-native-module harness as CaptureStopAwaitable; count
// the native constructor invocations across stop/destroy cycles and pin:
//   - default stop() pre-warms (constructor count goes up by 1 after stop)
//   - destroy() does NOT pre-warm (constructor count stays put)
//   - disablePreWarm() before stop() suppresses the next pre-warm

import { test } from 'node:test';
import assert from 'node:assert/strict';
import Module from 'node:module';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const distRoot = path.resolve(__dirname, '../../../dist-electron/electron/audio');

let micConstructorCalls = 0;
let lastMicDataCb = null;
function makeFakeMic() {
    micConstructorCalls++;
    return {
        startCalls: 0,
        stopCalls: 0,
        torndown: false,
        start(cb) { this.startCalls++; lastMicDataCb = cb; },
        stop() { this.stopCalls++; this.torndown = true; },
        getSampleRate() { return 48000; },
    };
}

const fakeNativeModule = {
    getHardwareId: () => 'fake',
    verifyGumroadKey: async () => 'fake',
    getInputDevices: () => [],
    getOutputDevices: () => [],
    SystemAudioCapture: function () { return { start() {}, stop() {}, getSampleRate: () => 48000 }; },
    MicrophoneCapture: function () { return makeFakeMic(); },
};

const origLoad = Module._load;
Module._load = function patched(request, _parent, _isMain) {
    if (request === 'electron') {
        return {
            app: {
                getAppPath: () => '/tmp/fake',
                isPackaged: false,
                isReady: () => false,
            },
        };
    }
    if (request.endsWith('.node') || request.includes('native-module')) {
        return fakeNativeModule;
    }
    return origLoad.apply(this, arguments);
};

const { MicrophoneCapture } = await import(pathToFileURL(path.join(distRoot, 'MicrophoneCapture.js')).href);

// Helper: wait for a microtask + setImmediate cycle so the
// teardownPromise.then() chained pre-warm gets a chance to run.
async function drainPostTeardown() {
    // setImmediate flush: the .then() callback enqueued via Promise then
    // resolution runs as a microtask after setImmediate, but we need to also
    // give the native fake's stop() call a tick to flip flags.
    await new Promise((r) => setImmediate(r));
    await Promise.resolve();
    await Promise.resolve();
}

test('default stop() does NOT pre-warm — keeps microphone completely free when inactive', async () => {
    micConstructorCalls = 0;
    const cap = new MicrophoneCapture('default-stop-release');
    assert.equal(micConstructorCalls, 0, 'constructor (lazy init) must not construct the native monitor');
    cap.start();
    assert.equal(micConstructorCalls, 1, 'start() must construct the native monitor exactly once');

    await cap.stop();
    await drainPostTeardown();

    // After stop, constructor count MUST stay 1 (no background pre-warm opening the mic)
    assert.equal(
        micConstructorCalls,
        1,
        `BUG: stop() must not re-open the mic in the background. Got ${micConstructorCalls} total constructions (expected 1).`,
    );

    await cap.destroy();
});

test('destroy() does NOT pre-warm', async () => {
    micConstructorCalls = 0;
    const cap = new MicrophoneCapture('destroy-no-prewarm');
    assert.equal(micConstructorCalls, 0, 'constructor (lazy init) must not construct');
    cap.start();
    assert.equal(micConstructorCalls, 1, 'start() must construct once');

    await cap.destroy();
    await drainPostTeardown();

    assert.equal(
        micConstructorCalls,
        1,
        `destroy() must release mic completely without pre-warm. Got ${micConstructorCalls} constructions (expected 1).`,
    );
});

test('disablePreWarm() is a safe no-op and maintains inactive state', async () => {
    micConstructorCalls = 0;
    const cap = new MicrophoneCapture('disable-prewarm-test');
    assert.equal(micConstructorCalls, 0);
    cap.start();
    assert.equal(micConstructorCalls, 1);

    cap.disablePreWarm();
    await cap.stop();
    await drainPostTeardown();

    assert.equal(
        micConstructorCalls,
        1,
        `disablePreWarm() before stop() leaves constructor count at 1. Got ${micConstructorCalls}.`,
    );

    await cap.destroy();
});
