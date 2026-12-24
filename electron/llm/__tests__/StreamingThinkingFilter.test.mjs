import test from 'node:test';
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import path from 'node:path';

const base = path.resolve('dist-electron/electron');
const { StreamingThinkingFilter } = await import(pathToFileURL(path.join(base, 'llm/postProcessor.js')).href);

test('StreamingThinkingFilter passes plain text with zero modification', () => {
  const filter = new StreamingThinkingFilter();
  assert.equal(filter.filter('Hello! Great to meet you.'), 'Hello! Great to meet you.');
  assert.equal(filter.flush(), '');
});

test('StreamingThinkingFilter strips <think> block in a single chunk', () => {
  const filter = new StreamingThinkingFilter();
  const chunk = '<think>Analyzing user input: greeting</think>\n\nHello! Great to meet you.';
  assert.equal(filter.filter(chunk), 'Hello! Great to meet you.');
  assert.equal(filter.flush(), '');
});

test('StreamingThinkingFilter strips <think> block streamed across multiple chunks', () => {
  const filter = new StreamingThinkingFilter();
  const chunks = [
    '\n<think>\n',
    "Here's a thinking process:\n",
    '1. Analyze User Input: "hi"\n',
    '2. Formulate response\n',
    '</think>\n\n',
    'Hello! Great to meet you. I am ready to start.',
  ];

  let output = '';
  for (const c of chunks) {
    output += filter.filter(c);
  }
  output += filter.flush();

  assert.equal(output.trim(), 'Hello! Great to meet you. I am ready to start.');
});

test('StreamingThinkingFilter strips <thought> variant tag', () => {
  const filter = new StreamingThinkingFilter();
  const chunks = [
    '<thought>internal thoughts</thought>',
    'Answer text here.',
  ];

  let output = '';
  for (const c of chunks) {
    output += filter.filter(c);
  }
  output += filter.flush();

  assert.equal(output.trim(), 'Answer text here.');
});
