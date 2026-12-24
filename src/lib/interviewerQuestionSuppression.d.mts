export interface SuppressedQuestionItem {
  text: string;
  atMs?: number;
}

export interface IsQuestionSuppressedOptions {
  incomingText: string;
  suppressedList?: Array<SuppressedQuestionItem | null | undefined>;
  recentInterviewerTexts?: string[];
  nowMs?: number;
  ttlMs?: number;
}

export function normalizeQuestionText(text: string | null | undefined): string;

export function matchesHandledQuestion(candidateNorm: string, targetNorm: string): boolean;

export function isQuestionSuppressed(options: IsQuestionSuppressedOptions): boolean;
