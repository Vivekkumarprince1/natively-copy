import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const require = createRequire(import.meta.url);

const Simple = require(path.resolve(__dirname, '../../../../dist-electron/electron/intelligence/autoAnswer/SimpleAutoAnswer.js'));
const { SimpleAutoAnswerEngine, STABILITY_MS, INTERVIEW_DIRECTIVE_PATTERN, FALLBACK_INTERROGATIVE } = Simple;

const Planner = require(path.resolve(__dirname, '../../../../dist-electron/electron/llm/PlannerDecision.js'));
const { planNextAssistantAction } = Planner;

const Classifier = require(path.resolve(__dirname, '../../../../dist-electron/electron/llm/IntentClassifier.js'));
const { classifyIntent } = Classifier;

class FakeClock {
  constructor() { this.current = 1000; this.timers = []; this.nextId = 1; }
  now() { return this.current; }
  setTimeout(fn, ms) {
    const id = this.nextId++;
    this.timers.push({ id, due: this.current + ms, fn });
    this.timers.sort((a, b) => a.due - b.due);
    return id;
  }
  clearTimeout(id) {
    const idx = this.timers.findIndex(t => t.id === id);
    if (idx !== -1) this.timers.splice(idx, 1);
  }
  async advance(ms) {
    const target = this.current + ms;
    while (this.timers.length > 0 && this.timers[0].due <= target) {
      const next = this.timers.shift();
      this.current = next.due;
      await next.fn();
    }
    this.current = target;
  }
}

function makeSimple(judgeImpl) {
  const clock = new FakeClock();
  const state = { dispatched: [] };
  const host = {
    isEnabled: () => true,
    isMeetingActive: () => true,
    meetingGeneration: () => 1,
    engineAccepting: () => true,
    recentTurns: () => [],
    dispatch: async (q) => { state.dispatched.push(q); },
    ...(judgeImpl ? { judgeCandidate: (req) => judgeImpl(req) } : {}),
  };
  const engine = new SimpleAutoAnswerEngine(host, clock);
  return {
    engine,
    clock,
    state,
    interviewer: (text, final = true, punctuationSource = 'provider') => {
      engine.ingest({
        speaker: 'interviewer',
        text,
        final,
        timestamp: clock.now(),
        origin: 'stt',
        punctuationSource,
      });
    },
    advance: (ms) => clock.advance(ms),
  };
}

test('fallback dispatch: interview directive ending in a period triggers auto-answer when judge is unavailable', async () => {
  const h = makeSimple(null); // Judge unavailable
  const prompt = "On your resume, you mentioned working as a project manager at CodingBeds. Tell me about the most impactful project you worked on, specifically your role, technologies you used, challenges you hit, how you solve them, and the final outcome. Answer like it's an interview.";
  
  h.interviewer(prompt, true, 'provider'); // Punctuated by STT with a period
  await h.advance(STABILITY_MS + 200);

  assert.equal(h.state.dispatched.length, 1, 'interview directive ending in period must be dispatched');
  assert.ok(h.state.dispatched[0].text.includes('most impactful project'));
});

test('fallback dispatch: system design scenario ending in a period triggers auto-answer when judge is unavailable', async () => {
  const h = makeSimple(null);
  const scenario = "Imagine you're designing a simple real-time chat system.";

  h.interviewer(scenario, true, 'provider');
  await h.advance(STABILITY_MS + 200);

  assert.equal(h.state.dispatched.length, 1, 'system design scenario ending in period must be dispatched');
  assert.ok(h.state.dispatched[0].text.includes("Imagine you're designing"));
});

test('fallback dispatch: plain statement without question or directive stays silent', async () => {
  const h = makeSimple(null);
  h.interviewer("We are looking forward to our sync later today.", true, 'provider');
  await h.advance(STABILITY_MS + 200);

  assert.equal(h.state.dispatched.length, 0, 'plain statement must stay silent when judge is unavailable');
});

test('INTERVIEW_DIRECTIVE_PATTERN matches common interview imperatives', () => {
  assert.ok(INTERVIEW_DIRECTIVE_PATTERN.test("Tell me about your previous role"));
  assert.ok(INTERVIEW_DIRECTIVE_PATTERN.test("Walk me through your resume"));
  assert.ok(INTERVIEW_DIRECTIVE_PATTERN.test("Explain how React handles reconciliation"));
  assert.ok(INTERVIEW_DIRECTIVE_PATTERN.test("Describe a challenging technical problem"));
  assert.ok(INTERVIEW_DIRECTIVE_PATTERN.test("Imagine you're designing a distributed queue"));
  assert.ok(INTERVIEW_DIRECTIVE_PATTERN.test("You're building an e-commerce platform"));
  assert.ok(INTERVIEW_DIRECTIVE_PATTERN.test("How would you optimize this query"));
});

test('IntentClassifier: classifies system design prompt as deep_dive with high confidence', async () => {
  const result = await classifyIntent("Imagine you're designing a simple real-time chat system.", "", 0);
  assert.equal(result.intent, 'deep_dive');
  assert.ok(result.confidence >= 0.85);
});

test('IntentClassifier: classifies most impactful project prompt as deep_dive or behavioral with high confidence', async () => {
  const result = await classifyIntent("Tell me about the most impactful project you worked on.", "", 0);
  assert.ok(result.intent === 'deep_dive' || result.intent === 'behavioral');
  assert.ok(result.confidence >= 0.85);
});

test('PlannerDecision: plans an answer for scenario prompt without question mark', () => {
  const decision = planNextAssistantAction({
    triggerQuestion: "Imagine you're designing a simple real-time chat system.",
    confidence: 0.9,
    transcriptContext: "Imagine you're designing a simple real-time chat system.",
    now: 10000,
    lastTriggerTime: 0,
  });
  assert.equal(decision.kind, 'answer');
  assert.equal(decision.reason, 'answerable_question');
});

test('Timeout fallback message logic: technical/general questions do NOT claim profile refusal', () => {
  const AnswerPlanner = require(path.resolve(__dirname, '../../../../dist-electron/electron/llm/AnswerPlanner.js'));
  const { planAnswer } = AnswerPlanner;

  const technicalPlan = planAnswer({ question: "What is REACT?", source: 'manual_input', speakerPerspective: 'user' });
  const isProfileQuery = technicalPlan.answerType === 'identity_answer'
    || technicalPlan.answerType === 'profile_fact_answer'
    || technicalPlan.answerType === 'project_answer'
    || technicalPlan.answerType === 'skills_answer'
    || technicalPlan.answerType === 'skill_experience_answer'
    || technicalPlan.answerType === 'experience_answer'
    || technicalPlan.answerType === 'jd_fit_answer'
    || technicalPlan.answerType === 'gap_analysis_answer'
    || technicalPlan.answerType === 'resume_jd_fit_answer'
    || technicalPlan.answerType === 'resume_jd_gap_answer'
    || technicalPlan.answerType === 'resume_jd_intro_answer'
    || technicalPlan.answerType === 'project_followup_answer';

  assert.equal(isProfileQuery, false, 'What is REACT? must NOT be classified as profile query');

  const fbTechnical = isProfileQuery
    ? "The model did not produce an answer in time, so I won't guess from your profile."
    : "The response took longer than expected to generate. Please try asking again or check your model connection.";

  assert.equal(fbTechnical, "The response took longer than expected to generate. Please try asking again or check your model connection.");

  const profilePlan = planAnswer({ question: "Tell me about yourself and your background", source: 'manual_input', speakerPerspective: 'user' });
  const isProfileQuery2 = profilePlan.answerType === 'identity_answer'
    || profilePlan.answerType === 'profile_fact_answer'
    || profilePlan.answerType === 'project_answer'
    || profilePlan.answerType === 'skills_answer'
    || profilePlan.answerType === 'skill_experience_answer'
    || profilePlan.answerType === 'experience_answer'
    || profilePlan.answerType === 'jd_fit_answer'
    || profilePlan.answerType === 'gap_analysis_answer'
    || profilePlan.answerType === 'resume_jd_fit_answer'
    || profilePlan.answerType === 'resume_jd_gap_answer'
    || profilePlan.answerType === 'resume_jd_intro_answer'
    || profilePlan.answerType === 'project_followup_answer';

  assert.equal(isProfileQuery2, true, 'Tell me about yourself must be a profile query');
  const fbProfile = isProfileQuery2
    ? "The model did not produce an answer in time, so I won't guess from your profile."
    : "The response took longer than expected to generate. Please try asking again or check your model connection.";
  assert.equal(fbProfile, "The model did not produce an answer in time, so I won't guess from your profile.");
});

test('multi-part question with acoustic mic bleed does NOT wipe pending interviewer text', async () => {
  let judgeCalls = [];
  const h = makeSimple(async (req) => {
    judgeCalls.push(req.candidateText);
    if (req.candidateText && req.candidateText.trim().endsWith('schema, ID,')) {
      // Incomplete fragment
      return JSON.stringify({
        is_ask: true,
        directed_at_user: true,
        complete: false,
        act: 'incomplete',
        action: 'silent',
        answerability: 0.2,
        question_text: null,
      });
    }
    return JSON.stringify({
      is_ask: true,
      directed_at_user: true,
      complete: true,
      act: 'technical',
      action: 'answer',
      answerability: 0.95,
      question_text: req.candidateText,
    });
  });

  // Segment 1
  const seg1 = "All right, let's go. Say you're asked to build a URL shortener. Walk me through the high-level design, API endpoints, schema, ID,";
  h.interviewer(seg1);
  await h.advance(STABILITY_MS + 200);

  // Acoustic echo of segment 1 arrives on user channel
  const echo = "All right, let's go. Say you're asked to build a URL shortener. Walk me through the high-level design, API endpoints, schema, ID";
  h.engine.ingest({
    speaker: 'user',
    text: echo,
    final: true,
    timestamp: h.clock.now(),
    origin: 'stt',
  });
  await h.advance(200);

  // Segment 2
  const seg2 = "generation and how you'd handle heavy read traffic you know";
  h.interviewer(seg2);
  await h.advance(STABILITY_MS + 200);

  // Debug trace:
  // console.log('Judge calls:', judgeCalls);
  // console.log('Dispatched:', h.state.dispatched);
  assert.equal(h.state.dispatched.length, 1, `dispatched count was ${h.state.dispatched.length}, items: ${JSON.stringify(h.state.dispatched)}, judgeCalls: ${JSON.stringify(judgeCalls)}`);
  const dispatched = h.state.dispatched[0].text;
  assert.ok(dispatched.includes('URL shortener'), 'dispatched text must include segment 1');
  assert.ok(dispatched.includes('heavy read traffic'), `dispatched text must include segment 2, got: ${dispatched}`);
});

test('turn-classifier: classifies URL shortener design as SYSTEM_DESIGN / GENERAL_TECHNICAL', async () => {
  const Classifier = require(path.resolve(__dirname, '../../../../dist-electron/electron/context-intelligence/question/turn-classifier.js'));
  const Registry = require(path.resolve(__dirname, '../../../../dist-electron/electron/context-intelligence/policies/mode-policy-registry.js'));
  const { classifyTurn } = Classifier;
  const { MODE_POLICIES } = Registry;

  const q = "All right, let's go. Say you're asked to build a URL shortener. Walk me through the high-level design, API endpoints, schema, ID, generation and how you'd handle heavy read traffic you know";
  const result = classifyTurn({
    resolvedQuestion: q,
    policy: MODE_POLICIES.general,
    isFollowUp: false,
  });

  assert.ok(result.questionTypes.includes('SYSTEM_DESIGN'), `expected SYSTEM_DESIGN in ${result.questionTypes}`);
  assert.ok(result.claimTypes.includes('GENERAL_TECHNICAL'), `expected GENERAL_TECHNICAL in ${result.claimTypes}`);
  assert.ok(!result.claimTypes.includes('DOCUMENT_FACT'), 'system design prompt must NOT require DOCUMENT_FACT');
});

test('instant two-layer interviewer input streaming: updates in real time on partial and final', async () => {
  // Simulate live speech streaming into input box mirroring voiceInput + manualTranscript
  let inputValue = '';
  let userTypedPrefix = '';
  let interviewerFinalText = '';
  let interviewerPartialText = '';
  let inputOriginIsInterviewer = false;
  let messages = [];

  const handleInterviewerTranscript = (text, isFinal) => {
    if (!inputOriginIsInterviewer) {
      userTypedPrefix = inputValue;
    }
    if (isFinal) {
      interviewerFinalText = interviewerFinalText ? `${interviewerFinalText} ${text}` : text;
      interviewerPartialText = '';
    } else {
      interviewerPartialText = text.trim();
    }
    const parts = [userTypedPrefix.trim(), interviewerFinalText.trim(), interviewerPartialText.trim()].filter(Boolean);
    inputValue = parts.join(' ');
    inputOriginIsInterviewer = Boolean(interviewerFinalText || interviewerPartialText);
  };

  // Case 1: Partial chunk arrives -> instantly reflected in inputValue
  handleInterviewerTranscript('What is the difference', false);
  assert.equal(inputValue, 'What is the difference', 'partial must update input immediately');
  assert.equal(messages.length, 0, 'no message bubble should be added while speaking');

  // Case 2: Subsequent partial arrives
  handleInterviewerTranscript('What is the difference between SQL and NoSQL?', false);
  assert.equal(inputValue, 'What is the difference between SQL and NoSQL?');

  // Case 3: Final transcript chunk arrives -> committed to final text
  handleInterviewerTranscript('What is the difference between SQL and NoSQL?', true);
  assert.equal(inputValue, 'What is the difference between SQL and NoSQL?');
  assert.equal(messages.length, 0, 'still sitting in input box before submission');

  // Case 4: Auto-Answer is ENABLED -> auto-submits on completion
  const handleAutoAnswerSubmitting = (question) => {
    inputValue = '';
    userTypedPrefix = '';
    interviewerFinalText = '';
    interviewerPartialText = '';
    inputOriginIsInterviewer = false;
    messages.push({ role: 'interviewer', text: question });
  };

  handleAutoAnswerSubmitting('What is the difference between SQL and NoSQL?');
  assert.equal(inputValue, '', 'input box must be cleared on auto-enter');
  assert.equal(messages.length, 1);
  assert.equal(messages[0].role, 'interviewer', 'message must have interviewer role');
  assert.equal(messages[0].text, 'What is the difference between SQL and NoSQL?');

  // Case 5: Auto-Answer is DISABLED -> user presses manual Enter
  handleInterviewerTranscript('Can you scale Postgres horizontally?', true);
  assert.equal(inputValue, 'Can you scale Postgres horizontally?');
  assert.equal(messages.length, 1, 'stays in input box when auto-answer is disabled');

  // User manually submits (presses Enter)
  const handleManualSubmit = () => {
    const role = inputOriginIsInterviewer ? 'interviewer' : 'user';
    messages.push({ role, text: inputValue });
    inputValue = '';
    inputOriginIsInterviewer = false;
    interviewerFinalText = '';
    interviewerPartialText = '';
  };

  handleManualSubmit();
  assert.equal(inputValue, '', 'input box cleared on manual submit');
  assert.equal(messages.length, 2);
  assert.equal(messages[1].role, 'interviewer', 'manually submitted interviewer question gets interviewer role');
  assert.equal(messages[1].text, 'Can you scale Postgres horizontally?');
});

test('multi-sentence sequential append: new sentence appends after older sentence across pauses', async () => {
  let inputValue = '';
  let userTypedPrefix = '';
  let interviewerFinalText = '';
  let interviewerPartialText = '';
  let interviewerSpeaking = false;
  let inputOriginIsInterviewer = false;

  const handleInterviewerTranscript = (text, isFinal) => {
    if (!interviewerSpeaking) {
      interviewerSpeaking = true;
      if (!inputOriginIsInterviewer) {
        userTypedPrefix = inputValue;
      }
      interviewerPartialText = '';
      // NOTE: interviewerFinalText is NOT wiped here so older sentences are preserved!
    }
    if (isFinal) {
      interviewerFinalText = interviewerFinalText ? `${interviewerFinalText} ${text}` : text;
      interviewerPartialText = '';
    } else {
      interviewerPartialText = text.trim();
    }
    const parts = [userTypedPrefix.trim(), interviewerFinalText.trim(), interviewerPartialText.trim()].filter(Boolean);
    inputValue = parts.join(' ');
    inputOriginIsInterviewer = Boolean(interviewerFinalText || interviewerPartialText);
  };

  const simulateSilencePause = () => {
    interviewerSpeaking = false;
  };

  // Sentence 1 spoken
  handleInterviewerTranscript('Tell me about your experience with React.', true);
  assert.equal(inputValue, 'Tell me about your experience with React.');

  // Silence pause between sentences
  simulateSilencePause();

  // Sentence 2 partial arrives
  handleInterviewerTranscript('Specifically state management', false);
  assert.equal(inputValue, 'Tell me about your experience with React. Specifically state management');

  // Sentence 2 final arrives
  handleInterviewerTranscript('Specifically state management with Redux.', true);
  assert.equal(inputValue, 'Tell me about your experience with React. Specifically state management with Redux.');
});

