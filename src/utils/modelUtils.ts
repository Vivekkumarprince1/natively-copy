export const STANDARD_CLOUD_MODELS: Record<string, {
    hasKeyCheck: (creds: any) => boolean;
    ids: string[];
    names: string[];
    descs: string[];
    pmKey: 'geminiPreferredModel' | 'openaiPreferredModel' | 'claudePreferredModel' | 'groqPreferredModel' | 'deepseekPreferredModel' | 'nvidia_nimPreferredModel' | 'openrouterPreferredModel' | 'cerebrasPreferredModel';
}> = {
    gemini: {
        hasKeyCheck: (creds) => !!creds?.hasGeminiKey,
        ids: [
            'gemini-2.0-flash',
            'gemini-2.0-flash-exp',
            'gemini-2.0-pro-exp-02-05',
            'gemini-2.0-flash-thinking-exp-01-21',
            'gemini-3.7-flash',
            'gemini-3.6-flash',
            'gemini-3.5-flash',
            'gemini-3.5-flash-lite',
            'gemini-3.1-flash-lite',
            'gemini-3.1-pro-preview',
            'gemini-3-flash-preview',
            'gemini-omni-1.1-flash',
            'gemini-2.5-pro',
            'gemini-2.5-flash',
            'gemini-2.5-flash-lite',
            'gemini-3.1-flash-image',
            'gemini-2.5-flash-image',
            'gemini-3.5-transcribe',
        ],
        names: [
            'Gemini 2.0 Flash (Ultra Fast)',
            'Gemini 2.0 Flash Live (Audio/Exp)',
            'Gemini 2.0 Pro (Exp)',
            'Gemini 2.0 Flash Thinking',
            'Gemini 3.7 Flash (Flagship)',
            'Gemini 3.6 Flash',
            'Gemini 3.5 Flash',
            'Gemini 3.5 Flash-Lite',
            'Gemini 3.1 Flash-Lite (Fast)',
            'Gemini 3.1 Pro (Deep Reasoning)',
            'Gemini 3 Flash Preview',
            'Gemini Omni Flash (Multimodal)',
            'Gemini 2.5 Pro (Advanced Code)',
            'Gemini 2.5 Flash (Reasoning)',
            'Gemini 2.5 Flash-Lite',
            'Nano Banana 2 (Vision & Image)',
            'Nano Banana (Image Gen)',
            'Gemini 3.5 Transcribe',
        ],
        descs: [
            'Sub-250ms Ultra-Low Latency & High Precision',
            'Gemini Multimodal Live Realtime Audio & Text',
            'Next-Gen High Accuracy Reasoning',
            'Chain-of-Thought Deep Problem Solving',
            'Fast Multimodal & Screen • Flagship',
            'High Speed Multimodal',
            'Balanced Multimodal & Reasoning',
            'Budget Friendly Lightweight',
            'Ultra Fast Lightweight',
            'State-of-the-Art Deep Reasoning & Coding',
            'Next-Gen Multimodal Preview',
            'Omni Native Audio & Screen',
            'Deep Reasoning & Complex Coding',
            'Best Price-Performance Low Latency',
            'Fastest Budget-Friendly 2.5 Model',
            'Native Image Generation & Editing',
            'Creative Workflow & Vision',
            'High-Accuracy Speech-to-Text',
        ],
        pmKey: 'geminiPreferredModel'
    },
    openai: {
        hasKeyCheck: (creds) => !!creds?.hasOpenaiKey,
        ids: [
            'gpt-5.6-sol',
            'gpt-5.6-terra',
            'gpt-5.6-luna',
            'gpt-5.3-codex-spark',
            'gpt-5.5',
            'gpt-5.4',
            'gpt-5.4-mini',
            'gpt-4o',
            'gpt-4o-mini',
            'o3-mini',
            'o1',
            'o1-mini',
            'chatgpt-4o-latest',
            'gpt-4-turbo',
        ],
        names: [
            'GPT-5.6 Sol (Flagship)',
            'GPT-5.6 Terra (Workhorse)',
            'GPT-5.6 Luna (Fast)',
            'Codex Spark 5.3 (Instant)',
            'GPT-5.5 (Previous Flagship)',
            'GPT-5.4',
            'GPT-5.4 Mini',
            'GPT-4o (Vision • Flagship)',
            'GPT-4o Mini (Fast • Vision)',
            'o3-mini (Reasoning • Coding)',
            'o1 (Deep Reasoning)',
            'o1-mini (Fast Reasoning)',
            'ChatGPT-4o Latest',
            'GPT-4 Turbo',
        ],
        descs: [
            'Flagship Complex Coding, Research & Security',
            'Everyday Workhorse • Strong Reasoning & Tools',
            'Fast & Affordable • Structured Tasks',
            'Near-Instant Real-Time Coding Iteration',
            'Previous Flagship Coding & Knowledge Work',
            'Professional Coding & Agentic Workflows',
            'Fast & Efficient Mini Coding Model',
            'Flagship Multimodal & Vision',
            'Ultra Fast & Intelligent',
            'STEM & Coding Reasoning',
            'Deep Problem Solving',
            'Fast Mathematical Reasoning',
            'Latest ChatGPT Web Model',
            'High Capability GPT-4',
        ],
        pmKey: 'openaiPreferredModel'
    },
    claude: {
        hasKeyCheck: (creds) => !!creds?.hasClaudeKey,
        ids: [
            'claude-3-7-sonnet-20250219',
            'claude-3-5-sonnet-20241022',
            'claude-3-5-haiku-20241022',
            'claude-3-opus-20240229',
            'claude-sonnet-4-6',
        ],
        names: [
            'Claude 3.7 Sonnet (Hybrid Reasoning)',
            'Claude 3.5 Sonnet (Vision • Coding)',
            'Claude 3.5 Haiku (Ultra Fast)',
            'Claude 3 Opus (Complex Analysis)',
            'Claude Sonnet 4.6',
        ],
        descs: [
            'State-of-the-Art Reasoning & Vision',
            'Industry Leading Coding & Vision',
            'Fast & Highly Responsive',
            'Deep In-Depth Analysis',
            'Anthropic Next Gen',
        ],
        pmKey: 'claudePreferredModel'
    },
    groq: {
        hasKeyCheck: (creds) => !!creds?.hasGroqKey,
        ids: [
            'llama-3.3-70b-versatile',
            'llama-3.1-8b-instant',
            'qwen/qwen3.6-27b',
            'openai/gpt-oss-120b',
            'openai/gpt-oss-20b',
            'deepseek-r1-distill-llama-70b',
        ],
        names: [
            'Llama 3.3 70B Versatile (Groq)',
            'Llama 3.1 8B Instant (Groq)',
            'Groq Qwen 3.6 (Vision)',
            'Groq GPT-OSS 120B',
            'Groq GPT-OSS 20B',
            'DeepSeek R1 Distill 70B (Groq)',
        ],
        descs: [
            'Ultra Fast 70B Inference',
            'Sub-second 8B Speed',
            'Ultra Fast • Multimodal',
            'Highest Quality • Text-only',
            'Fastest • Text-only',
            'Fast Distilled Reasoning',
        ],
        pmKey: 'groqPreferredModel'
    },
    deepseek: {
        hasKeyCheck: (creds) => !!creds?.hasDeepseekKey,
        ids: [
            'deepseek-chat',
            'deepseek-reasoner',
            'deepseek-v4-flash',
            'deepseek-v4-pro',
        ],
        names: [
            'DeepSeek-V3 Chat',
            'DeepSeek-R1 Reasoner',
            'DeepSeek V4 Flash',
            'DeepSeek V4 Pro',
        ],
        descs: [
            'Flagship V3 Conversational AI',
            'Full Chain-of-Thought R1',
            'Fast • Text-only',
            'Reasoning • Text-only',
        ],
        pmKey: 'deepseekPreferredModel'
    },
    openrouter: {
        hasKeyCheck: (creds) => !!creds?.hasOpenrouterKey,
        ids: [
            'nvidia/nemotron-3-ultra-550b-a55b:free',
            'poolside/laguna-s-2.1:free',
            'inclusionai/ling-3.0-flash-fin:free',
            'deepseek/deepseek-v4-flash-0731:free',
            'nvidia/nemotron-3.5-lightning:free',
            'dots-studio/dots-3-note-preview:free',
            'inclusionai/ling-3.0-flash-vl:free',
            'nex-agi/nex-n2.5-pro:free',
            'thinkingmachines/inkling:free',
            'nvidia/nemotron-3-super-120b-a12b:free',
            'inclusionai/ling-3.0-flash-sante:free',
            'thinkingmachines/inkling-small:free',
            'cohere/north-mini-code:free',
            'nex-agi/nex-n2.5-mini:free',
            'poolside/laguna-xs-2.1:free',
            'nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free',
            'liquid/lfm-2.5-2.6b:free',
            'qwen/qwen3.8-27b:free',
            'z-ai/glm-5.2:free',
            'nvidia/nemotron-3.5-content-safety:free',
            'google/gemma-4-26b-a4b-it:free',
            'google/gemma-4-31b-it:free',
            'openrouter/free',
            'openrouter/auto',
        ],
        names: [
            'NVIDIA: Nemotron 3 Ultra (free)',
            'Poolside: Laguna S 2.1 (free)',
            'inclusionAI: Ling 3.0 Flash Fin (free)',
            'DeepSeek: DeepSeek V4 Flash 0731 (free)',
            'NVIDIA: Nemotron 3.5 Lightning (free)',
            'Dots Studio: Dots3-Note Preview (free)',
            'inclusionAI: Ling 3.0 Flash VL (free)',
            'Nex AGI: Nex-N2.5-Pro (free)',
            'Thinking Machines: Inkling (free)',
            'NVIDIA: Nemotron 3 Super (free)',
            'inclusionAI: Ling 3.0 Flash Sante (free)',
            'Thinking Machines: Inkling Small (free)',
            'Cohere: North Mini Code (free)',
            'Nex AGI: Nex-N2.5-Mini (free)',
            'Poolside: Laguna XS 2.1 (free)',
            'NVIDIA: Nemotron 3 Nano Omni (free)',
            'LiquidAI: LFM2.5-2.6B (free)',
            'Qwen: Qwen3.8 27B (free)',
            'Z.ai: GLM 5.2 (free)',
            'NVIDIA: Nemotron 3.5 Content Safety (free)',
            'Google: Gemma 4 26B A4B (free)',
            'Google: Gemma 4 31B (free)',
            'Free Models Router',
            'OpenRouter Auto',
        ],
        descs: [
            '1M Context • 2.3s Latency • 29 t/s • 100% Free',
            '262k Context • 1.8s Latency • 37 t/s • 100% Free',
            'Finance Specialist • 262k Context • 161 t/s • 100% Free',
            'DeepSeek V4 Flash • 1M Context • 1.1s Latency • 100% Free',
            'Ultra Fast 1M Context • 473ms Latency • 44 t/s • 100% Free',
            'Dots Studio • 512k Context • 66 t/s • 100% Free',
            'Vision-Language • 262k Context • 73 t/s • 100% Free',
            'Reasoning Flagship • 262k Context • 46 t/s • 100% Free',
            'Thinking Machines • 1M Context • 44 t/s • 100% Free',
            'Reasoning 120B • 262k Context • 70 t/s • 100% Free',
            'Healthcare Specialist • 262k Context • 136 t/s • 100% Free',
            'Thinking Machines Fast • 1M Context • 104 t/s • 100% Free',
            'Cohere Code Specialist • 256k Context • 103 t/s • 100% Free',
            'Nex AGI Ultra-fast • 262k Context • 138 t/s • 100% Free',
            'Fast Coding XS • 262k Context • 82 t/s • 100% Free',
            'Omni Multimodal • 256k Context • 39 t/s • 100% Free',
            'LiquidAI Fast • 65k Context • 281 t/s • 100% Free',
            'Alibaba Qwen 27B • 262k Context • 27 t/s • 100% Free',
            'Z.ai GLM Flagship • 32k Context • 34 t/s • 100% Free',
            'Content Safety & Moderation • 128k Context • 100% Free',
            'Google Gemma 4 MoE • 262k Context • 29 t/s • 100% Free',
            'Google Gemma 4 31B • 262k Context • 17 t/s • 100% Free',
            'Auto Select Free Available • 200k Context • 100% Free',
            'Auto Best Available Router • 2M Context • 100% Free',
        ],
        pmKey: 'openrouterPreferredModel'
    },
    cerebras: {
        hasKeyCheck: (creds) => !!creds?.hasCerebrasKey,
        ids: ['gpt-oss-120b', 'gemma-4-31b', 'llama3.3-70b', 'llama3.1-8b'],
        names: ['GPT-OSS 120B (Cerebras 3000 t/s)', 'Gemma 4 31B (Cerebras)', 'Llama 3.3 70B (Cerebras)', 'Llama 3.1 8B (Cerebras)'],
        descs: ['World Record Speed • 120B Reasoning', 'Google Gemma 4 • Cerebras', 'Ultra Fast Reasoning • 70B', 'Sub-second 8B Speed'],
        pmKey: 'cerebrasPreferredModel'
    },
    nvidia_nim: {
        hasKeyCheck: (creds) => !!creds?.hasNvidiaNimKey,
        ids: [
            'nvidia_nim/nvidia/nemotron-3-super-120b-a12b',
            'nvidia_nim/nvidia/nemotron-3-ultra-550b-a55b',
            'nvidia_nim/openai/gpt-oss-120b',
            'nvidia_nim/openai/gpt-oss-20b',
            'nvidia_nim/nvidia/nemotron-3-nano-30b-a3b',
            'nvidia_nim/minimaxai/minimax-m3',
            'nvidia_nim/nvidia/nemotron-3-nano-omni-30b-a3b-reasoning',
            'nvidia_nim/google/gemma-4-31b-it',
            'nvidia_nim/meta/llama-3.2-90b-vision-instruct',
            'nvidia_nim/google/diffusiongemma-26b-a4b-it',
            'nvidia_nim/meta/llama-3.2-11b-vision-instruct',
            'nvidia_nim/nvidia/nemotron-3.5-content-safety',
            'nvidia_nim/mistralai/mistral-nemotron',
            'nvidia_nim/nvidia/ising-calibration-1-35b-a3b',
            'nvidia_nim/meta/llama-guard-4-12b',
            'nvidia_nim/nvidia/llama-3.1-nemotron-safety-guard-8b-v3',
            'nvidia_nim/nvidia/riva-translate-4b-instruct-v1.1',
            'nvidia_nim/nvidia/ai-synthetic-video-detector',
            'nvidia_nim/nvidia/magpie-tts-zeroshot',
            'nvidia_nim/google/paligemma',
            'nvidia_nim/nvidia/studio-voice',
            'nvidia_nim/nvidia/cosmos-reason2-8b',
            'nvidia_nim/nvidia/cosmos3-nano',
            'nvidia_nim/nvidia/active-speaker-detection',
            'nvidia_nim/nvidia/background-noise-removal',
            'nvidia_nim/nvidia/nemotron-voicechat',
            'nvidia_nim/nvidia/cosmos-transfer1-7b',
            'nvidia_nim/nvidia/streampetr',
            'nvidia_nim/nvidia/bevformer',
            'nvidia_nim/nvidia/sparsedrive',
            'nvidia_nim/nvidia/cosmos-transfer2.5-2b',
            'nvidia_nim/deepseek-ai/deepseek-v4-flash-0731',
            'nvidia_nim/deepseek-ai/deepseek-v4-pro-0813',
            'nvidia_nim/nvidia/ising-calibration-1.5-31b',
            'nvidia_nim/moonshotai/kimi-k3',
            'nvidia_nim/poolside/laguna-xs-2.1',
            'nvidia_nim/meta/muse-glimmer-30b',
            'nvidia_nim/nvidia/nemotron-3-embed-1b',
            'nvidia_nim/nvidia/nemotron-3.5-lightning-30b-a3b',
            'nvidia_nim/nvidia/riva-translate-4b-instruct-v2',
        ],
        names: [
            'Nemotron 3 Super 120B (Free)',
            'Nemotron 3 Ultra 550B (Free)',
            'GPT-OSS 120B (Free)',
            'GPT-OSS 20B (Free)',
            'Nemotron 3 Nano 30B (Free)',
            'MiniMax M3 (Free)',
            'Nemotron 3 Nano Omni (Free)',
            'Gemma 4 31B (Free)',
            'Llama 3.2 90B Vision (Free)',
            'DiffusionGemma 26B (Free)',
            'Llama 3.2 11B Vision (Free)',
            'Nemotron 3.5 Content Safety (Free)',
            'Mistral Nemotron (Free)',
            'Ising Calibration 35B (Free)',
            'Llama Guard 4 12B (Free)',
            'Llama 3.1 Nemotron Safety 8B (Free)',
            'Riva Translate 4B v1.1 (Free)',
            'Synthetic Video Detector (Free)',
            'Magpie TTS ZeroShot (Free)',
            'PaliGemma (Free)',
            'Studio Voice (Free)',
            'Cosmos Reason 2 8B (Free)',
            'Cosmos 3 Nano (Free)',
            'Active Speaker Detection (Free)',
            'Background Noise Removal (Free)',
            'Nemotron VoiceChat (Free)',
            'Cosmos Transfer 1 7B (Free)',
            'StreamPETR (Free)',
            'BEVFormer (Free)',
            'SparseDrive (Free)',
            'Cosmos Transfer 2.5 2B (Free)',
            'DeepSeek V4 Flash (Free)',
            'DeepSeek V4 Pro (Free)',
            'Ising Calibration 1.5 31B (Free)',
            'Kimi K3 (Free)',
            'Laguna XS 2.1 (Free)',
            'Muse Glimmer 30B (Free)',
            'Nemotron 3 Embed 1B (Free)',
            'Nemotron 3.5 Lightning (Free)',
            'Riva Translate 4B v2 (Free)',
        ],
        descs: [
            'Hybrid MoE 1M Context • Free',
            '550B Flagship 1M Context • Free',
            'OpenAI MoE Reasoning • Free',
            'Fast OpenAI MoE 20B • Free',
            'Efficient Nano 30B • Free',
            'Multimodal Vision 1M • Free',
            'Omni Multimodal & Video • Free',
            'Dense 31B Frontier • Free',
            'Cutting-edge Vision 90B • Free',
            'Parallel Token Gen • Free',
            'Edge Vision 11B • Free',
            'Multimodal Content Safety • Free',
            'Mistral Coding & Agentic • Free',
            'Quantum Calibration • Free',
            'Input/Output Safety 12B • Free',
            'Multilingual Safety Guard • Free',
            '37 Languages Translation • Free',
            'AI Video Detection • Free',
            'Expressive Text-to-Speech • Free',
            'Vision Language Model • Free',
            'Speech Audio Enhancement • Free',
            'Physical World Vision Reasoning • Free',
            'Physical AI Video Gen • Free',
            'Detect Speaker Across Video • Free',
            'Speech Audio Denoising • Free',
            'VoiceChat English • Free',
            'Physical AI World States • Free',
            'Autonomous Vehicles 3D • Free',
            'Bird-Eye-View Transformer • Free',
            'End-to-End Autonomous Driving • Free',
            'Physics Aware Video World • Free',
            'DeepSeek V4 Flash 1M • Free',
            'DeepSeek V4 Pro Coding • Free',
            'Multimodal Quantum 31B • Free',
            'Moonshot 2.8T MoE • Free',
            'Poolside Agentic Coding • Free',
            'Meta Reasoning Vision • Free',
            '1B Semantic Search & RAG • Free',
            'Fastest 30B MoE • Free',
            '37 Languages v2 Translation • Free',
        ],
        pmKey: 'nvidia_nimPreferredModel'
    },
};

export const CODEX_CLI_MODEL = {
    id: 'codex-cli',
    name: 'Codex CLI',
    desc: 'Local CLI transport',
};

export const CODEX_CLI_MODEL_PRESETS = [
    { id: 'gpt-5.6-sol', name: 'ChatGPT 5.6 Sol (Flagship)' },
    { id: 'gpt-5.6-terra', name: 'ChatGPT 5.6 Terra (Workhorse)' },
    { id: 'gpt-5.6-luna', name: 'ChatGPT 5.6 Luna (Fast)' },
    { id: 'gpt-5.3-codex-spark', name: 'Codex Spark 5.3 (Instant)' },
    { id: 'gpt-5.5', name: 'ChatGPT 5.5' },
    { id: 'gpt-5.4', name: 'ChatGPT 5.4' },
    { id: 'gpt-5.4-mini', name: 'ChatGPT 5.4 Mini' },
    { id: 'gpt-5.6', name: 'ChatGPT 5.6' },
];

export const codexCliSelectorId = (modelId: string): string => `codex-cli:${modelId}`;

export const getCodexCliModelDisplayName = (id: string): string | null => {
    if (id === CODEX_CLI_MODEL.id) return CODEX_CLI_MODEL.name;
    if (!id.startsWith('codex-cli:')) return null;

    const modelId = id.slice('codex-cli:'.length);
    const preset = CODEX_CLI_MODEL_PRESETS.find(model => model.id === modelId);
    return preset?.name || prettifyModelId(modelId);
};

export const prettifyModelId = (id: string): string => {
    if (!id) return '';
    return id.replace(/[-_]/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
};

/**
 * Providers whose model allow-list is OPT-IN: an empty list means NOTHING is
 * selected, not "everything".
 *
 * Every other provider ships a curated handful of preset models, so "empty =
 * all" is the right default there and stays. A LiteLLM gateway fronts the
 * upstream's entire catalogue — 300+ models is normal — and defaulting that to
 * "all" floods the meeting-overlay picker with a list nobody chose.
 *
 * MIRRORED in ipcHandlers.ts modelAvailable(). The two must agree: this one
 * decides what the user can pick, that one decides what routing will accept.
 * A drift guard test pins them together.
 */
export const isOptInModelProvider = (provider: string): boolean => provider === 'litellm';

/**
 * Does `modelId` survive `provider`'s allow-list?
 *
 * The single definition of the allow-list contract, so the settings panel, the
 * meeting-overlay picker and routing cannot disagree about what "empty" means.
 */
export const isModelAllowed = (provider: string, modelId: string, allowList?: string[]): boolean => {
    if (Array.isArray(allowList)) {
        return allowList.includes(modelId);
    }
    if (isOptInModelProvider(provider)) return false;
    return true;
};

/**
 * The display label for a LiteLLM-proxied model.
 *
 * TWO prefixes stack on these ids, and neither is identity:
 *   1. `litellm/` — Natively's own routing prefix. providerFamily() and
 *      modelAvailable() (ipcHandlers.ts) key off it, so it can never be
 *      dropped from the ID; it just has no business being on screen.
 *   2. `<upstream>/` — the PROXY's own model id. Most LiteLLM configs name
 *      models `openai/gpt-4o`, `anthropic/claude-3-5-sonnet`, `bedrock/...`,
 *      so a raw id reads `litellm/openai/gpt-4o`.
 *
 * The label is therefore the LAST segment. Accepts prefixed and bare ids
 * alike, because the two callers hold different forms: the picker and the
 * allow-list hold `litellm/<id>`, while the discovery cache
 * (getAvailableLiteLLMModels) holds the proxy's `<id>` verbatim.
 *
 * Deliberately NOT prettifyModelId(): that is built for our own hyphenated
 * ids and mangles proxy ids — `bedrock/anthropic.claude-v2` came out as
 * "Bedrock/Anthropic.Claude V2". A proxy model id is a literal the user typed
 * into their own config, so it renders verbatim.
 *
 * KNOWN, ACCEPTED: two upstreams can expose the same model name, so
 * `openai/gpt-4o` and `azure/gpt-4o` both label as "gpt-4o" and are
 * indistinguishable in a list. Showing the bare name was chosen with that
 * trade-off understood; disambiguating is a change to this one function.
 */
export const litellmModelLabel = (id: string): string => {
    if (!id) return '';
    const segments = id.replace(/^litellm\//, '').split('/').filter(Boolean);
    // Degenerate ids ("litellm/", "///") keep the input rather than becoming
    // an empty label — a blank row is worse than an ugly one.
    return segments.length ? segments[segments.length - 1] : id;
};

export const FAST_MODE_DEFAULT_MODELS: Record<string, string> = {
    groq: 'llama-3.3-70b-versatile',
    cerebras: 'gpt-oss-120b',
    gemini: 'gemini-3.1-flash-lite',
    openai: 'gpt-4o-mini',
    claude: 'claude-3-5-haiku-20241022',
    deepseek: 'deepseek-chat',
    openrouter: 'openrouter/free',
    nvidia_nim: 'nvidia_nim/nvidia/nemotron-3.5-lightning-30b-a3b',
    'codex-cli': 'gpt-5.3-codex-spark',
    natively: 'natively',
};

export const FAST_MODE_PROVIDERS = [
    { id: 'groq', name: 'Groq (Default & Recommended)' },
    { id: 'cerebras', name: 'Cerebras (Ultra Fast)' },
    { id: 'gemini', name: 'Google Gemini' },
    { id: 'openai', name: 'OpenAI / ChatGPT' },
    { id: 'claude', name: 'Anthropic Claude' },
    { id: 'deepseek', name: 'DeepSeek' },
    { id: 'openrouter', name: 'OpenRouter' },
    { id: 'nvidia_nim', name: 'NVIDIA NIM' },
    { id: 'codex-cli', name: 'Codex CLI' },
    { id: 'natively', name: 'Natively API' },
];
