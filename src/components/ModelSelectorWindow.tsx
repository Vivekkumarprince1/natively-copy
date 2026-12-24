import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Check, Loader2, Search, Eye, Brain, X } from 'lucide-react';
import { CODEX_CLI_MODEL, CODEX_CLI_MODEL_PRESETS, codexCliSelectorId, getCodexCliModelDisplayName, isModelAllowed, litellmModelLabel, STANDARD_CLOUD_MODELS, prettifyModelId } from '../utils/modelUtils';
import { useResolvedTheme } from '../hooks/useResolvedTheme';
import { getMeetingInterfaceTheme, type MeetingInterfaceTheme } from '../lib/meetingInterfaceTheme';
import {
    clampOverlayOpacity,
    getDefaultOverlayOpacity,
    getGlassOverlayAppearance,
    getOverlayAppearance,
    OVERLAY_OPACITY_DEFAULT,
} from '../lib/overlayAppearance';

// Define Model Types
interface ModelOption {
    id: string;
    name: string;
    type: 'cloud' | 'local' | 'custom' | 'ollama' | 'codex-cli';
    provider?: string;
}

const isVisionModel = (id: string): boolean => {
    const lower = id.toLowerCase();
    return lower.includes('vision') ||
        lower.includes('pixtral') ||
        lower.includes('gemini') ||
        lower.includes('gpt-4o') ||
        lower.includes('claude-3') ||
        lower.includes('claude-sonnet') ||
        lower.includes('qwen3.6') ||
        lower.includes('-vl');
};

const isReasoningModel = (id: string): boolean => {
    const lower = id.toLowerCase();
    return lower.includes('r1') ||
        lower.includes('qwq') ||
        lower.includes('thinking') ||
        lower.includes('reasoner') ||
        lower.includes('o1') ||
        lower.includes('o3') ||
        lower.includes('nemotron');
};

const formatProviderTitle = (provider?: string, type?: string): string => {
    if (provider === 'openai') return 'ChatGPT / OpenAI';
    if (provider === 'nvidia_nim') return 'NVIDIA NIM';
    if (provider === 'openrouter') return 'OpenRouter';
    if (provider === 'gemini') return 'Google Gemini';
    if (provider === 'groq') return 'Groq';
    if (provider === 'claude') return 'Claude (Anthropic)';
    if (provider === 'deepseek') return 'DeepSeek';
    if (provider === 'cerebras') return 'Cerebras';
    if (provider === 'litellm') return 'LiteLLM Proxy';
    if (provider === 'natively') return 'Natively Cloud';
    if (type === 'ollama') return 'Local (Ollama)';
    if (type === 'codex-cli') return 'Codex CLI (ChatGPT)';
    if (type === 'custom') return 'Custom Providers';
    return 'Other Models';
};

const ModelSelectorWindow = () => {
    const isLight = useResolvedTheme() === 'light';
    const [currentModel, setCurrentModel] = useState<string>(() => localStorage.getItem('cached-current-model') || '');
    const [searchQuery, setSearchQuery] = useState('');
    const [activeTab, setActiveTab] = useState<string>('all');
    const searchInputRef = useRef<HTMLInputElement>(null);

    const [interfaceTheme, setInterfaceTheme] = useState<MeetingInterfaceTheme>(() => getMeetingInterfaceTheme());
    const [overlayOpacity, setOverlayOpacity] = useState<number>(() => {
        const stored = localStorage.getItem('natively_overlay_opacity');
        const parsed = stored ? parseFloat(stored) : NaN;
        const isUserSet = Number.isFinite(parsed) && parsed !== OVERLAY_OPACITY_DEFAULT;
        return isUserSet ? clampOverlayOpacity(parsed) : getDefaultOverlayOpacity();
    });

    useEffect(() => {
        const handleStorage = () => setInterfaceTheme(getMeetingInterfaceTheme());
        window.addEventListener('storage', handleStorage);
        const unsubscribe = window.electronAPI?.onMeetingInterfaceThemeChanged?.((theme: string) => {
            const valid: MeetingInterfaceTheme[] = ['default', 'liquid-glass', 'modern'];
            if (valid.includes(theme as MeetingInterfaceTheme)) {
                setInterfaceTheme(theme as MeetingInterfaceTheme);
            }
        });
        return () => {
            window.removeEventListener('storage', handleStorage);
            unsubscribe?.();
        };
    }, []);

    useEffect(() => {
        const unsubscribe = window.electronAPI?.onOverlayOpacityChanged?.((opacity: number) => {
            setOverlayOpacity(opacity);
        });
        return () => unsubscribe?.();
    }, []);

    const isGlassTheme = interfaceTheme === 'liquid-glass';
    const appearance = useMemo(
        () =>
            isGlassTheme
                ? getGlassOverlayAppearance()
                : getOverlayAppearance(overlayOpacity, isLight ? 'light' : 'dark'),
        [isGlassTheme, overlayOpacity, isLight],
    );

    const [availableModels, setAvailableModels] = useState<ModelOption[]>(() => {
        try {
            const cached = localStorage.getItem('cached-models');
            return cached ? JSON.parse(cached) : [];
        } catch { return []; }
    });
    const [isLoading, setIsLoading] = useState<boolean>(() => availableModels.length === 0);

    useEffect(() => {
        let cancelled = false;
        let runToken = 0;

        const loadModels = async () => {
            const myToken = ++runToken;
            try {
                if (availableModels.length === 0) {
                    setIsLoading(true);
                }

                // 1. Get Stored Credentials
                const creds = await window.electronAPI?.getStoredCredentials?.();

                // 2. Custom Providers
                const customProviders = await window.electronAPI?.getCustomProviders?.() || [];

                // 3. Codex CLI
                const codexCliConfig = await window.electronAPI?.getCodexCliConfig?.();

                // 4. Ollama
                let ollamaModels: string[] = [];
                try {
                    let oModels = await window.electronAPI?.getAvailableOllamaModels?.();
                    if (!oModels || oModels.length === 0) {
                        try {
                            const reachable = await window.electronAPI?.isOllamaReachable?.();
                            if (reachable === false && window.electronAPI?.forceRestartOllama) {
                                await window.electronAPI.forceRestartOllama();
                                await new Promise(resolve => setTimeout(resolve, 1500));
                                oModels = await window.electronAPI?.getAvailableOllamaModels?.();
                            }
                        } catch (e) {
                            console.warn("Retrying Ollama failed", e);
                        }
                    }
                    if (oModels) ollamaModels = oModels;
                } catch (e) {
                    // Ignore ollama errors here
                }

                // Build the list
                const models: ModelOption[] = [];

                if (creds?.hasNativelyKey) {
                    models.push({ id: 'natively', name: 'Natively API', type: 'cloud', provider: 'natively' });
                }

                // Cloud Models
                for (const [prov, cfg] of Object.entries(STANDARD_CLOUD_MODELS)) {
                    if (!cfg.hasKeyCheck(creds)) continue;
                    cfg.ids.forEach((id, i) => {
                        models.push({ id, name: cfg.names[i], type: 'cloud', provider: prov });
                    });
                    const pm = (creds as any)?.[cfg.pmKey];
                    if (pm && !cfg.ids.includes(pm)) {
                        models.push({ id: pm, name: prettifyModelId(pm), type: 'cloud', provider: prov });
                    }
                }

                // Custom Providers
                customProviders.forEach((p: any) => {
                    models.push({ id: p.id, name: p.name, type: 'custom' });
                });

                // Codex CLI
                if (codexCliConfig?.enabled) {
                    models.push({ id: CODEX_CLI_MODEL.id, name: `${CODEX_CLI_MODEL.name} (${prettifyModelId(codexCliConfig.model)})`, type: 'codex-cli', provider: 'codex-cli' });
                    CODEX_CLI_MODEL_PRESETS.forEach(model => {
                        const id = codexCliSelectorId(model.id);
                        models.push({ id, name: getCodexCliModelDisplayName(id) || model.name, type: 'codex-cli', provider: 'codex-cli' });
                    });
                }

                // Ollama
                ollamaModels.forEach((m: string) => {
                    models.push({ id: `ollama-${m}`, name: `${m} (Local)`, type: 'ollama' });
                });

                // LiteLLM proxy
                try {
                    const litellmModels = await window.electronAPI?.getAvailableLiteLLMModels?.() || [];
                    litellmModels.forEach((m: string) => {
                        models.push({ id: `litellm/${m}`, name: `${litellmModelLabel(m)} (LiteLLM)`, type: 'cloud', provider: 'litellm' });
                    });
                } catch {
                    // LiteLLM proxy may not be running — ignore.
                }

                if (cancelled || myToken !== runToken) return;

                const disabled = new Set(creds?.disabledProviders || []);
                const allowLists: Record<string, string[]> = creds?.cloudEnabledModels || {};
                const visibleModels = models.filter(m => {
                    const family = m.provider
                        ?? (m.type === 'ollama' ? 'ollama' : m.type === 'custom' ? 'custom' : null);
                    if (!family) return true;
                    if (disabled.has(family)) return false;
                    return isModelAllowed(family, m.id, allowLists[family]);
                });

                localStorage.setItem('cached-models', JSON.stringify(visibleModels));
                setAvailableModels(visibleModels);

                // 4. Get Current Active Model
                const config = await window.electronAPI?.getCurrentLlmConfig?.();
                if (config && config.modelId) {
                    setCurrentModel(config.modelId);
                    localStorage.setItem('cached-current-model', config.modelId);
                }

            } catch (err) {
                console.error("Failed to load models:", err);
            } finally {
                if (!cancelled && myToken === runToken) setIsLoading(false);
            }
        };

        loadModels();

        const unsubscribe = window.electronAPI?.onModelChanged?.((modelId: string) => {
            setCurrentModel(modelId);
        });
        const unsubCredentials = window.electronAPI?.onCredentialsChanged?.(() => {
            loadModels();
        });
        return () => {
            cancelled = true;
            unsubscribe?.();
            unsubCredentials?.();
        };
    }, []);

    const handleSelectFn = (modelId: string) => {
        setCurrentModel(modelId);
        localStorage.setItem('cached-current-model', modelId);
        
        window.electronAPI?.setModel(modelId)
            .catch((err: any) => console.error("Failed to set model:", err));
    };

    const isDarkBg = interfaceTheme === 'liquid-glass' || interfaceTheme === 'modern' || !isLight;
    const panelClass = isDarkBg
        ? 'bg-[#18181B]/95 border-white/10 shadow-black/60'
        : 'bg-[#FFFFFF]/95 border-black/10 shadow-black/15';

    // Provider Tabs dynamically generated from connected models
    const filterTabs = useMemo(() => {
        const tabs: { id: string; label: string }[] = [
            { id: 'all', label: 'All' },
            { id: 'vision', label: '👁️ Screen' },
            { id: 'free', label: 'Free' },
        ];

        const providerSet = new Set<string>();
        availableModels.forEach(m => {
            if (m.provider) providerSet.add(m.provider);
            else if (m.type) providerSet.add(m.type);
        });

        if (providerSet.has('openai')) tabs.push({ id: 'openai', label: 'ChatGPT / OpenAI' });
        if (providerSet.has('nvidia_nim')) tabs.push({ id: 'nvidia_nim', label: 'NVIDIA NIM' });
        if (providerSet.has('openrouter')) tabs.push({ id: 'openrouter', label: 'OpenRouter' });
        if (providerSet.has('gemini')) tabs.push({ id: 'gemini', label: 'Gemini' });
        if (providerSet.has('groq')) tabs.push({ id: 'groq', label: 'Groq' });
        if (providerSet.has('cerebras')) tabs.push({ id: 'cerebras', label: 'Cerebras' });
        if (providerSet.has('claude')) tabs.push({ id: 'claude', label: 'Claude' });
        if (providerSet.has('deepseek')) tabs.push({ id: 'deepseek', label: 'DeepSeek' });
        if (providerSet.has('codex-cli')) tabs.push({ id: 'codex-cli', label: 'Codex CLI' });
        if (providerSet.has('ollama')) tabs.push({ id: 'ollama', label: 'Ollama' });
        if (providerSet.has('custom')) tabs.push({ id: 'custom', label: 'Custom' });

        return tabs;
    }, [availableModels]);

    // Filter models based on search and active provider tab
    const filteredModels = useMemo(() => {
        let list = availableModels;

        if (activeTab === 'vision') {
            list = list.filter(m => isVisionModel(m.id));
        } else if (activeTab === 'free') {
            list = list.filter(m => m.id.includes(':free') || m.id === 'openrouter/free' || m.id === 'openrouter/auto' || m.provider === 'openrouter');
        } else if (activeTab !== 'all') {
            list = list.filter(m => m.provider === activeTab || m.type === activeTab);
        }

        if (searchQuery.trim()) {
            const q = searchQuery.toLowerCase();
            list = list.filter(m => 
                m.name.toLowerCase().includes(q) || 
                m.id.toLowerCase().includes(q) ||
                (m.provider && m.provider.toLowerCase().includes(q))
            );
        }

        return list;
    }, [availableModels, activeTab, searchQuery]);

    // Group models by provider
    const groupedModels = useMemo(() => {
        const groups: Record<string, ModelOption[]> = {};
        filteredModels.forEach(m => {
            const key = formatProviderTitle(m.provider, m.type);
            if (!groups[key]) groups[key] = [];
            groups[key].push(m);
        });
        return groups;
    }, [filteredModels]);

    return (
        <div className="w-fit h-fit bg-transparent flex flex-col select-none">
            <div
                className={`w-[290px] h-[360px] backdrop-blur-xl border rounded-[18px] overflow-hidden shadow-2xl p-2.5 flex flex-col animate-scale-in origin-top-left overlay-shell-surface ${panelClass}`}
                style={{ ...appearance.shellStyle }}
            >
                {/* Search / Filter bar */}
                <div className="relative mb-1.5 shrink-0">
                    <Search className={`w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none ${isDarkBg ? 'text-slate-400' : 'text-slate-500'}`} />
                    <input
                        ref={searchInputRef}
                        type="text"
                        placeholder="Search models..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className={`
                            w-full pl-8 pr-7 py-1.5 text-xs rounded-lg border outline-none transition-all
                            ${isDarkBg
                                ? 'bg-white/5 border-white/10 text-white placeholder-slate-500 focus:bg-white/10 focus:border-indigo-500/50'
                                : 'bg-black/[0.03] border-black/10 text-slate-900 placeholder-slate-400 focus:bg-white focus:border-indigo-500/50'
                            }
                        `}
                    />
                    {searchQuery && (
                        <button
                            onClick={() => setSearchQuery('')}
                            className={`absolute right-2 top-1/2 -translate-y-1/2 p-0.5 rounded-full hover:bg-white/10 ${isDarkBg ? 'text-slate-400' : 'text-slate-500'}`}
                        >
                            <X className="w-3 h-3" />
                        </button>
                    )}
                </div>

                {/* Fast AI Provider Filter Tabs */}
                <div className="flex items-center gap-1 overflow-x-auto scrollbar-hide mb-2 pb-0.5 shrink-0">
                    {filterTabs.map(tab => {
                        const isActive = activeTab === tab.id;
                        return (
                            <button
                                key={tab.id}
                                onClick={() => setActiveTab(tab.id)}
                                className={`
                                    px-2 py-0.5 text-[10.5px] rounded-md whitespace-nowrap transition-all
                                    ${isActive
                                        ? 'bg-indigo-600 text-white shadow-sm font-semibold'
                                        : isDarkBg
                                            ? 'bg-white/5 text-slate-400 hover:bg-white/10 hover:text-slate-200'
                                            : 'bg-black/[0.04] text-slate-600 hover:bg-black/[0.08] hover:text-slate-900'
                                    }
                                `}
                            >
                                {tab.label}
                            </button>
                        );
                    })}
                </div>

                {/* Model List */}
                <div className="relative z-[1] flex-1 min-h-0 flex flex-col">
                    {isLoading ? (
                        <div className={`flex flex-col items-center justify-center h-full gap-2 overlay-text-muted ${isDarkBg ? 'text-slate-400' : 'text-slate-500'}`}>
                            <Loader2 className="w-5 h-5 animate-spin text-indigo-400" />
                            <span className="text-xs font-medium">Loading connected models...</span>
                        </div>
                    ) : (
                        <div className="flex-1 overflow-y-auto scrollbar-thin scrollbar-thumb-white/10 pr-0.5 flex flex-col gap-3">
                            {Object.keys(groupedModels).length === 0 ? (
                                <div className={`px-4 py-8 text-center text-xs overlay-text-muted ${isDarkBg ? 'text-slate-400' : 'text-slate-500'}`}>
                                    {searchQuery ? 'No models match your search.' : 'No models connected. Check Settings.'}
                                </div>
                            ) : (
                                Object.entries(groupedModels).map(([groupTitle, models]) => (
                                    <div key={groupTitle} className="flex flex-col gap-1">
                                        <div className={`text-[10px] font-semibold tracking-wider uppercase px-2 py-0.5 ${isDarkBg ? 'text-slate-400' : 'text-slate-500'}`}>
                                            {groupTitle}
                                        </div>
                                        <div className="flex flex-col gap-0.5">
                                            {models.map((model) => {
                                                const isSelected = currentModel === model.id;
                                                const isVision = isVisionModel(model.id);
                                                const isReasoning = isReasoningModel(model.id);

                                                return (
                                                    <button
                                                        key={model.id}
                                                        onClick={() => handleSelectFn(model.id)}
                                                        className={`
                                                            w-full text-left px-2.5 py-1.5 flex items-center justify-between group transition-all duration-150 rounded-lg model-selector-row
                                                            ${isSelected
                                                                ? `model-selector-row-selected overlay-text-primary ${isDarkBg ? 'bg-indigo-600/25 border border-indigo-500/40 text-white' : 'bg-indigo-50 border border-indigo-200 text-indigo-950'}`
                                                                : `overlay-text-interactive ${isDarkBg ? 'text-slate-300 hover:bg-white/5 hover:text-white' : 'text-slate-700 hover:bg-black/[0.04] hover:text-slate-950'}`
                                                            }
                                                        `}
                                                    >
                                                        <div className="flex flex-col min-w-0 flex-1 pr-2">
                                                            <div className="flex items-center gap-1.5">
                                                                <span className="text-[12px] font-medium truncate">{model.name}</span>
                                                            </div>
                                                            <div className="flex items-center gap-1 mt-0.5">
                                                                {isVision && (
                                                                    <span className="inline-flex items-center gap-0.5 px-1.5 py-0.2 text-[9px] font-semibold rounded bg-sky-500/15 text-sky-400 border border-sky-500/20">
                                                                        <Eye className="w-2.5 h-2.5" /> Screen
                                                                    </span>
                                                                )}
                                                                {isReasoning && (
                                                                    <span className="inline-flex items-center gap-0.5 px-1.5 py-0.2 text-[9px] font-semibold rounded bg-purple-500/15 text-purple-400 border border-purple-500/20">
                                                                        <Brain className="w-2.5 h-2.5" /> Reasoning
                                                                    </span>
                                                                )}
                                                                {model.id.includes(':free') && (
                                                                    <span className="inline-flex items-center px-1.5 py-0.2 text-[9px] font-semibold rounded bg-emerald-500/15 text-emerald-400 border border-emerald-500/20">
                                                                        Free
                                                                    </span>
                                                                )}
                                                            </div>
                                                        </div>
                                                        {isSelected && (
                                                            <div className="shrink-0 flex items-center justify-center w-4 h-4 rounded-full bg-indigo-500 text-white">
                                                                <Check className="w-3 h-3 stroke-[2.5]" />
                                                            </div>
                                                        )}
                                                    </button>
                                                );
                                            })}
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default ModelSelectorWindow;

