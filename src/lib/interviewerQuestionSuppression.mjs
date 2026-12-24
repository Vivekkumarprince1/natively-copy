/**
 * Pure helpers for live interviewer question suppression and deduplication.
 * Prevents already-submitted, already-answered, or explicitly dismissed questions
 * from sticking or re-appearing in the dedicated interviewer question card
 * due to trailing STT packets, delayed finals, or silence flushes.
 */

/** Normalize question text for comparison (lowercase, alphanumeric + spaces only). */
export function normalizeQuestionText(text) {
  return String(text ?? '')
    .replace(/[^\w\s]/g, ' ')
    .toLowerCase()
    .trim()
    .replace(/\s+/g, ' ');
}

/**
 * Returns true if candidate text matches an entry in target texts (exact, subphrase, or high word overlap).
 */
export function matchesHandledQuestion(candidateNorm, targetNorm) {
  if (!candidateNorm || !targetNorm) return false;
  if (candidateNorm === targetNorm) return true;

  // Subphrase check (e.g. candidate is a subphrase of a longer question, or vice versa if long enough)
  if (targetNorm.includes(candidateNorm)) return true;
  if (targetNorm.length >= 10 && candidateNorm.includes(targetNorm)) return true;

  // Word overlap check for partial re-transcriptions
  const candidateWords = candidateNorm.split(' ').filter(Boolean);
  if (candidateWords.length >= 3) {
    const targetWords = new Set(targetNorm.split(' ').filter(Boolean));
    const matchingCount = candidateWords.filter((w) => targetWords.has(w)).length;
    const overlapRatio = matchingCount / candidateWords.length;
    if (overlapRatio >= 0.75) return true;
  }

  return false;
}

/**
 * Checks if incoming interviewer speech should be suppressed because it belongs
 * to a question that has already been submitted to AI, dismissed by the user,
 * or already exists in recent conversation history.
 */
export function isQuestionSuppressed({
  incomingText,
  suppressedList = [],
  recentInterviewerTexts = [],
  nowMs = Date.now(),
  ttlMs = 120_000,
}) {
  const normInc = normalizeQuestionText(incomingText);
  if (!normInc) return true;

  // 1. Check against active suppressed entries (submitted or explicitly dismissed)
  for (const item of suppressedList) {
    if (!item || !item.text) continue;
    if (typeof item.atMs === 'number' && nowMs - item.atMs > ttlMs) continue;
    const normTarget = normalizeQuestionText(item.text);
    if (matchesHandledQuestion(normInc, normTarget)) {
      return true;
    }
  }

  // 2. Check against recent interviewer questions already posted to the chat
  for (const histText of recentInterviewerTexts) {
    if (!histText) continue;
    const normTarget = normalizeQuestionText(histText);
    if (matchesHandledQuestion(normInc, normTarget)) {
      return true;
    }
  }

  return false;
}
