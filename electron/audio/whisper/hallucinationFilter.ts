/**
 * Filters common Whisper hallucinations.
 * Returns an empty string if the text is a known hallucination,
 * otherwise returns the trimmed text.
 */

const EXACT_BLOCKS = new Set([
  '[music]',
  '[applause]',
  '[inaudible]',
  '(music)',
  'thank you',
  'thank you very much',
  'thank you for watching',
  'thanks for watching',
  'please subscribe',
  'like and subscribe',
  'bye-bye',
  'bye bye',
  'bye',
  'you',
  'okay',
  'subtitles by',
  'transcript by',
  '...',
  '..',
  '.',
  '?',
  '!',
]);

// Matches any token that is entirely wrapped in square brackets e.g. [Noise], [BLANK_AUDIO]
const BRACKET_TOKEN_RE = /^\[.*\]$/;
const EMOJI_ONLY_RE = /^[\p{Emoji_Presentation}\p{Extended_Pictographic}\s]+$/u;

export function filterHallucination(text: string): string {
  const trimmed = text.trim();

  // Too short
  if (trimmed.length < 2) return '';

  // Only emojis
  if (EMOJI_ONLY_RE.test(trimmed)) return '';

  // Clean trailing punctuation before checking against blacklist
  const normalized = trimmed.replace(/[.,!?…]+$/g, '').trim().toLowerCase();
  if (!normalized || EXACT_BLOCKS.has(normalized)) return '';

  // Any token that is purely a bracketed tag
  if (BRACKET_TOKEN_RE.test(trimmed)) return '';

  return trimmed;
}
