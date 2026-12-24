import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import {
  normalizeQuestionText,
  matchesHandledQuestion,
  isQuestionSuppressed,
} from '../interviewerQuestionSuppression.mjs';

describe('interviewerQuestionSuppression', () => {
  const SAMPLE_QUESTION =
    "Mm-hmm. Mm-hmm. All right. Let's do it. First question, can you explain a project that you're proud of and what problem it solved?";

  test('normalizeQuestionText lowercases and strips punctuation', () => {
    assert.equal(
      normalizeQuestionText("Hello, World! What's up?"),
      'hello world what s up',
    );
  });

  test('matchesHandledQuestion returns true for exact match', () => {
    const norm = normalizeQuestionText(SAMPLE_QUESTION);
    assert.equal(matchesHandledQuestion(norm, norm), true);
  });

  test('matchesHandledQuestion returns true when incoming is a subphrase of handled question', () => {
    const targetNorm = normalizeQuestionText(SAMPLE_QUESTION);
    const candidateNorm = normalizeQuestionText("First question, can you explain a project that you're proud of");
    assert.equal(matchesHandledQuestion(candidateNorm, targetNorm), true);
  });

  test('matchesHandledQuestion returns true when target is contained in longer incoming transcript', () => {
    const targetNorm = normalizeQuestionText("can you explain a project that you're proud of and what problem it solved");
    const candidateNorm = normalizeQuestionText("Mm-hmm. All right. can you explain a project that you're proud of and what problem it solved?");
    assert.equal(matchesHandledQuestion(candidateNorm, targetNorm), true);
  });

  test('matchesHandledQuestion returns true for high word overlap (>= 75%)', () => {
    const targetNorm = normalizeQuestionText("can you explain a project that you are proud of and what problem it solved");
    const candidateNorm = normalizeQuestionText("can you explain project you are proud of what problem solved");
    assert.equal(matchesHandledQuestion(candidateNorm, targetNorm), true);
  });

  test('matchesHandledQuestion returns false for a genuinely new question', () => {
    const targetNorm = normalizeQuestionText(SAMPLE_QUESTION);
    const newNorm = normalizeQuestionText("Second question, how do you optimize database query performance?");
    assert.equal(matchesHandledQuestion(newNorm, targetNorm), false);
  });

  test('isQuestionSuppressed returns true when matching lastSubmittedQuestion within TTL', () => {
    const now = 100_000;
    const suppressed = isQuestionSuppressed({
      incomingText: SAMPLE_QUESTION,
      suppressedList: [{ text: SAMPLE_QUESTION, atMs: now - 10_000 }],
      recentInterviewerTexts: [],
      nowMs: now,
      ttlMs: 120_000,
    });
    assert.equal(suppressed, true);
  });

  test('isQuestionSuppressed returns true when matching lastDismissedQuestion', () => {
    const now = 100_000;
    const suppressed = isQuestionSuppressed({
      incomingText: "First question, can you explain a project that you're proud of",
      suppressedList: [{ text: SAMPLE_QUESTION, atMs: now - 5_000 }],
      recentInterviewerTexts: [],
      nowMs: now,
      ttlMs: 120_000,
    });
    assert.equal(suppressed, true);
  });

  test('isQuestionSuppressed returns true when matching question already present in chat messages history', () => {
    const suppressed = isQuestionSuppressed({
      incomingText: SAMPLE_QUESTION,
      suppressedList: [],
      recentInterviewerTexts: [SAMPLE_QUESTION],
      nowMs: 100_000,
    });
    assert.equal(suppressed, true);
  });

  test('isQuestionSuppressed returns false for a brand new question even if previous questions are in history', () => {
    const suppressed = isQuestionSuppressed({
      incomingText: "Can you describe a challenging technical architectural decision you made recently?",
      suppressedList: [{ text: SAMPLE_QUESTION, atMs: 90_000 }],
      recentInterviewerTexts: [SAMPLE_QUESTION],
      nowMs: 100_000,
    });
    assert.equal(suppressed, false);
  });

  test('isQuestionSuppressed returns true for empty or whitespace incoming text', () => {
    assert.equal(isQuestionSuppressed({ incomingText: '   ' }), true);
  });
});
