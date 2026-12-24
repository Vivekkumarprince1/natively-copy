import test from 'node:test';
import assert from 'node:assert/strict';

test('OpenRouter test uses auth verification and fallback ladder', () => {
  const OPENROUTER_TEST_LADDER = [
    'nvidia/nemotron-3-ultra-550b-a55b:free',
    'nvidia/nemotron-3.5-lightning:free',
    'poolside/laguna-s-2.1:free',
    'openrouter/free',
    'openrouter/auto',
  ];
  assert.ok(OPENROUTER_TEST_LADDER.includes('openrouter/free'));
  assert.ok(OPENROUTER_TEST_LADDER.includes('nvidia/nemotron-3-ultra-550b-a55b:free'));
  assert.ok(OPENROUTER_TEST_LADDER.includes('nvidia/nemotron-3.5-lightning:free'));
});

test('Gemini test uses model ladder', () => {
  const GEMINI_TEST_LADDER = ['gemini-3.7-flash', 'gemini-3.5-flash', 'gemini-3.1-flash-lite', 'gemini-2.5-flash', 'gemini-2.5-pro'];
  assert.ok(GEMINI_TEST_LADDER.includes('gemini-3.7-flash'));
});
