import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const { AutoTypeService } = require(path.resolve(__dirname, '../../../dist-electron/electron/services/AutoTypeService.js'));

test('AutoTypeService singleton behaves predictably', () => {
  const s1 = AutoTypeService.getInstance();
  const s2 = AutoTypeService.getInstance();
  assert.equal(s1, s2, 'AutoTypeService must be a singleton');
  assert.equal(s1.getStatus().state, 'idle', 'Initial state should be idle');
});

test('AutoTypeService rejects empty code text gracefully', async () => {
  const service = AutoTypeService.getInstance();
  const res = await service.typeText('   ');
  assert.equal(res.success, false);
  assert.ok(res.error?.includes('No code provided'));
});

test('AutoTypeService locates native mac autotype binary on darwin', () => {
  if (process.platform !== 'darwin') return;
  const service = AutoTypeService.getInstance();
  const binPath = service.getAutotypeMacBinary();
  assert.ok(binPath, 'Binary path should be resolved on macOS');
  assert.ok(binPath.endsWith('autotype-mac'), 'Should target autotype-mac binary');
});

test('AutoTypeService countdown emits states and cancels properly', async () => {
  const service = AutoTypeService.getInstance();
  const states = [];

  const listener = (status) => {
    states.push(status.state);
  };

  service.on('status', listener);

  // Start with a 3 second countdown
  const promise = service.typeText('console.log("hello");', { countdownSec: 3 });

  // Status should be in countdown
  assert.equal(service.getStatus().state, 'countdown');

  // Cancel immediately
  service.cancel();

  const res = await promise;
  assert.equal(res.success, false);
  assert.equal(service.getStatus().state, 'cancelled');

  assert.ok(states.includes('countdown'));
  assert.ok(states.includes('cancelled'));

  service.removeListener('status', listener);
});
