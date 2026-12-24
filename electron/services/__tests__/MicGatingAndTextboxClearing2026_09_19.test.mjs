// Regression test for Mic STT Gating, Textbox Clearing & Live Interviewer Card
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const mainSource = fs.readFileSync(path.join(__dirname, '..', '..', 'main.ts'), 'utf8');
const ipcSource = fs.readFileSync(path.join(__dirname, '..', '..', 'ipcHandlers.ts'), 'utf8');
const preloadSource = fs.readFileSync(path.join(__dirname, '..', '..', 'preload.ts'), 'utf8');
const interfaceSource = fs.readFileSync(
  path.join(__dirname, '..', '..', '..', 'src', 'components', 'NativelyInterface.tsx'),
  'utf8',
);

test('main.ts gates mic audio STT writing behind _isMicRecording', () => {
  assert.ok(mainSource.includes('private _isMicRecording: boolean = false;'), '_isMicRecording declaration missing');
  assert.ok(
    mainSource.includes('if (this._isMicRecording)') &&
    mainSource.includes('this.googleSTT_User?.write(chunk);'),
    'mic chunk write is not gated on _isMicRecording',
  );
  assert.ok(mainSource.includes('public startMicRecording(): void'), 'startMicRecording method missing');
  assert.ok(mainSource.includes('public stopMicRecording(): void'), 'stopMicRecording method missing');
});

test('meeting start and stop transitions reset _isMicRecording to false', () => {
  const startTransIdx = mainSource.indexOf('private async startMeetingTransition');
  assert.notEqual(startTransIdx, -1);
  const startTransBody = mainSource.slice(startTransIdx, startTransIdx + 3000);
  assert.ok(startTransBody.includes('this._isMicRecording = false;'), 'startMeetingTransition must reset _isMicRecording');

  const endTransIdx = mainSource.indexOf('private async endMeetingTransition');
  assert.notEqual(endTransIdx, -1);
  const endTransBody = mainSource.slice(endTransIdx, endTransIdx + 5000);
  assert.ok(endTransBody.includes('this._isMicRecording = false;'), 'endMeetingTransition must reset _isMicRecording');
});

test('IPC handlers and preload expose start-mic-recording and stop-mic-recording', () => {
  assert.ok(ipcSource.includes("'start-mic-recording'"), 'start-mic-recording IPC handler missing');
  assert.ok(ipcSource.includes("'stop-mic-recording'"), 'stop-mic-recording IPC handler missing');
  assert.ok(preloadSource.includes("startMicRecording: () => ipcRenderer.invoke('start-mic-recording')"), 'preload startMicRecording missing');
  assert.ok(preloadSource.includes("stopMicRecording: () => ipcRenderer.invoke('stop-mic-recording')"), 'preload stopMicRecording missing');
});

test('NativelyInterface wires startMicRecording and stopMicRecording to Answer button', () => {
  assert.ok(interfaceSource.includes('startMicRecording?.()'), 'startMicRecording invocation missing in Answer button');
  assert.ok(interfaceSource.includes('stopMicRecording?.()'), 'stopMicRecording invocation missing in Answer button');
});

test('NativelyInterface separates Live Interviewer Card from chat input box', () => {
  // onNativeAudioTranscript must NOT stream directly into inputValue
  const transcriptIdx = interfaceSource.indexOf('window.electronAPI.onNativeAudioTranscript(');
  assert.notEqual(transcriptIdx, -1, 'onNativeAudioTranscript handler not found');
  const transcriptBody = interfaceSource.slice(transcriptIdx, transcriptIdx + 5000);

  assert.ok(transcriptBody.includes('setInterviewerCardQuestion(liveQuestion)'), 'setInterviewerCardQuestion call missing in transcript handler');
  assert.ok(!transcriptBody.includes('setInputValue(combined)'), 'setInputValue(combined) must not be called in transcript handler');

  // Live Interviewer Card handlers exist
  assert.ok(interfaceSource.includes('submitInterviewerQuestion'), 'submitInterviewerQuestion missing');
  assert.ok(interfaceSource.includes('handleEditInterviewerQuestion'), 'handleEditInterviewerQuestion missing');
  assert.ok(interfaceSource.includes('handleDismissInterviewerQuestion'), 'handleDismissInterviewerQuestion missing');

  // Input handlers support Tab, Esc, and Enter routing to card
  assert.ok(interfaceSource.includes('handleEditInterviewerQuestion()'), 'Tab edit routing missing');
  assert.ok(interfaceSource.includes('handleDismissInterviewerQuestion()'), 'Esc dismiss routing missing');
  assert.ok(interfaceSource.includes('submitInterviewerQuestion()'), 'Enter answer routing missing');
});
