import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  RotateCcw,
  Search,
  Lock,
  EyeOff,
  X,
  Home,
  Zap,
  Send,
  Check,
  MessageSquare,
  Camera,
  Paperclip,
  Pencil,
  Sparkles,
  Ghost,
  Eye,
  ExternalLink,
} from 'lucide-react';
import type { OverlayAppearance } from '../lib/overlayAppearance';

export type InterviewFramingMode = 'bullets' | 'code' | 'system' | 'edge_cases' | 'raw';

export interface FramingModeConfig {
  id: InterviewFramingMode;
  label: string;
  shortLabel: string;
  icon: string;
  description: string;
  directive: string;
}

export const INTERVIEW_FRAMING_MODES: FramingModeConfig[] = [
  {
    id: 'bullets',
    label: 'Speaking Bullets',
    shortLabel: 'Bullets',
    icon: '💡',
    description: '3 concise bullets to say aloud right now (Direct answer, Trade-off/Why, Key detail)',
    directive:
      'CRITICAL: Give EXACTLY 3 brief bullet points (under 40 words total) to speak aloud to an interviewer right now. NO code, NO tables, NO examples, NO filler:\n• Definition: [1 direct sentence, max 12 words]\n• Advantage / Why: [1 direct sentence, max 12 words]\n• Key Mechanism: [1 direct sentence, max 12 words]',
  },
  {
    id: 'code',
    label: 'Optimal Code',
    shortLabel: 'Code',
    icon: '💻',
    description: 'Optimal solution code with Time & Space complexity and complete implementation',
    directive:
      'INSTRUCTION: Provide the optimal production code solution. Top line must be a comment with Time and Space complexity (e.g. // Time: O(N), Space: O(1)). Provide clean, complete, working implementation code. Explain the approach in 2 sentences max at the end.',
  },
  {
    id: 'system',
    label: 'System Design',
    shortLabel: 'Design',
    icon: '🏗️',
    description: 'System design architecture (Requirements, APIs, Data Model, Scaling)',
    directive:
      'INSTRUCTION: Provide a comprehensive senior System Design answer structured into: 1. Core Requirements & Scale Assumptions, 2. High-Level Architecture & APIs, 3. Data Storage & Partitioning, 4. Bottlenecks & Trade-offs.',
  },
  {
    id: 'edge_cases',
    label: 'Edge Cases & Gotchas',
    shortLabel: 'Gotchas',
    icon: '🎯',
    description: 'Critical edge cases, corner cases, and interviewer follow-up questions',
    directive:
      'INSTRUCTION: Highlight the most critical edge cases, hidden gotchas, and interviewer follow-up questions for this topic with actionable explanations.',
  },
  {
    id: 'raw',
    label: 'Raw / Direct',
    shortLabel: 'Raw',
    icon: '⚡',
    description: 'Direct question without any prompt framing',
    directive: '',
  },
];

export function wrapPromptWithFraming(content: string, mode: InterviewFramingMode, isScreenshot = false): string {
  const config = INTERVIEW_FRAMING_MODES.find((m) => m.id === mode);
  if (!config || !config.directive || mode === 'raw') {
    return isScreenshot
      ? (content === 'screenshot' ? 'Please analyze this screenshot and explain or solve what is shown.' : content)
      : content;
  }
  if (isScreenshot) {
    if (mode === 'bullets') {
      return `${config.directive}\n\nContext: Please analyze the attached screenshot and give only 3 concise speaking bullets under 40 words total.`;
    }
    return `${config.directive}\n\nContext: Please analyze the attached screenshot according to the instruction above.`;
  }
  if (mode === 'bullets') {
    return `${config.directive}\n\nQuestion: "${content}"\n\nOutput ONLY the 3 concise speaking bullet points. Under 40 words total.`;
  }
  return `${config.directive}\n\nQuestion: "${content}"`;
}

export interface QuestionFilterResult {
  valid: boolean;
  reason?: string;
  cleanedQuestion?: string;
}

/**
 * Smart Interrogative Filter (Speech VAD Noise Rejection)
 * Ensures live speech transcription only triggers auto-submit when the interviewer
 * asks an authentic technical question or problem prompt, rejecting small talk,
 * acknowledgments, and conversational filler chatter.
 */
export function isSubstantiveInterviewQuestion(text: string): QuestionFilterResult {
  const cleaned = (text || '').trim();
  if (!cleaned) {
    return { valid: false, reason: 'empty text' };
  }

  // Common audio/meeting check fillers (even if long)
  const meetingCheckRegex = /^(can you hear me|am i audible|can you see my screen|are you there|can you hear us|did you hear that|give me one sec|let me share my screen)/i;
  if (meetingCheckRegex.test(cleaned)) {
    return { valid: false, reason: 'audio/screen meeting check filler' };
  }

  // Strip leading small-talk/filler acknowledgments (e.g. "Okay, so...", "Yeah sure,...", "Alright, let's...")
  const leadingFillerRegex = /^(okay|ok|yeah|yes|yep|sure|alright|right|so|well|cool|great|got it|makes sense)[,\s]+/i;
  let trimmedUtterance = cleaned;
  while (leadingFillerRegex.test(trimmedUtterance)) {
    trimmedUtterance = trimmedUtterance.replace(leadingFillerRegex, '').trim();
  }

  // Normalize lower-case and strip trailing punctuation for word counting
  const lower = trimmedUtterance.toLowerCase().replace(/[''"]/g, '');
  const words = lower.split(/\s+/).filter(Boolean);

  // Reject extremely short utterances (< 4 words or < 12 characters)
  if (words.length < 4 || trimmedUtterance.length < 12) {
    return { valid: false, reason: 'too short for technical interview question (<4 words)' };
  }

  // Check again for audio check after filler stripping
  if (meetingCheckRegex.test(trimmedUtterance)) {
    return { valid: false, reason: 'audio/screen meeting check filler' };
  }

  // Interrogative openers & interview directive starters
  const interrogativeStarters = [
    // Standard question openers
    'what', 'why', 'how', 'when', 'where', 'who', 'which', 'whose', 'whom',
    // Auxiliary question openers
    'can you', 'could you', 'would you', 'will you', 'do you', 'did you', 'have you',
    'are you', 'is there', 'are there', 'should we', 'should you', 'shall we',
    'how would you', 'how do you', 'what would happen', 'what is the', 'what are the',
    // Directive interview verbs (coding / system design / problem solving prompts)
    'explain', 'describe', 'design', 'implement', 'write', 'solve', 'find',
    'optimize', 'compare', 'contrast', 'differentiate', 'walk me through',
    'tell me about', 'give me an example', 'suppose we have', 'given an array',
    'given a string', 'given a list', 'given a binary', 'given a graph', 'consider a',
    'assume you have', 'create a', 'build a', 'how to', 'calculate'
  ];

  const hasInterrogativeStarter = interrogativeStarters.some(
    (prefix) => lower.startsWith(prefix + ' ') || lower.startsWith(prefix + ',')
  );

  // Capitalize first character of cleaned question
  const finalCleaned = trimmedUtterance.charAt(0).toUpperCase() + trimmedUtterance.slice(1);

  if (hasInterrogativeStarter) {
    return { valid: true, cleanedQuestion: finalCleaned };
  }

  // Question mark present AND at least 5 words
  if (trimmedUtterance.includes('?') && words.length >= 5) {
    return { valid: true, cleanedQuestion: finalCleaned };
  }

  // Core interview/technical domain keywords
  const techKeywords = [
    'complexity', 'time complexity', 'space complexity', 'big o', 'algorithm',
    'data structure', 'binary tree', 'linked list', 'hash table', 'hashmap',
    'array', 'stack', 'queue', 'heap', 'trie', 'graph', 'dfs', 'bfs',
    'dynamic programming', 'recursion', 'backtracking', 'sorting', 'binary search',
    'database', 'sql', 'nosql', 'index', 'schema', 'query', 'sharding', 'replication',
    'cache', 'redis', 'kafka', 'latency', 'throughput', 'scalability', 'microservices',
    'concurrency', 'multithreading', 'mutex', 'deadlock', 'race condition',
    'memory leak', 'garbage collector', 'event loop', 'promise', 'async',
    'rest api', 'graphql', 'grpc', 'websocket', 'docker', 'kubernetes'
  ];

  const hasTechKeyword = techKeywords.some((keyword) => lower.includes(keyword));
  if (hasTechKeyword && words.length >= 5) {
    return { valid: true, cleanedQuestion: finalCleaned };
  }

  return { valid: false, reason: 'does not match interrogative starter, question mark (>=5 words), or technical domain keywords' };
}

const QUICK_BOOKMARKS = [
  { name: 'ChatGPT', url: 'https://chatgpt.com' },
  { name: 'Claude', url: 'https://claude.ai' },
  { name: 'Grok', url: 'https://grok.com' },
  { name: 'Gemini', url: 'https://gemini.google.com' },
  { name: 'DeepSeek', url: 'https://chat.deepseek.com' },
];

export interface BrowserContextMessage {
  id: string;
  role: 'user' | 'system' | 'interviewer';
  text: string;
  isQuickActionLabel?: boolean;
}

export interface ScreenshotData {
  path: string;
  preview: string;
  shouldAutoSubmit?: boolean;
}

interface EmbeddedBrowserProps {
  onClose?: () => void;
  compact?: boolean;
  initialUrl?: string;
  className?: string;
  interviewerQuestion?: string;
  isInterviewerSpeaking?: boolean;
  messages?: BrowserContextMessage[];
  autoAnswerEnabled?: boolean;
  onToggleAutoAnswer?: () => void;
  overlayOpacity?: number;
  appearance?: OverlayAppearance;
  latestScreenshot?: ScreenshotData | null;
  onTakeSelectiveScreenshot?: () => void;
  onClearScreenshot?: () => void;
  onDismissInterviewerQuestion?: () => void;
}

export default function EmbeddedBrowser({
  onClose,
  initialUrl = 'https://chatgpt.com',
  className = '',
  interviewerQuestion = '',
  isInterviewerSpeaking = false,
  messages: _messages = [],
  autoAnswerEnabled = false,
  onToggleAutoAnswer,
  overlayOpacity = 1,
  appearance,
  latestScreenshot = null,
  onTakeSelectiveScreenshot,
  onClearScreenshot,
  onDismissInterviewerQuestion,
}: EmbeddedBrowserProps) {
  const [urlInput, setUrlInput] = useState(initialUrl);
  const [currentUrl, setCurrentUrl] = useState(initialUrl);
  const [pageTitle, setPageTitle] = useState('Browser');
  const [isLoading, setIsLoading] = useState(false);
  const [canGoBack, setCanGoBack] = useState(false);
  const [canGoForward, setCanGoForward] = useState(false);

  // AI Interview Bridge states (clean, non-duplicated)
  const [autoSendToAI, setAutoSendToAI] = useState(autoAnswerEnabled);
  const [feedbackNotice, setFeedbackNotice] = useState<string | null>(null);

  // AI Interview Framing Mode (Speaking Bullets, Optimal Code, System Design, Gotchas, Raw)
  const [framingMode, setFramingMode] = useState<InterviewFramingMode>(() => {
    try {
      const saved = localStorage.getItem('natively_interview_framing_mode');
      if (saved && INTERVIEW_FRAMING_MODES.some((m) => m.id === saved)) {
        return saved as InterviewFramingMode;
      }
    } catch {}
    return 'bullets';
  });

  const webviewRef = useRef<any>(null);
  const isDomReadyRef = useRef<boolean>(false);
  const lastSentQuestionRef = useRef<string>('');
  const lastAttachedScreenshotRef = useRef<string>('');
  const autoSendTimerRef = useRef<NodeJS.Timeout | null>(null);
  const wasSpeakingRef = useRef<boolean>(false);

  const isWebviewReady = useCallback(() => {
    if (!webviewRef.current) return false;
    try {
      if (typeof webviewRef.current.getWebContentsId === 'function') {
        const id = webviewRef.current.getWebContentsId();
        return typeof id === 'number' && id > 0;
      }
      return isDomReadyRef.current;
    } catch {
      return false;
    }
  }, []);

  const syncFramingToWebview = useCallback((mode: InterviewFramingMode) => {
    if (!webviewRef.current || !isWebviewReady()) return;
    try {
      const conf = INTERVIEW_FRAMING_MODES.find((m) => m.id === mode);
      const directive = (conf && mode !== 'raw') ? conf.directive : '';
      const script = `
        window.__nativelyFramingMode = ${JSON.stringify(mode)};
        window.__nativelyFramingDirective = ${JSON.stringify(directive)};
      `;
      webviewRef.current.executeJavaScript(script).catch(() => {});
    } catch {}
  }, [isWebviewReady]);

  const handleSelectFramingMode = useCallback((mode: InterviewFramingMode) => {
    setFramingMode(mode);
    try {
      localStorage.setItem('natively_interview_framing_mode', mode);
    } catch {}
    const conf = INTERVIEW_FRAMING_MODES.find((m) => m.id === mode);
    if (conf) {
      setFeedbackNotice(`Mode: ${conf.label}`);
      setTimeout(() => setFeedbackNotice(null), 1800);
    }
    syncFramingToWebview(mode);
  }, [syncFramingToWebview]);

  const activeFramingConfig = INTERVIEW_FRAMING_MODES.find((m) => m.id === framingMode) || INTERVIEW_FRAMING_MODES[0];

  const activeBookmark = QUICK_BOOKMARKS.find((bm) => currentUrl.includes(bm.name.toLowerCase()));
  const activeBookmarkName = activeBookmark ? activeBookmark.name : 'AI';

  // Transcript editing & dismissal state
  const [isEditingTranscript, setIsEditingTranscript] = useState(false);
  const [editedTranscript, setEditedTranscript] = useState(interviewerQuestion);

  useEffect(() => {
    if (!isEditingTranscript) {
      setEditedTranscript(interviewerQuestion);
    }
  }, [interviewerQuestion, isEditingTranscript]);

  const handleClearTranscript = useCallback(() => {
    setIsEditingTranscript(false);
    setEditedTranscript('');
    onDismissInterviewerQuestion?.();
  }, [onDismissInterviewerQuestion]);

  const showFeedback = useCallback((msg: string) => {
    setFeedbackNotice(msg);
    setTimeout(() => {
      setFeedbackNotice(null);
    }, 2800);
  }, []);

  const isAuthOrChallenge =
    /login|signin|auth|challenge|turnstile|checkpoint|sso|accounts\.google/i.test(currentUrl) ||
    /login|sign in|verify|challenge|cloudflare|human/i.test(pageTitle);

  const handleOpenExternal = useCallback(() => {
    const url = currentUrl || urlInput || 'https://chatgpt.com';
    if (window.electronAPI?.openExternal) {
      window.electronAPI.openExternal(url).catch(() => {});
      showFeedback('Opened in system browser');
    }
  }, [currentUrl, urlInput, showFeedback]);

  const isMac = typeof navigator !== 'undefined' && navigator.userAgent.includes('Mac');
  const ghostShortcut = isMac ? '⌘⇧B' : 'Ctrl+Shift+B';

  // ── GHOST MODE (Mouse Click-Through to IDE) ──
  const [isGhostMode, setIsGhostMode] = useState<boolean>(false);

  const toggleGhostMode = useCallback(async () => {
    if (typeof window !== 'undefined' && window.electronAPI?.toggleOverlayMousePassthrough) {
      try {
        const res = await window.electronAPI.toggleOverlayMousePassthrough();
        const next = typeof res === 'object' && res !== null && 'enabled' in (res as any)
          ? Boolean((res as any).enabled)
          : !isGhostMode;
        setIsGhostMode(next);
        showFeedback(next ? `👻 Ghost Mode ON: Clicks pass through to IDE (${ghostShortcut} to exit)` : '👻 Ghost Mode OFF: Overlay interactive');
      } catch (e) {
        console.warn('Failed to toggle mouse passthrough', e);
      }
    }
  }, [isGhostMode, ghostShortcut, showFeedback]);

  // Sync initial and ongoing ghost mode state from main process
  useEffect(() => {
    if (typeof window !== 'undefined' && window.electronAPI?.getOverlayMousePassthrough) {
      window.electronAPI.getOverlayMousePassthrough().then((val: boolean) => {
        setIsGhostMode(Boolean(val));
      }).catch(() => {});
    }

    if (typeof window !== 'undefined' && window.electronAPI?.onOverlayMousePassthroughChanged) {
      const unsub = window.electronAPI.onOverlayMousePassthroughChanged((enabled: boolean) => {
        setIsGhostMode(Boolean(enabled));
        showFeedback(enabled ? `👻 Ghost Mode ON: Clicks pass through to IDE (${ghostShortcut} to exit)` : '👻 Ghost Mode OFF: Overlay interactive');
      });
      return () => unsub?.();
    }
  }, [ghostShortcut, showFeedback]);

  const webcamShortcut = isMac ? '⌘⌥W' : 'Ctrl+Alt+W';

  const [isWebcamDocked, setIsWebcamDocked] = useState(false);
  const [dockPulse, setDockPulse] = useState(false);

  const handleDockToWebcam = useCallback(async () => {
    if (typeof window !== 'undefined' && window.electronAPI?.dockToWebcam) {
      try {
        const res = await window.electronAPI.dockToWebcam();
        if (res?.success) {
          setIsWebcamDocked(true);
          setDockPulse(true);
          setTimeout(() => setDockPulse(false), 2000);
          showFeedback('👁️ Webcam Eye-Contact Docked: Snapped directly under camera');
        }
      } catch (err) {
        console.warn('Failed to dock to webcam', err);
      }
    }
  }, [showFeedback]);

  // Sync dock-to-webcam event when triggered globally by keybind
  useEffect(() => {
    if (typeof window !== 'undefined' && window.electronAPI?.onWindowDockedWebcam) {
      const unsub = window.electronAPI.onWindowDockedWebcam((data) => {
        if (data?.success) {
          setIsWebcamDocked(true);
          setDockPulse(true);
          setTimeout(() => setDockPulse(false), 2000);
          showFeedback('👁️ Webcam Eye-Contact Docked: Snapped directly under camera');
        }
      });
      return () => unsub?.();
    }
  }, [showFeedback]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (isEditingTranscript) {
          setIsEditingTranscript(false);
        } else if (interviewerQuestion.trim()) {
          handleClearTranscript();
        }
      }
      // Toggle Ghost Mode: Cmd+Shift+B or Cmd+Alt+G (Ctrl on Win)
      if ((e.metaKey || e.ctrlKey) && ((e.shiftKey && (e.key === 'B' || e.key === 'b')) || (e.altKey && (e.key === 'G' || e.key === 'g')))) {
        e.preventDefault();
        toggleGhostMode();
      }
      // Dock to Webcam: Cmd+Opt+W or Ctrl+Alt+W
      if ((e.metaKey || e.ctrlKey) && e.altKey && (e.key === 'W' || e.key === 'w')) {
        e.preventDefault();
        handleDockToWebcam();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isEditingTranscript, interviewerQuestion, handleClearTranscript, toggleGhostMode, handleDockToWebcam]);

  const chromeUserAgent = typeof navigator !== 'undefined'
    ? navigator.userAgent.replace(/\s*Electron\/[\d\.]+/g, '')
    : isMac
    ? 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/150.0.7871.47 Safari/537.36'
    : 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/150.0.7871.47 Safari/537.36';

  // Stop stealth tap whenever browser is mounted or focused so the user can type normally
  const ensureNormalTyping = useCallback(() => {
    window.electronAPI?.stealthTapStop?.().catch(() => {});
    if (webviewRef.current && isWebviewReady()) {
      try {
        webviewRef.current.focus();
      } catch {}
    }
  }, [isWebviewReady]);

  useEffect(() => {
    ensureNormalTyping();
  }, [ensureNormalTyping]);

  useEffect(() => {
    if (autoAnswerEnabled !== undefined) {
      setAutoSendToAI(autoAnswerEnabled);
    }
  }, [autoAnswerEnabled]);

  const navigateTo = (rawInput: string) => {
    let target = rawInput.trim();
    if (!target) return;

    if (!/^https?:\/\//i.test(target)) {
      if (/^[a-zA-Z0-9-]+\.[a-zA-Z]{2,}(:\d+)?(\/.*)?$/i.test(target)) {
        target = 'https://' + target;
      } else {
        target = `https://www.google.com/search?q=${encodeURIComponent(target)}`;
      }
    }

    setUrlInput(target);
    setCurrentUrl(target);

    if (webviewRef.current) {
      try {
        webviewRef.current.loadURL(target);
      } catch (e) {}
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      navigateTo(urlInput);
    }
  };

  const handleBack = () => {
    if (webviewRef.current && isDomReadyRef.current) {
      try {
        if (webviewRef.current.canGoBack()) {
          webviewRef.current.goBack();
        }
      } catch (e) {}
    }
  };

  const handleForward = () => {
    if (webviewRef.current && isWebviewReady()) {
      try {
        if (webviewRef.current.canGoForward()) {
          webviewRef.current.goForward();
        }
      } catch (e) {}
    }
  };

  const handleReload = () => {
    if (webviewRef.current) {
      try {
        if (isLoading) {
          webviewRef.current.stop();
        } else {
          webviewRef.current.reload();
        }
      } catch (e) {}
    }
  };

  const handleHome = () => {
    navigateTo('https://chatgpt.com');
  };

  // ── INJECT TEXT INTO CHATGPT / WEB AI ──
  const injectAndSubmitToAI = useCallback(async (textToSend: string, autoSubmit: boolean, label = 'Sent to ChatGPT') => {
    if (!webviewRef.current || !isWebviewReady()) {
      showFeedback('Browser page is still loading…');
      return false;
    }

    ensureNormalTyping();

    const script = `
      (function() {
        try {
          const text = ${JSON.stringify(textToSend)};
          const shouldSubmit = ${Boolean(autoSubmit)};

          // Target input: ChatGPT (#prompt-textarea), Claude (ProseMirror), Gemini (rich-textarea), or generic textarea
          let inputEl = document.querySelector('#prompt-textarea')
            || document.querySelector('div[contenteditable="true"].ProseMirror')
            || document.querySelector('div[contenteditable="true"]')
            || document.querySelector('textarea[data-id="root"]')
            || document.querySelector('textarea');

          if (!inputEl) {
            console.warn('[Natively] Prompt input element not found');
            return { success: false, reason: 'Input element not found' };
          }

          inputEl.focus();

          if (inputEl.tagName.toLowerCase() === 'textarea' || inputEl.tagName.toLowerCase() === 'input') {
            const setter = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value')?.set
              || Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')?.set;
            if (setter) {
              setter.call(inputEl, text);
            } else {
              inputEl.value = text;
            }
            inputEl.dispatchEvent(new Event('input', { bubbles: true }));
            inputEl.dispatchEvent(new Event('change', { bubbles: true }));
          } else {
            // Contenteditable (ChatGPT Lexical / Claude ProseMirror / etc.)
            document.execCommand('selectAll', false, null);
            const inserted = document.execCommand('insertText', false, text);
            if (!inserted) {
              inputEl.textContent = text;
              inputEl.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText', data: text }));
            }
            inputEl.dispatchEvent(new Event('input', { bubbles: true }));
            inputEl.dispatchEvent(new Event('change', { bubbles: true }));
          }

          if (shouldSubmit) {
            setTimeout(() => {
              const sendBtn = document.querySelector('button[data-testid="send-button"]')
                || document.querySelector('button[aria-label="Send prompt"]')
                || document.querySelector('button[data-testid="fruitjuice-send-button"]')
                || document.querySelector('button[aria-label="Send Message"]')
                || document.querySelector('button[aria-label*="Send"]')
                || document.querySelector('button[aria-label*="submit"]')
                || document.querySelector('form button[type="submit"]');

              if (sendBtn && !sendBtn.disabled) {
                sendBtn.click();
              } else {
                const enterEv = new KeyboardEvent('keydown', {
                  bubbles: true,
                  cancelable: true,
                  key: 'Enter',
                  code: 'Enter',
                  keyCode: 13,
                  which: 13,
                });
                inputEl.dispatchEvent(enterEv);
              }
            }, 200);
          }
          return { success: true };
        } catch (e) {
          return { success: false, error: String(e) };
        }
      })();
    `;

    try {
      const res = await webviewRef.current.executeJavaScript(script);
      if (res && res.success) {
        showFeedback(`${label} ✓`);
        return true;
      } else {
        showFeedback(res?.reason || 'Could not find AI chat input on page');
        return false;
      }
    } catch (err) {
      console.error('Failed to inject into webview:', err);
      showFeedback('Injection failed');
      return false;
    }
  }, [ensureNormalTyping, isWebviewReady]);

  // ── INJECT SCREENSHOT / IMAGE INTO CHATGPT / WEB AI ──
  const injectScreenshotToAI = useCallback(async (dataUrl: string, promptText = '', autoSubmit = false) => {
    if (!webviewRef.current || !dataUrl || !isWebviewReady()) return false;

    ensureNormalTyping();

    const script = `
      (async function() {
        try {
          const dataUrl = ${JSON.stringify(dataUrl)};
          const prompt = ${JSON.stringify(promptText || '')};
          const shouldSubmit = ${Boolean(autoSubmit)};

          // Guard against rapid duplicate injection (e.g. React StrictMode or multiple callers)
          const imgKey = dataUrl.slice(0, 100) + dataUrl.length;
          const now = Date.now();
          if (window.__lastInjectedImageKey === imgKey && (now - (window.__lastInjectedImageTime || 0)) < 2000) {
            return { success: true, skipped: true };
          }
          window.__lastInjectedImageKey = imgKey;
          window.__lastInjectedImageTime = now;

          // Convert base64 dataUrl to File without network fetch (avoids CSP blocks)
          const parts = dataUrl.split(',');
          const mime = (parts[0].match(/:(.*?);/) || [])[1] || 'image/png';
          const bstr = atob(parts[1]);
          let n = bstr.length;
          const u8arr = new Uint8Array(n);
          while (n--) {
            u8arr[n] = bstr.charCodeAt(n);
          }
          const blob = new Blob([u8arr], { type: mime });
          const file = new File([blob], 'screenshot.png', { type: mime });

          const dt = new DataTransfer();
          dt.items.add(file);

          let inputEl = document.querySelector('#prompt-textarea')
            || document.querySelector('div[contenteditable="true"].ProseMirror')
            || document.querySelector('div[contenteditable="true"]')
            || document.querySelector('textarea[data-id="root"]')
            || document.querySelector('textarea');

          let injected = false;
          if (inputEl) {
            inputEl.focus();
            try {
              const pasteEvent = new ClipboardEvent('paste', {
                bubbles: true,
                cancelable: true,
                clipboardData: dt,
              });
              inputEl.dispatchEvent(pasteEvent);
              injected = true;
            } catch (e) {
              console.warn('ClipboardEvent paste failed:', e);
            }
          }

          // ONLY fallback to input[type="file"] if inputEl was not found.
          // NEVER do both, because ChatGPT listens to both paste AND file inputs, causing double attachments!
          if (!injected) {
            const fileInput = document.querySelector('input[type="file"]');
            if (fileInput) {
              try {
                fileInput.files = dt.files;
                fileInput.dispatchEvent(new Event('change', { bubbles: true }));
                injected = true;
              } catch (e) {}
            }
          }

          if (prompt && inputEl) {
            setTimeout(() => {
              inputEl.focus();
              if (inputEl.tagName.toLowerCase() === 'textarea') {
                inputEl.value = prompt;
                inputEl.dispatchEvent(new Event('input', { bubbles: true }));
                inputEl.dispatchEvent(new Event('change', { bubbles: true }));
              } else {
                document.execCommand('insertText', false, prompt);
              }

              if (shouldSubmit) {
                setTimeout(() => {
                  const sendBtn = document.querySelector('button[data-testid="send-button"]')
                    || document.querySelector('button[aria-label="Send prompt"]')
                    || document.querySelector('button[data-testid="fruitjuice-send-button"]')
                    || document.querySelector('button[aria-label*="Send"]');
                  if (sendBtn && !sendBtn.disabled) sendBtn.click();
                }, 400);
              }
            }, 400);
          }

          return { success: true };
        } catch (err) {
          return { success: false, error: String(err) };
        }
      })();
    `;

    try {
      const res = await webviewRef.current.executeJavaScript(script);
      if (res && res.success) {
        showFeedback(autoSubmit ? 'Screenshot sent to ChatGPT ✓' : 'Screenshot attached to ChatGPT ✓');
        return true;
      }
      return false;
    } catch (err) {
      console.error('Failed to attach screenshot to webview:', err);
      return false;
    }
  }, [ensureNormalTyping]);

  const lastSubmittedScreenshotRef = useRef<string | null>(null);

  // Watch for new screenshot arrival and automatically attach to ChatGPT
  useEffect(() => {
    if (!latestScreenshot?.preview) return;
    const isNewImage = latestScreenshot.preview !== lastAttachedScreenshotRef.current;
    const isNewSubmit = latestScreenshot.shouldAutoSubmit && latestScreenshot.preview !== lastSubmittedScreenshotRef.current;

    if (isNewImage || isNewSubmit) {
      lastAttachedScreenshotRef.current = latestScreenshot.preview;
      if (latestScreenshot.shouldAutoSubmit) {
        lastSubmittedScreenshotRef.current = latestScreenshot.preview;
      }
      const prompt = latestScreenshot.shouldAutoSubmit
        ? wrapPromptWithFraming('screenshot', framingMode, true)
        : '';
      injectScreenshotToAI(latestScreenshot.preview, prompt, Boolean(latestScreenshot.shouldAutoSubmit));
      if (latestScreenshot.shouldAutoSubmit && onClearScreenshot) {
        setTimeout(() => {
          onClearScreenshot();
        }, 1200);
      }
    }
  }, [latestScreenshot, injectScreenshotToAI, onClearScreenshot, framingMode]);

  // Direct send question to ChatGPT and clean up transcript
  const handleSendQuestion = (autoSubmit = true, customText?: string) => {
    const rawQ = (customText !== undefined ? customText : (isEditingTranscript ? editedTranscript : interviewerQuestion)).trim();
    if (!rawQ) {
      showFeedback('No interviewer question to send yet');
      return;
    }
    const framedPrompt = wrapPromptWithFraming(rawQ, framingMode, false);
    lastSentQuestionRef.current = rawQ;
    injectAndSubmitToAI(framedPrompt, autoSubmit, autoSubmit ? `Sent (${activeFramingConfig.shortLabel})` : 'Pasted to ChatGPT');
    handleClearTranscript();
  };

  // ── AUTO-SEND EFFECT: When interviewer finishes speaking a question ──
  useEffect(() => {
    const isSpeaking = Boolean(isInterviewerSpeaking);
    const activeQuestion = (interviewerQuestion || '').trim();

    if (wasSpeakingRef.current && !isSpeaking && autoSendToAI) {
      if (activeQuestion.length > 8 && activeQuestion !== lastSentQuestionRef.current) {
        // Run Smart Interrogative Filter (Speech VAD Noise Rejection)
        const filterResult = isSubstantiveInterviewQuestion(activeQuestion);
        if (!filterResult.valid) {
          console.log(`[AutoSend Filter] Ignored non-question utterance: "${activeQuestion}" (Reason: ${filterResult.reason})`);
          showFeedback(`Filtered speech chatter: "${activeQuestion.slice(0, 30)}…"`);
          wasSpeakingRef.current = isSpeaking;
          return;
        }

        if (autoSendTimerRef.current) clearTimeout(autoSendTimerRef.current);
        autoSendTimerRef.current = setTimeout(() => {
          if (activeQuestion !== lastSentQuestionRef.current) {
            lastSentQuestionRef.current = activeQuestion;
            const targetPromptText = filterResult.cleanedQuestion || activeQuestion;
            const framedPrompt = wrapPromptWithFraming(targetPromptText, framingMode, false);
            injectAndSubmitToAI(framedPrompt, true, `Auto-sent (${activeFramingConfig.shortLabel})`);
            handleClearTranscript();
          }
        }, 900);
      }
    }

    wasSpeakingRef.current = isSpeaking;

    return () => {
      if (autoSendTimerRef.current) clearTimeout(autoSendTimerRef.current);
    };
  }, [
    isInterviewerSpeaking,
    interviewerQuestion,
    autoSendToAI,
    injectAndSubmitToAI,
    handleClearTranscript,
    framingMode,
    activeFramingConfig.shortLabel,
    showFeedback,
  ]);

  // Webview lifecycle listeners
  useEffect(() => {
    const webview = webviewRef.current;
    // Chrome stealth spoofing script to bypass Cloudflare Turnstile bot detection and Google OAuth checks
    const SCRIPT_SPOOF_CHROME = `
      (function() {
        try {
          if (window.Navigator && window.Navigator.prototype && window.navigator.webdriver === true) {
            delete window.Navigator.prototype.webdriver;
            Object.defineProperty(window.Navigator.prototype, 'webdriver', {
              get: function() { return false; },
              configurable: true,
              enumerable: true
            });
          }
          if (window.navigator && window.navigator.webdriver === true) {
            delete window.navigator.webdriver;
            Object.defineProperty(window.navigator, 'webdriver', {
              get: function() { return false; },
              configurable: true,
              enumerable: true
            });
          }
          if (navigator.userAgentData) {
            const match = navigator.userAgent.match(/Chrome\\/(\\d+)/);
            const chromeVer = match ? match[1] : '150';
            const cleanBrands = [
              { brand: 'Google Chrome', version: chromeVer },
              { brand: 'Chromium', version: chromeVer },
              { brand: 'Not?A_Brand', version: '24' },
            ];
            const uad = {
              brands: cleanBrands,
              mobile: false,
              platform: ${JSON.stringify(isMac ? 'macOS' : 'Windows')},
              getHighEntropyValues: async () => ({
                architecture: ${JSON.stringify(isMac ? 'arm' : 'x86')},
                bitness: '64',
                brands: cleanBrands,
                mobile: false,
                model: '',
                platform: ${JSON.stringify(isMac ? 'macOS' : 'Windows')},
                platformVersion: '15.0.0',
              }),
              toJSON: () => ({
                brands: cleanBrands,
                mobile: false,
                platform: ${JSON.stringify(isMac ? 'macOS' : 'Windows')},
              }),
            };
            Object.defineProperty(navigator, 'userAgentData', { get: () => uad, configurable: true });
          }
          if (!window.chrome) {
            window.chrome = {};
          }
          const winChrome = window.chrome;
          if (!winChrome.app) {
            winChrome.app = {
              isInstalled: false,
              InstallState: { DISABLED: 'disabled', INSTALLED: 'installed', NOT_INSTALLED: 'not_installed' },
              RunningState: { CANNOT_RUN: 'cannot_run', READY_TO_RUN: 'ready_to_run', RUNNING: 'running' },
              getDetails: function() { return null; },
              getIsInstalled: function() { return false; },
              installState: function() {},
              runningState: function() { return 'cannot_run'; }
            };
          }
          if (!winChrome.csi) {
            winChrome.csi = function() {
              return { onloadT: Date.now(), pageT: Date.now(), startE: Date.now(), tran: 15 };
            };
          }
          if (!winChrome.loadTimes) {
            winChrome.loadTimes = function() {
              const now = Date.now() / 1000;
              return {
                commitLoadTime: now,
                connectionInfo: 'h2',
                finishDocumentLoadTime: now,
                finishLoadTime: now,
                firstPaintAfterLoadTime: 0,
                firstPaintTime: now,
                navigationType: 'Other',
                npnNegotiatedProtocol: 'h2',
                requestTime: now - 0.05,
                startLoadTime: now - 0.05,
                wasAlternateProtocolAvailable: false,
                wasFetchedViaSpdy: true,
                wasNpnNegotiated: true
              };
            };
          }
          if (window.outerWidth === 0) {
            Object.defineProperty(window, 'outerWidth', { get: () => window.innerWidth || 1280, configurable: true });
          }
          if (window.outerHeight === 0) {
            Object.defineProperty(window, 'outerHeight', { get: () => window.innerHeight || 800, configurable: true });
          }
        } catch (e) {}
      })();
    `;

    const onStartLoading = () => {
      setIsLoading(true);
      try {
        webview.executeJavaScript(SCRIPT_SPOOF_CHROME).catch(() => {});
      } catch {}
    };

    const onStopLoading = () => {
      setIsLoading(false);
      try {
        setCanGoBack(webview.canGoBack());
        setCanGoForward(webview.canGoForward());
        const u = webview.getURL();
        if (u && u !== 'about:blank') {
          setUrlInput(u);
          setCurrentUrl(u);
        }
        webview.executeJavaScript(SCRIPT_SPOOF_CHROME).catch(() => {});
      } catch {}
    };

    const onNavigate = (e: any) => {
      if (e.url) {
        setUrlInput(e.url);
        setCurrentUrl(e.url);
        try {
          webview.executeJavaScript(SCRIPT_SPOOF_CHROME).catch(() => {});
        } catch {}
      }
    };

    const onTitleUpdated = (e: any) => {
      if (e.title) {
        setPageTitle(e.title);
      }
    };

    // OAuth / Popups: Allow opening popup URLs directly inside this webview
    const onNewWindow = (e: any) => {
      if (e.url) {
        webview.loadURL(e.url);
      }
    };

    const SCRIPT_IN_WEBVIEW_FRAMING = `
      (function() {
        if (window.__nativelyInjected) return;
        window.__nativelyInjected = true;

        function findPromptInput() {
          return document.querySelector('#prompt-textarea')
            || document.querySelector('div[contenteditable="true"].ProseMirror')
            || document.querySelector('div[contenteditable="true"]')
            || document.querySelector('textarea[data-id="root"]')
            || document.querySelector('textarea');
        }

        function isAlreadyFramed(text) {
          if (!text) return true;
          const t = text.trim();
          return t.startsWith('CRITICAL:') || t.startsWith('INSTRUCTION:') || t.includes('Question: "');
        }

        function buildFramedPrompt(rawText, mode, directive) {
          if (!directive || mode === 'raw') return rawText;
          if (mode === 'bullets') {
            return directive + '\\n\\nQuestion: "' + rawText.trim() + '"\\n\\nOutput ONLY the 3 concise speaking bullet points. Under 40 words total.';
          }
          return directive + '\\n\\nQuestion: "' + rawText.trim() + '"';
        }

        function setInputValue(inputEl, newText) {
          if (inputEl.tagName.toLowerCase() === 'textarea' || inputEl.tagName.toLowerCase() === 'input') {
            const setter = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value')?.set
              || Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')?.set;
            if (setter) setter.call(inputEl, newText); else inputEl.value = newText;
            inputEl.dispatchEvent(new Event('input', { bubbles: true }));
            inputEl.dispatchEvent(new Event('change', { bubbles: true }));
          } else {
            inputEl.focus();
            document.execCommand('selectAll', false, null);
            const ok = document.execCommand('insertText', false, newText);
            if (!ok) {
              inputEl.textContent = newText;
              inputEl.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText', data: newText }));
            }
            inputEl.dispatchEvent(new Event('input', { bubbles: true }));
            inputEl.dispatchEvent(new Event('change', { bubbles: true }));
          }
        }

        document.addEventListener('keydown', function(e) {
          if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
            const mode = window.__nativelyFramingMode || 'bullets';
            const directive = window.__nativelyFramingDirective || '';
            if (!directive || mode === 'raw') return;

            const inputEl = findPromptInput();
            if (!inputEl) return;
            if (!inputEl.contains(e.target) && inputEl !== e.target) return;

            const currentText = inputEl.tagName.toLowerCase() === 'textarea'
              ? inputEl.value
              : (inputEl.innerText || inputEl.textContent || '');

            if (!currentText || !currentText.trim() || isAlreadyFramed(currentText)) return;

            e.preventDefault();
            e.stopPropagation();
            e.stopImmediatePropagation();

            const framed = buildFramedPrompt(currentText, mode, directive);
            setInputValue(inputEl, framed);

            setTimeout(function() {
              const sendBtn = document.querySelector('button[data-testid="send-button"]')
                || document.querySelector('button[aria-label="Send prompt"]')
                || document.querySelector('button[data-testid="fruitjuice-send-button"]')
                || document.querySelector('button[aria-label="Send Message"]')
                || document.querySelector('button[aria-label*="Send"]')
                || document.querySelector('button[aria-label*="submit"]')
                || document.querySelector('form button[type="submit"]');

              if (sendBtn && !sendBtn.disabled) {
                sendBtn.click();
              } else {
                const enterEv = new KeyboardEvent('keydown', {
                  bubbles: true,
                  cancelable: true,
                  key: 'Enter',
                  code: 'Enter',
                  keyCode: 13,
                  which: 13,
                });
                inputEl.dispatchEvent(enterEv);
              }
            }, 100);
          }
        }, true);

        document.addEventListener('click', function(e) {
          const mode = window.__nativelyFramingMode || 'bullets';
          const directive = window.__nativelyFramingDirective || '';
          if (!directive || mode === 'raw') return;

          const target = e.target;
          if (!target || !(target instanceof Element)) return;

          const sendBtn = target.closest('button[data-testid="send-button"], button[aria-label="Send prompt"], button[data-testid="fruitjuice-send-button"], button[aria-label="Send Message"], button[aria-label*="Send"], form button[type="submit"]');
          if (!sendBtn) return;

          const inputEl = findPromptInput();
          if (!inputEl) return;

          const currentText = inputEl.tagName.toLowerCase() === 'textarea'
            ? inputEl.value
            : (inputEl.innerText || inputEl.textContent || '');

          if (!currentText || !currentText.trim() || isAlreadyFramed(currentText)) return;

          e.preventDefault();
          e.stopPropagation();
          e.stopImmediatePropagation();

          const framed = buildFramedPrompt(currentText, mode, directive);
          setInputValue(inputEl, framed);

          setTimeout(function() {
            sendBtn.click();
          }, 100);
        }, true);
      })();
    `;

    const onDomReady = () => {
      isDomReadyRef.current = true;
      try {
        webview.executeJavaScript(SCRIPT_SPOOF_CHROME).catch(() => {});
        webview.executeJavaScript(SCRIPT_IN_WEBVIEW_FRAMING).catch(() => {});
      } catch {}
      syncFramingToWebview(framingMode);
    };

    const onPermissionRequest = (e: any) => {
      if (e.request && typeof e.request.allow === 'function') {
        e.request.allow();
      }
    };

    webview.addEventListener('did-start-loading', onStartLoading);
    webview.addEventListener('did-stop-loading', onStopLoading);
    webview.addEventListener('did-navigate', onNavigate);
    webview.addEventListener('did-navigate-in-page', onNavigate);
    webview.addEventListener('page-title-updated', onTitleUpdated);
    webview.addEventListener('new-window', onNewWindow);
    webview.addEventListener('dom-ready', onDomReady);
    webview.addEventListener('permissionrequest', onPermissionRequest);

    return () => {
      isDomReadyRef.current = false;
      try {
        webview.removeEventListener('did-start-loading', onStartLoading);
        webview.removeEventListener('did-stop-loading', onStopLoading);
        webview.removeEventListener('did-navigate', onNavigate);
        webview.removeEventListener('did-navigate-in-page', onNavigate);
        webview.removeEventListener('page-title-updated', onTitleUpdated);
        webview.removeEventListener('new-window', onNewWindow);
        webview.removeEventListener('dom-ready', onDomReady);
        webview.removeEventListener('permissionrequest', onPermissionRequest);
      } catch {}
    };
  }, [isMac, framingMode, syncFramingToWebview]);

  return (
    <div
      data-embedded-browser="true"
      className={`w-full h-full flex flex-col text-slate-100 overflow-hidden relative no-drag bg-transparent transition-all duration-300 ${
        dockPulse ? 'ring-2 ring-emerald-400/80 shadow-[0_0_25px_rgba(16,185,129,0.35)]' : ''
      } ${className || ''}`}
      onMouseDown={ensureNormalTyping}
    >
      {/* ── TOP NAV BAR (Standard Browser Header - Clean Space Management) ── */}
      <div
        className="h-10 border-b border-white/10 flex items-center justify-between px-2.5 shrink-0 gap-2 no-drag backdrop-blur-md"
        style={appearance?.codeHeaderStyle || { backgroundColor: 'rgba(0, 0, 0, 0.45)' }}
      >
        {/* Left: Navigation and Compact Stealth Shield */}
        <div className="flex items-center gap-1.5 shrink-0">
          <div className="flex items-center gap-0.5 bg-white/5 border border-white/10 p-0.5 rounded-lg text-slate-400">
            <button
              onClick={handleBack}
              disabled={!canGoBack}
              className={`p-1 rounded-md transition-colors ${
                canGoBack ? 'hover:bg-white/10 hover:text-slate-100 cursor-pointer' : 'opacity-25 cursor-not-allowed'
              }`}
              title="Back"
            >
              <ArrowLeft size={13} />
            </button>
            <button
              onClick={handleForward}
              disabled={!canGoForward}
              className={`p-1 rounded-md transition-colors ${
                canGoForward ? 'hover:bg-white/10 hover:text-slate-100 cursor-pointer' : 'opacity-25 cursor-not-allowed'
              }`}
              title="Forward"
            >
              <ArrowRight size={13} />
            </button>
            <button
              onClick={handleReload}
              className="p-1 rounded-md hover:bg-white/10 hover:text-slate-100 transition-colors cursor-pointer"
              title={isLoading ? 'Stop' : 'Reload'}
            >
              <RotateCcw size={12} className={isLoading ? 'animate-spin text-blue-400' : ''} />
            </button>
            <button
              onClick={handleHome}
              className="p-1 rounded-md hover:bg-white/10 hover:text-slate-100 transition-colors cursor-pointer"
              title="Open ChatGPT"
            >
              <Home size={12} />
            </button>
            <button
              onClick={handleOpenExternal}
              className={`p-1 rounded-md transition-colors cursor-pointer ${
                isAuthOrChallenge
                  ? 'bg-blue-500/20 text-blue-300 hover:bg-blue-500/30 ring-1 ring-blue-500/40'
                  : 'hover:bg-white/10 text-slate-400 hover:text-slate-100'
              }`}
              title="Open current page in system browser (Chrome/Safari) - useful for logins or extensions"
            >
              <ExternalLink size={12} />
            </button>
          </div>

          {/* Compact Stealth Badge (Saves ~110px space!) */}
          <div
            className="flex items-center gap-1 px-1.5 py-1 rounded-md bg-emerald-500/10 border border-emerald-500/25 text-emerald-400 text-[10px] font-medium shrink-0 cursor-help"
            title="Screen-Share Invisible: Completely hidden from Zoom, Google Meet, Teams, Slack & OBS screen share."
          >
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            <EyeOff size={11} />
            <span className="text-[10px] hidden md:inline">Stealth</span>
          </div>
        </div>

        {/* Center: URL input (compact & responsive) */}
        <div className="flex-1 max-w-[340px] min-w-[130px] flex items-center gap-1.5">
          <div className="w-full relative flex items-center">
            <span className="absolute left-2 text-slate-500 pointer-events-none">
              {currentUrl.startsWith('https://') ? (
                <Lock size={10} className="text-emerald-400/80" />
              ) : (
                <Search size={10} />
              )}
            </span>
            <input
              type="text"
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              onKeyDown={handleKeyDown}
              onFocus={ensureNormalTyping}
              placeholder="Search or URL..."
              title={pageTitle}
              className="w-full bg-black/40 hover:bg-black/60 focus:bg-black/80 text-[11px] text-slate-100 pl-6 pr-10 py-1 rounded-md border border-white/10 focus:border-blue-500/60 focus:outline-none transition-all truncate select-text cursor-text"
              style={appearance?.inputStyle}
            />
            <button
              onClick={() => navigateTo(urlInput)}
              className="absolute right-1 px-1.5 py-0.5 rounded text-[9px] font-medium bg-blue-600 hover:bg-blue-500 text-white transition-colors cursor-pointer"
            >
              Go
            </button>
          </div>
          {isAuthOrChallenge && (
            <button
              onClick={handleOpenExternal}
              className="flex items-center gap-1 px-2 py-1 rounded text-[10px] font-semibold bg-blue-600/30 hover:bg-blue-600/50 text-blue-200 border border-blue-400/40 transition-colors shrink-0 cursor-pointer shadow-sm"
              title="Open login page in system Chrome/Safari"
            >
              <ExternalLink size={10} />
              <span className="hidden sm:inline">Chrome</span>
            </button>
          )}
        </div>

        {/* Right actions: Eye-Contact + Ghost Mode + Screenshot + Switch back to Assistant Chat */}
        <div className="flex items-center gap-1 shrink-0">
          {/* Eye-Contact Webcam Dock Button */}
          <button
            onClick={handleDockToWebcam}
            className={`flex items-center gap-1 px-2 py-1 rounded-lg border transition-all text-xs font-medium cursor-pointer ${
              isWebcamDocked || dockPulse
                ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/50 shadow-sm shadow-emerald-500/20 ring-1 ring-emerald-500/40'
                : 'text-slate-300 hover:text-white bg-white/5 hover:bg-white/10 border-white/10 hover:border-emerald-500/30'
            }`}
            title={`Snap overlay directly under your webcam for natural eye contact during interviews. Shortcut: ${webcamShortcut}`}
          >
            <Eye size={12} className={isWebcamDocked ? 'text-emerald-400' : 'text-slate-400'} />
            <span className="hidden sm:inline text-[11px] font-semibold">Eye-Contact</span>
            {isWebcamDocked && <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />}
          </button>

          {/* Ghost Mode (Click-Through to IDE) Toggle */}
          <button
            onClick={toggleGhostMode}
            className={`flex items-center gap-1 px-2 py-1 rounded-lg border transition-all text-xs font-medium cursor-pointer ${
              isGhostMode
                ? 'bg-amber-500/25 text-amber-200 border-amber-500/50 shadow-sm shadow-amber-500/30 ring-1 ring-amber-500/40'
                : 'text-slate-300 hover:text-white bg-white/5 hover:bg-white/10 border-white/10 hover:border-amber-500/30'
            }`}
            title={
              isGhostMode
                ? `Ghost Mode ACTIVE: Clicks pass directly through into VS Code / your IDE. Press ${ghostShortcut} to toggle off.`
                : `Ghost Mode: Click straight through into VS Code / CoderPad while overlay stays visible. Shortcut: ${ghostShortcut}`
            }
          >
            <Ghost size={12} className={isGhostMode ? 'text-amber-400 animate-pulse' : 'text-slate-400'} />
            <span className="hidden sm:inline text-[11px] font-semibold">{isGhostMode ? 'Ghost ON' : 'Ghost'}</span>
            {isGhostMode && <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-ping" />}
          </button>

          {/* Screenshot capture button (Cmd+Shift+H) */}
          <button
            onClick={() => {
              if (onTakeSelectiveScreenshot) onTakeSelectiveScreenshot();
            }}
            className="flex items-center gap-1 px-2 py-1 rounded-lg text-slate-300 hover:text-white bg-white/5 hover:bg-white/10 border border-white/10 transition-colors text-xs font-medium cursor-pointer"
            title="Capture Screenshot and attach to ChatGPT (Cmd+Shift+H)"
          >
            <Camera size={12} className="text-sky-400" />
            <span className="hidden md:inline text-[11px]">Shot</span>
          </button>

          {onClose && (
            <button
              onClick={onClose}
              className="flex items-center gap-1 px-2 py-1 rounded-lg text-slate-300 hover:text-white bg-white/5 hover:bg-white/10 border border-white/10 transition-colors text-xs font-medium cursor-pointer"
              title="Switch back to Assistant Chat"
            >
              <MessageSquare size={12} className="text-purple-400" />
              <span className="hidden sm:inline text-[11px]">Chat</span>
              <X size={12} className="opacity-60 ml-0.5" />
            </button>
          )}
        </div>
      </div>

      {/* ── DEDICATED VISUAL AI MODE & ENGINE BAR (Prominent, High-Contrast) ── */}
      <div className="h-9 bg-black/60 border-b border-white/10 flex items-center justify-between px-3 gap-2 shrink-0 no-drag backdrop-blur-md">
        {/* Left: Prominent AI Interview Framing Modes */}
        <div className="flex items-center gap-1.5 overflow-x-auto custom-scrollbar py-0.5">
          <span className="text-[10px] text-purple-300 uppercase tracking-wider font-bold flex items-center gap-1 shrink-0 mr-1">
            <Sparkles size={12} className="text-purple-400 animate-pulse" />
            <span>AI Mode:</span>
          </span>
          {INTERVIEW_FRAMING_MODES.map((mode) => {
            const isActive = framingMode === mode.id;
            let activeColorClasses = 'bg-purple-600/40 text-purple-100 border-purple-400/80 shadow-purple-500/20';
            if (mode.id === 'bullets') activeColorClasses = 'bg-emerald-500/25 text-emerald-200 border-emerald-400 shadow-emerald-500/25 ring-1 ring-emerald-500/50';
            if (mode.id === 'code') activeColorClasses = 'bg-sky-500/25 text-sky-200 border-sky-400 shadow-sky-500/25 ring-1 ring-sky-500/50';
            if (mode.id === 'system') activeColorClasses = 'bg-purple-500/30 text-purple-200 border-purple-400 shadow-purple-500/25 ring-1 ring-purple-500/50';
            if (mode.id === 'edge_cases') activeColorClasses = 'bg-amber-500/25 text-amber-200 border-amber-400 shadow-amber-500/25 ring-1 ring-amber-500/50';
            if (mode.id === 'raw') activeColorClasses = 'bg-white/20 text-white border-white/50 shadow-white/10 ring-1 ring-white/30';

            return (
              <button
                key={mode.id}
                onClick={() => handleSelectFramingMode(mode.id)}
                className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-all shrink-0 cursor-pointer flex items-center gap-1.5 border ${
                  isActive
                    ? `${activeColorClasses} shadow-md`
                    : 'text-slate-400 hover:text-slate-200 bg-white/5 hover:bg-white/10 border-white/5'
                }`}
                title={`${mode.label}: ${mode.description}`}
              >
                <span>{mode.icon}</span>
                <span>{mode.shortLabel}</span>
                {isActive && <span className="w-1.5 h-1.5 rounded-full bg-current" />}
              </button>
            );
          })}
        </div>

        {/* Right: Quick AI Engine Switcher */}
        <div className="flex items-center gap-1 shrink-0 border-l border-white/10 pl-2">
          {QUICK_BOOKMARKS.slice(0, 4).map((bm) => {
            const isEngineActive = currentUrl.includes(bm.name.toLowerCase());
            return (
              <button
                key={bm.name}
                onClick={() => navigateTo(bm.url)}
                className={`px-2 py-0.5 rounded text-[10px] font-medium transition-all shrink-0 cursor-pointer ${
                  isEngineActive
                    ? 'bg-blue-600/40 text-blue-200 border border-blue-400/60 font-semibold'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-white/5'
                }`}
              >
                {bm.name}
              </button>
            );
          })}
        </div>
      </div>

      {/* ── GHOST MODE ACTIVE BANNER ── */}
      {isGhostMode && (
        <div className="bg-amber-950/70 border-b border-amber-500/40 px-3 py-1 shrink-0 flex items-center justify-between text-[11px] text-amber-200/90 select-none backdrop-blur-md">
          <div className="flex items-center gap-2">
            <Ghost size={12} className="text-amber-400 shrink-0" />
            <span>
              <strong>Ghost Mode Active:</strong> Mouse clicks pass straight through into your code editor.
            </span>
          </div>
          <div className="flex items-center gap-2 text-[10px] text-amber-300 font-mono bg-amber-500/20 px-2 py-0.5 rounded border border-amber-500/30">
            Press {ghostShortcut} to exit
          </div>
        </div>
      )}

      {/* ── ATTACHED SCREENSHOT BAR (If a screenshot was just captured) ── */}
      {latestScreenshot?.preview && (
        <div className="bg-sky-950/40 border-b border-sky-500/30 px-3 py-1 shrink-0 flex items-center justify-between gap-2 no-drag">
          <div className="flex items-center gap-2 min-w-0 flex-1">
            <Paperclip size={12} className="text-sky-400 shrink-0" />
            <span className="text-[11px] font-medium text-sky-200 shrink-0">Screenshot captured:</span>
            <img
              src={latestScreenshot.preview}
              alt="Screenshot preview"
              className="h-6 w-10 object-cover rounded border border-sky-400/40 shrink-0"
            />
            <span className="text-[10px] text-slate-400 truncate">Ready to analyze with ChatGPT</span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              onClick={async () => {
                const prompt = wrapPromptWithFraming('screenshot', framingMode, true);
                await injectScreenshotToAI(latestScreenshot.preview, prompt, true);
                onClearScreenshot?.();
              }}
              className="px-2 py-0.5 rounded text-[10px] font-medium bg-sky-600 hover:bg-sky-500 text-white transition-all cursor-pointer flex items-center gap-1"
              title={`Analyze screenshot in ${activeFramingConfig.label} mode`}
            >
              <span>{activeFramingConfig.icon}</span>
              <span>Analyze ({activeFramingConfig.shortLabel})</span>
            </button>
            <button
              onClick={async () => {
                await injectScreenshotToAI(latestScreenshot.preview, '', false);
                onClearScreenshot?.();
              }}
              className="px-2 py-0.5 rounded text-[10px] font-medium bg-white/10 hover:bg-white/15 text-slate-200 transition-all cursor-pointer"
              title="Paste image into ChatGPT prompt box without sending"
            >
              Paste Image
            </button>
            {onClearScreenshot && (
              <button
                onClick={onClearScreenshot}
                className="p-1 text-slate-400 hover:text-white rounded hover:bg-white/10 transition-colors"
                title="Dismiss screenshot"
              >
                <X size={12} />
              </button>
            )}
          </div>
        </div>
      )}

      {/* ── LIVE INTERVIEWER BAR (Only displayed when there is live speech / question) ── */}
      {interviewerQuestion.trim() && (
        <div className="bg-purple-950/60 border-b border-purple-500/40 px-3 py-1.5 shrink-0 flex flex-col gap-1.5 no-drag backdrop-blur-md transition-all">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 min-w-0 flex-1">
              <span className="flex items-center gap-1.5 shrink-0 text-[11px] font-semibold text-purple-300">
                <span className="relative flex h-2 w-2">
                  {isInterviewerSpeaking ? (
                    <>
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-purple-400 opacity-75" />
                      <span className="relative inline-flex rounded-full h-2 w-2 bg-purple-500" />
                    </>
                  ) : (
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-400" />
                  )}
                </span>
                <span>{isInterviewerSpeaking ? 'Interviewer speaking…' : 'Question:'}</span>
              </span>

              {/* Smart Question Filter Status Pill */}
              {(() => {
                const evalResult = isSubstantiveInterviewQuestion(interviewerQuestion);
                return evalResult.valid ? (
                  <span
                    className="shrink-0 text-[10px] font-semibold px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 flex items-center gap-1"
                    title="Substantive technical question detected"
                  >
                    <span>🎯</span>
                    <span>Question</span>
                  </span>
                ) : (
                  <span
                    className="shrink-0 text-[10px] font-medium px-1.5 py-0.5 rounded bg-slate-500/20 text-slate-300 border border-white/10 flex items-center gap-1"
                    title={`Speech noise / filler filtered: ${evalResult.reason || 'Not a question'}`}
                  >
                    <span>💬</span>
                    <span>Chatter (Filtered)</span>
                  </span>
                );
              })()}

              {!isEditingTranscript && (
                <span
                  className="text-[12px] text-purple-100 truncate font-normal opacity-95"
                  title={interviewerQuestion}
                >
                  “{interviewerQuestion}”
                </span>
              )}
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {/* Auto-Send Toggle */}
              <button
                onClick={() => {
                  const next = !autoSendToAI;
                  setAutoSendToAI(next);
                  if (onToggleAutoAnswer) onToggleAutoAnswer();
                  showFeedback(next ? 'Auto-send to ChatGPT: ON' : 'Auto-send to ChatGPT: OFF');
                }}
                className={`flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-medium border transition-all cursor-pointer ${
                  autoSendToAI
                    ? 'bg-amber-500/20 text-amber-300 border-amber-500/30 animate-pulse'
                    : 'bg-white/5 text-slate-400 border-white/10 hover:text-slate-200'
                }`}
                title="Automatically send question to ChatGPT when interviewer stops speaking"
              >
                <Zap size={11} className={autoSendToAI ? 'text-amber-400 fill-amber-400' : ''} />
                <span>Auto-Send</span>
              </button>

              {/* Edit button */}
              <button
                onClick={() => {
                  if (isEditingTranscript) {
                    setIsEditingTranscript(false);
                  } else {
                    setEditedTranscript(interviewerQuestion);
                    setIsEditingTranscript(true);
                  }
                }}
                className={`flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium transition-all cursor-pointer ${
                  isEditingTranscript
                    ? 'bg-purple-600 text-white'
                    : 'bg-white/10 hover:bg-white/15 text-purple-200'
                }`}
                title={isEditingTranscript ? 'Done editing' : 'Edit transcript before sending'}
              >
                <Pencil size={11} />
                <span>{isEditingTranscript ? 'Done' : 'Edit'}</span>
              </button>

              {/* Paste to ChatGPT (without submitting) */}
              <button
                onClick={() => handleSendQuestion(false)}
                className="px-2 py-0.5 rounded text-[11px] font-medium bg-white/10 hover:bg-white/15 text-slate-200 transition-all cursor-pointer"
                title="Paste question into ChatGPT input box and clear transcript"
              >
                Paste
              </button>

              {/* Send to ChatGPT & submit */}
              <button
                onClick={() => handleSendQuestion(true)}
                className="flex items-center gap-1 px-2.5 py-0.5 rounded text-[11px] font-medium bg-emerald-600 hover:bg-emerald-500 text-white shadow-sm transition-all cursor-pointer active:scale-95"
                title="Inject question into ChatGPT, submit, and clear transcript"
              >
                <Send size={11} />
                <span>Ask ChatGPT</span>
              </button>

              {/* Discard cross button */}
              <button
                onClick={handleClearTranscript}
                className="p-1 text-slate-400 hover:text-white rounded hover:bg-white/10 transition-colors ml-0.5"
                title="Discard transcript (Esc)"
              >
                <X size={13} />
              </button>
            </div>
          </div>

          {/* Inline Edit Box when editing */}
          {isEditingTranscript && (
            <div className="flex items-center gap-2 pt-1 border-t border-purple-500/20">
              <input
                type="text"
                value={editedTranscript}
                onChange={(e) => setEditedTranscript(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleSendQuestion(true, editedTranscript);
                  } else if (e.key === 'Escape') {
                    setIsEditingTranscript(false);
                  }
                }}
                className="flex-1 bg-black/50 text-[12px] text-white px-2.5 py-1 rounded border border-purple-400/40 focus:border-purple-400 focus:outline-none select-text cursor-text"
                placeholder="Edit transcript text..."
                autoFocus
              />
              <button
                onClick={() => handleSendQuestion(true, editedTranscript)}
                className="px-2.5 py-1 rounded text-[11px] font-medium bg-purple-600 hover:bg-purple-500 text-white transition-colors cursor-pointer shrink-0"
                title="Send edited question to ChatGPT and clear"
              >
                Send to GPT
              </button>
              <button
                onClick={() => handleSendQuestion(false, editedTranscript)}
                className="px-2 py-1 rounded text-[11px] font-medium bg-white/10 hover:bg-white/15 text-purple-200 transition-colors cursor-pointer shrink-0"
                title="Paste edited question into ChatGPT input"
              >
                Paste
              </button>
              <button
                onClick={() => setIsEditingTranscript(false)}
                className="px-2 py-1 rounded text-[11px] font-medium text-slate-400 hover:text-slate-200 transition-colors cursor-pointer shrink-0"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      )}

      {/* ── LOADING PROGRESS BAR ── */}
      {isLoading && (
        <div className="w-full h-[2px] bg-white/5 overflow-hidden shrink-0">
          <div className="h-full bg-gradient-to-r from-blue-500 via-sky-400 to-indigo-500 animate-pulse w-full" />
        </div>
      )}

      {/* ── NORMAL WEBVIEW CONTAINER (Full Mouse, Keyboard, and Scroll Interaction with Opacity) ── */}
      <div
        className="flex-1 w-full h-full relative overflow-hidden select-text no-drag bg-transparent"
        style={{
          userSelect: 'text',
        }}
        onMouseDown={ensureNormalTyping}
      >
        <webview
          ref={webviewRef}
          src={initialUrl}
          partition="persist:natively_stealth_browser"
          useragent={chromeUserAgent}
          className="w-full h-full border-0 select-text no-drag"
          allowpopups
          tabIndex={0}
          webpreferences="contextIsolation=no, nodeIntegration=no, webSecurity=yes, plugins=yes"
          style={{
            width: '100%',
            height: '100%',
            userSelect: 'text',
            opacity: overlayOpacity,
          }}
        />

        {/* Floating Feedback Pill */}
        {feedbackNotice && (
          <div className="absolute bottom-4 right-4 z-50 flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-black/85 text-emerald-300 text-xs border border-emerald-500/30 shadow-2xl backdrop-blur-md animate-in fade-in slide-in-from-bottom-2 duration-200">
            <Check size={13} className="text-emerald-400" />
            <span>{feedbackNotice}</span>
          </div>
        )}
      </div>
    </div>
  );
}
