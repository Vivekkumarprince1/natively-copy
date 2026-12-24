import React, { useState, useEffect, useRef } from 'react';
import {
    X, Plus, Trash2, Check, Sparkles, FileText, Upload,
    Layers, BookOpen, MessageSquare, Briefcase, Users,
    Terminal, PhoneCall, GraduationCap, CheckCircle2,
    Settings2, ChevronRight, Edit3, Info, AlertCircle, Keyboard
} from 'lucide-react';
import { useResolvedTheme } from '../hooks/useResolvedTheme';

export interface ModesSettingsProps {
    onClose: () => void;
    isPremium?: boolean;
    isLoaded?: boolean;
    isTrialActive?: boolean;
    onOpenNativelyAPI?: () => void;
}

interface ModeItem {
    id: string;
    name: string;
    templateType: string;
    customContext: string;
    isActive: boolean;
    isBuiltin?: boolean;
    createdAt?: string;
    referenceFileCount?: number;
}

interface ReferenceFile {
    id: string;
    fileName: string;
    content?: string;
    charCount?: number;
    createdAt?: string;
}

interface NoteSection {
    id: string;
    title: string;
    description: string;
}

const TEMPLATE_META: Record<string, { label: string; icon: React.ReactNode; desc: string; badgeColor: string }> = {
    'general': {
        label: 'General',
        icon: <Layers className="w-4 h-4 text-blue-400" />,
        desc: 'Balanced conversational assistant for everyday productivity and ad-hoc meetings.',
        badgeColor: 'bg-blue-500/10 text-blue-400 border-blue-500/20'
    },
    'technical-interview': {
        label: 'Technical Interview',
        icon: <Terminal className="w-4 h-4 text-emerald-400" />,
        desc: 'DSA reasoning, optimal time/space complexity, system design architecture, edge cases, and hints.',
        badgeColor: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
    },
    'looking-for-work': {
        label: 'Interview (STAR)',
        icon: <Briefcase className="w-4 h-4 text-amber-400" />,
        desc: 'STAR-format behavioral stories, leadership impact, and structured interview coaching.',
        badgeColor: 'bg-amber-500/10 text-amber-400 border-amber-500/20'
    },
    'sales': {
        label: 'Sales & Discovery',
        icon: <Sparkles className="w-4 h-4 text-purple-400" />,
        desc: 'Objection handling, buyer pain points, value propositions, and closing frameworks.',
        badgeColor: 'bg-purple-500/10 text-purple-400 border-purple-500/20'
    },
    'recruiting': {
        label: 'Recruiting',
        icon: <Users className="w-4 h-4 text-pink-400" />,
        desc: 'Candidate evaluation, resume cross-referencing, rubric alignment, and structured screening.',
        badgeColor: 'bg-pink-500/10 text-pink-400 border-pink-500/20'
    },
    'team-meet': {
        label: 'Team Meet',
        icon: <MessageSquare className="w-4 h-4 text-indigo-400" />,
        desc: 'Auto-extracts blockers, action items, assignees, and engineering decisions.',
        badgeColor: 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20'
    },
    'lecture': {
        label: 'Lecture & Study',
        icon: <GraduationCap className="w-4 h-4 text-cyan-400" />,
        desc: 'Concept breakdowns, mathematical intuition, structured notes, and step-by-step proofs.',
        badgeColor: 'bg-cyan-500/10 text-cyan-400 border-cyan-500/20'
    },
    'seminar': {
        label: 'Seminar',
        icon: <BookOpen className="w-4 h-4 text-teal-400" />,
        desc: 'Document-grounded question answering with strict reference file citations.',
        badgeColor: 'bg-teal-500/10 text-teal-400 border-teal-500/20'
    },
    'call-center': {
        label: 'Support & Ops',
        icon: <PhoneCall className="w-4 h-4 text-orange-400" />,
        desc: 'Issue diagnosis, SLA triage, escalation playbooks, and customer resolution steps.',
        badgeColor: 'bg-orange-500/10 text-orange-400 border-orange-500/20'
    },
    'assessment': {
        label: 'Assessment & Coding Test',
        icon: <Keyboard className="w-4 h-4 text-emerald-400" />,
        desc: 'Online assessments (LeetCode, HackerRank, CodeSignal): optimal code solution directly typed into your editor via Auto-Type.',
        badgeColor: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
    },
};

export const ModesSettings: React.FC<ModesSettingsProps> = ({ onClose }) => {
    const isLight = useResolvedTheme() === 'light';
    const [modes, setModes] = useState<ModeItem[]>([]);
    const [selectedModeId, setSelectedModeId] = useState<string | null>(null);
    const [activeTab, setActiveTab] = useState<'prompt' | 'files' | 'notes'>('prompt');
    const [isLoading, setIsLoading] = useState(true);

    // Editing State
    const [customContext, setCustomContext] = useState('');
    const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved'>('idle');
    const saveTimerRef = useRef<NodeJS.Timeout | null>(null);

    // Reference files & note sections
    const [referenceFiles, setReferenceFiles] = useState<ReferenceFile[]>([]);
    const [noteSections, setNoteSections] = useState<NoteSection[]>([]);
    const [isUploading, setIsUploading] = useState(false);

    // New Mode Modal
    const [showNewModal, setShowNewModal] = useState(false);
    const [newModeName, setNewModeName] = useState('');
    const [newModeTemplate, setNewModeTemplate] = useState('technical-interview');

    const loadModes = async () => {
        setIsLoading(true);
        try {
            if (window.electronAPI?.modesGetAll) {
                const allModes: any[] = await window.electronAPI.modesGetAll();
                setModes(allModes || []);
                if (allModes && allModes.length > 0) {
                    const active = allModes.find((m: any) => m.isActive) || allModes[0];
                    setSelectedModeId((prev) => prev && allModes.some((m: any) => m.id === prev) ? prev : active.id);
                }
            }
        } catch (e) {
            console.error('Failed to load modes:', e);
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        loadModes();
    }, []);

    const selectedMode = modes.find((m) => m.id === selectedModeId);

    // Load mode specific data on select
    useEffect(() => {
        if (!selectedMode) return;
        setCustomContext(selectedMode.customContext || '');
        setSaveStatus('idle');

        // Fetch reference files
        if (window.electronAPI?.modesGetReferenceFiles) {
            window.electronAPI.modesGetReferenceFiles(selectedMode.id)
                .then((files: any[]) => {
                    const mapped: ReferenceFile[] = (files || []).map(f => ({
                        id: f.id,
                        fileName: f.fileName,
                        content: f.content,
                        charCount: f.charCount || f.content?.length || 0,
                        createdAt: f.createdAt
                    }));
                    setReferenceFiles(mapped);
                })
                .catch(() => setReferenceFiles([]));
        }

        // Fetch note sections
        if (window.electronAPI?.modesGetNoteSections) {
            window.electronAPI.modesGetNoteSections(selectedMode.id)
                .then((sections: any[]) => setNoteSections(sections || []))
                .catch(() => setNoteSections([]));
        }
    }, [selectedModeId]);

    const handleCustomContextChange = (text: string) => {
        setCustomContext(text);
        setSaveStatus('saving');
        if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
        saveTimerRef.current = setTimeout(async () => {
            if (!selectedModeId) return;
            try {
                if (window.electronAPI?.modesUpdate) {
                    await window.electronAPI.modesUpdate(selectedModeId, { customContext: text });
                    setModes((prev) => prev.map((m) => m.id === selectedModeId ? { ...m, customContext: text } : m));
                    setSaveStatus('saved');
                    setTimeout(() => setSaveStatus('idle'), 2000);
                }
            } catch (err) {
                console.error('Failed to auto-save mode context:', err);
                setSaveStatus('idle');
            }
        }, 600);
    };

    const handleSetActive = async (modeId: string) => {
        try {
            if (window.electronAPI?.modesSetActive) {
                await window.electronAPI.modesSetActive(modeId);
                setModes((prev) => prev.map((m) => ({ ...m, isActive: m.id === modeId })));
            }
        } catch (e) {
            console.error('Failed to set active mode:', e);
        }
    };

    const handleDeleteMode = async (modeId: string) => {
        try {
            if (window.electronAPI?.modesDelete) {
                await window.electronAPI.modesDelete(modeId);
                const nextModes = modes.filter((m) => m.id !== modeId);
                setModes(nextModes);
                if (selectedModeId === modeId && nextModes.length > 0) {
                    setSelectedModeId(nextModes[0].id);
                }
            }
        } catch (e) {
            console.error('Failed to delete mode:', e);
        }
    };

    const handleUploadReferenceFile = async () => {
        if (!selectedModeId) return;
        setIsUploading(true);
        try {
            if (window.electronAPI?.modesUploadReferenceFile) {
                const res = await window.electronAPI.modesUploadReferenceFile(selectedModeId);
                if (res) {
                    const files: any[] = await window.electronAPI.modesGetReferenceFiles(selectedModeId);
                    setReferenceFiles((files || []).map(f => ({
                        id: f.id,
                        fileName: f.fileName,
                        content: f.content,
                        charCount: f.charCount || f.content?.length || 0,
                        createdAt: f.createdAt
                    })));
                }
            }
        } catch (e) {
            console.error('Failed to upload reference file:', e);
        } finally {
            setIsUploading(false);
        }
    };

    const handleDeleteReferenceFile = async (fileId: string) => {
        if (!selectedModeId) return;
        try {
            if (window.electronAPI?.modesDeleteReferenceFile) {
                await window.electronAPI.modesDeleteReferenceFile(fileId);
                setReferenceFiles((prev) => prev.filter((f) => f.id !== fileId));
            }
        } catch (e) {
            console.error('Failed to delete reference file:', e);
        }
    };

    const handleCreateMode = async () => {
        if (!newModeName.trim()) return;
        try {
            if (window.electronAPI?.modesCreate) {
                const res: any = await window.electronAPI.modesCreate({
                    name: newModeName.trim(),
                    templateType: newModeTemplate,
                });
                const createdId = res?.mode?.id || res?.id;
                await loadModes();
                if (createdId) {
                    setSelectedModeId(createdId);
                }
                setShowNewModal(false);
                setNewModeName('');
            }
        } catch (e) {
            console.error('Failed to create mode:', e);
        }
    };

    const templateMeta = selectedMode ? (TEMPLATE_META[selectedMode.templateType] || TEMPLATE_META['general']) : TEMPLATE_META['general'];

    return (
        <div className={`w-full h-full flex flex-col font-sans select-none overflow-hidden ${
            isLight ? 'bg-[#FAFAFA] text-slate-900' : 'bg-[#0E0E10] text-slate-100'
        }`}>
            {/* Header */}
            <div className={`px-6 py-4 flex items-center justify-between border-b shrink-0 ${
                isLight ? 'border-slate-200/80 bg-white/70 backdrop-blur-md' : 'border-white/10 bg-[#141418]/80 backdrop-blur-md'
            }`}>
                <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-xl bg-purple-500/15 flex items-center justify-center text-purple-400 border border-purple-500/20">
                        <Layers className="w-4 h-4" />
                    </div>
                    <div>
                        <h2 className="text-[15px] font-semibold tracking-tight flex items-center gap-2">
                            Modes Manager
                            <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-purple-500/15 text-purple-400 border border-purple-500/20">
                                AI Personas & Context
                            </span>
                        </h2>
                        <p className="text-[12px] text-slate-400">
                            Assign specialized AI behavior, prompts, and knowledge per meeting type.
                        </p>
                    </div>
                </div>

                <div className="flex items-center gap-2">
                    <button
                        onClick={() => setShowNewModal(true)}
                        className="flex items-center gap-1.5 px-3 py-1.5 text-[12px] font-medium rounded-lg bg-purple-600 hover:bg-purple-500 text-white transition-all shadow-sm"
                    >
                        <Plus className="w-3.5 h-3.5" />
                        New Mode
                    </button>
                    <button
                        onClick={onClose}
                        className={`p-1.5 rounded-lg text-slate-400 hover:text-slate-200 transition-colors ${
                            isLight ? 'hover:bg-slate-200' : 'hover:bg-white/10'
                        }`}
                    >
                        <X className="w-4 h-4" />
                    </button>
                </div>
            </div>

            {/* Content Body: Sidebar + Main Details */}
            <div className="flex-1 flex overflow-hidden">
                {/* Sidebar */}
                <div className={`w-[240px] shrink-0 border-r flex flex-col overflow-y-auto p-3 gap-1.5 ${
                    isLight ? 'border-slate-200 bg-slate-50/50' : 'border-white/5 bg-[#0A0A0C]'
                }`}>
                    <div className="text-[11px] font-medium text-slate-400 uppercase tracking-wider px-2 py-1">
                        Available Personas
                    </div>
                    {modes.map((mode) => {
                        const meta = TEMPLATE_META[mode.templateType] || TEMPLATE_META['general'];
                        const isSelected = mode.id === selectedModeId;
                        return (
                            <button
                                key={mode.id}
                                onClick={() => setSelectedModeId(mode.id)}
                                className={`w-full text-left px-3 py-2.5 rounded-xl text-[13px] font-medium flex items-center justify-between transition-all group ${
                                    isSelected
                                        ? (isLight ? 'bg-white shadow-sm border border-slate-200 text-slate-900' : 'bg-[#1C1C22] border border-white/10 text-white')
                                        : (isLight ? 'text-slate-600 hover:bg-slate-200/60' : 'text-slate-400 hover:bg-white/5 hover:text-slate-200')
                                }`}
                            >
                                <div className="flex items-center gap-2.5 min-w-0">
                                    <div className="shrink-0">{meta.icon}</div>
                                    <span className="truncate">{mode.name}</span>
                                </div>
                                {mode.isActive && (
                                    <span className="w-2 h-2 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.8)] shrink-0" />
                                )}
                            </button>
                        );
                    })}
                </div>

                {/* Main Selected Mode Area */}
                {selectedMode ? (
                    <div className="flex-1 flex flex-col overflow-hidden bg-transparent">
                        {/* Selected Mode Banner */}
                        <div className={`p-5 border-b flex items-start justify-between ${
                            isLight ? 'border-slate-200 bg-white/40' : 'border-white/5 bg-[#121216]/50'
                        }`}>
                            <div className="flex items-start gap-3.5">
                                <div className="p-2.5 rounded-xl bg-purple-500/10 border border-purple-500/20 text-purple-400">
                                    {templateMeta.icon}
                                </div>
                                <div>
                                    <div className="flex items-center gap-2.5 mb-1">
                                        <h3 className="text-[16px] font-semibold text-white">{selectedMode.name}</h3>
                                        <span className={`text-[10px] font-medium px-2 py-0.5 rounded-md border ${templateMeta.badgeColor}`}>
                                            {templateMeta.label}
                                        </span>
                                        {selectedMode.isActive && (
                                            <span className="text-[10px] font-medium px-2 py-0.5 rounded-md bg-emerald-500/15 text-emerald-400 border border-emerald-500/25 flex items-center gap-1">
                                                <Check className="w-3 h-3" /> Active Mode
                                            </span>
                                        )}
                                    </div>
                                    <p className="text-[12.5px] text-slate-400 max-w-xl leading-relaxed">
                                        {templateMeta.desc}
                                    </p>
                                </div>
                            </div>

                            <div className="flex items-center gap-2">
                                {!selectedMode.isActive && (
                                    <button
                                        onClick={() => handleSetActive(selectedMode.id)}
                                        className="px-3 py-1.5 text-[12px] font-medium rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white transition-all flex items-center gap-1.5 shadow-sm"
                                    >
                                        <Check className="w-3.5 h-3.5" />
                                        Set Active
                                    </button>
                                )}
                                {!selectedMode.isBuiltin && (
                                    <button
                                        onClick={() => handleDeleteMode(selectedMode.id)}
                                        className="p-1.5 text-slate-400 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-colors border border-transparent hover:border-red-500/20"
                                        title="Delete custom mode"
                                    >
                                        <Trash2 className="w-4 h-4" />
                                    </button>
                                )}
                            </div>
                        </div>

                        {/* Navigation Tabs */}
                        <div className={`flex items-center px-5 border-b gap-6 text-[13px] font-medium ${
                            isLight ? 'border-slate-200 bg-white/20' : 'border-white/5 bg-[#101014]'
                        }`}>
                            <button
                                onClick={() => setActiveTab('prompt')}
                                className={`py-3 flex items-center gap-2 border-b-2 transition-colors ${
                                    activeTab === 'prompt'
                                        ? 'border-purple-500 text-purple-400 font-semibold'
                                        : 'border-transparent text-slate-400 hover:text-slate-200'
                                }`}
                            >
                                <Edit3 className="w-3.5 h-3.5" />
                                Real-Time Prompt & Notes
                            </button>
                            <button
                                onClick={() => setActiveTab('files')}
                                className={`py-3 flex items-center gap-2 border-b-2 transition-colors ${
                                    activeTab === 'files'
                                        ? 'border-purple-500 text-purple-400 font-semibold'
                                        : 'border-transparent text-slate-400 hover:text-slate-200'
                                }`}
                            >
                                <FileText className="w-3.5 h-3.5" />
                                Reference Files ({referenceFiles.length})
                            </button>
                            <button
                                onClick={() => setActiveTab('notes')}
                                className={`py-3 flex items-center gap-2 border-b-2 transition-colors ${
                                    activeTab === 'notes'
                                        ? 'border-purple-500 text-purple-400 font-semibold'
                                        : 'border-transparent text-slate-400 hover:text-slate-200'
                                }`}
                            >
                                <BookOpen className="w-3.5 h-3.5" />
                                Meeting Note Formats ({noteSections.length})
                            </button>
                        </div>

                        {/* Tab Contents */}
                        <div className="flex-1 p-5 overflow-y-auto">
                            {activeTab === 'prompt' && (
                                <div className="space-y-4 max-w-2xl">
                                    <div className="flex items-center justify-between">
                                        <div>
                                            <h4 className="text-[13.5px] font-medium text-slate-200">Custom Context Notes</h4>
                                            <p className="text-[12px] text-slate-400">
                                                Free-form context injected into every prompt while this mode is active.
                                            </p>
                                        </div>
                                        {saveStatus === 'saving' && (
                                            <span className="text-[11px] text-amber-400">Saving...</span>
                                        )}
                                        {saveStatus === 'saved' && (
                                            <span className="text-[11px] text-emerald-400 flex items-center gap-1">
                                                <Check className="w-3 h-3" /> Auto-saved
                                            </span>
                                        )}
                                    </div>

                                    <textarea
                                        value={customContext}
                                        onChange={(e) => handleCustomContextChange(e.target.value)}
                                        placeholder="Add custom notes for this mode (e.g. key talking points, LeetCode patterns, product pricing, objection scripts)..."
                                        rows={8}
                                        className={`w-full p-3.5 rounded-xl text-[13px] font-mono leading-relaxed outline-none transition-all resize-none ${
                                            isLight
                                                ? 'bg-white border border-slate-200 focus:border-purple-500 text-slate-900'
                                                : 'bg-[#18181D] border border-white/10 focus:border-purple-500/50 text-slate-100 shadow-inner'
                                        }`}
                                    />

                                    <div className="p-3.5 rounded-xl bg-purple-500/5 border border-purple-500/15 flex items-start gap-2.5 text-[12px] text-slate-300">
                                        <Info className="w-4 h-4 text-purple-400 shrink-0 mt-0.5" />
                                        <span>
                                            <strong>Tip:</strong> You can define custom answers, frameworks, or guidelines here. The AI will strictly honor these instructions whenever <em>{selectedMode.name}</em> is active.
                                        </span>
                                    </div>
                                </div>
                            )}

                            {activeTab === 'files' && (
                                <div className="space-y-4 max-w-2xl">
                                    <div className="flex items-center justify-between">
                                        <div>
                                            <h4 className="text-[13.5px] font-medium text-slate-200">Mode Reference Files</h4>
                                            <p className="text-[12px] text-slate-400">
                                                Upload PDF, DOCX, or TXT reference materials attached specifically to this persona.
                                            </p>
                                        </div>
                                        <button
                                            onClick={handleUploadReferenceFile}
                                            disabled={isUploading}
                                            className="px-3 py-1.5 text-[12px] font-medium rounded-lg bg-purple-600 hover:bg-purple-500 text-white transition-all flex items-center gap-1.5 shadow-sm disabled:opacity-50"
                                        >
                                            <Upload className="w-3.5 h-3.5" />
                                            {isUploading ? 'Processing...' : 'Upload File'}
                                        </button>
                                    </div>

                                    {referenceFiles.length === 0 ? (
                                        <div className={`p-8 rounded-xl border border-dashed text-center flex flex-col items-center justify-center ${
                                            isLight ? 'border-slate-300 bg-slate-100/50' : 'border-white/10 bg-[#16161A]/50'
                                        }`}>
                                            <FileText className="w-8 h-8 text-slate-500 mb-2" />
                                            <p className="text-[13px] font-medium text-slate-300">No reference files attached</p>
                                            <p className="text-[11.5px] text-slate-400 mt-1 max-w-sm">
                                                Attach product guides, system architecture PDFs, or company docs to ground the AI in this mode.
                                            </p>
                                        </div>
                                    ) : (
                                        <div className="space-y-2">
                                            {referenceFiles.map((file) => (
                                                <div
                                                    key={file.id}
                                                    className={`p-3 rounded-xl border flex items-center justify-between ${
                                                        isLight ? 'bg-white border-slate-200' : 'bg-[#18181D] border-white/10'
                                                    }`}
                                                >
                                                    <div className="flex items-center gap-3">
                                                        <FileText className="w-4 h-4 text-purple-400" />
                                                        <div>
                                                            <div className="text-[13px] font-medium text-slate-200">{file.fileName}</div>
                                                            <div className="text-[11px] text-slate-400">~{(file.charCount || 0).toLocaleString()} characters indexed</div>
                                                        </div>
                                                    </div>
                                                    <button
                                                        onClick={() => handleDeleteReferenceFile(file.id)}
                                                        className="p-1.5 text-slate-400 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-colors"
                                                    >
                                                        <Trash2 className="w-4 h-4" />
                                                    </button>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            )}

                            {activeTab === 'notes' && (
                                <div className="space-y-4 max-w-2xl">
                                    <div>
                                        <h4 className="text-[13.5px] font-medium text-slate-200">Structured Note Formats</h4>
                                        <p className="text-[12px] text-slate-400">
                                            Sections automatically extracted when generating meeting summaries under this mode.
                                        </p>
                                    </div>

                                    <div className="space-y-2">
                                        {noteSections.length === 0 ? (
                                            <div className="p-4 rounded-xl border border-white/10 bg-[#16161A] text-[12.5px] text-slate-400">
                                                Standard note structure active (Key Decisions, Action Items, Technical Takeaways).
                                            </div>
                                        ) : (
                                            noteSections.map((sec) => (
                                                <div
                                                    key={sec.id}
                                                    className={`p-3 rounded-xl border ${
                                                        isLight ? 'bg-white border-slate-200' : 'bg-[#18181D] border-white/10'
                                                    }`}
                                                >
                                                    <div className="text-[13px] font-medium text-slate-200">{sec.title}</div>
                                                    <div className="text-[11.5px] text-slate-400 mt-0.5">{sec.description}</div>
                                                </div>
                                            ))
                                        )}
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                ) : (
                    <div className="flex-1 flex items-center justify-center text-slate-500 text-[13px]">
                        Select or create a mode to configure.
                    </div>
                )}
            </div>

            {/* New Mode Modal */}
            {showNewModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
                    <div className="w-full max-w-md bg-[#141418] border border-white/10 rounded-2xl p-6 shadow-2xl space-y-4">
                        <div className="flex items-center justify-between">
                            <h3 className="text-[15px] font-semibold text-white">Create Custom Mode</h3>
                            <button onClick={() => setShowNewModal(false)} className="text-slate-400 hover:text-white">
                                <X className="w-4 h-4" />
                            </button>
                        </div>

                        <div className="space-y-3">
                            <div>
                                <label className="text-[12px] font-medium text-slate-300 block mb-1">Mode Name</label>
                                <input
                                    type="text"
                                    value={newModeName}
                                    onChange={(e) => setNewModeName(e.target.value)}
                                    placeholder="e.g. Frontend Architecture, Fintech Sales..."
                                    className="w-full px-3 py-2 rounded-lg bg-[#1D1D22] border border-white/10 text-white text-[13px] outline-none focus:border-purple-500"
                                />
                            </div>

                            <div>
                                <label className="text-[12px] font-medium text-slate-300 block mb-1">Base Template</label>
                                <select
                                    value={newModeTemplate}
                                    onChange={(e) => setNewModeTemplate(e.target.value)}
                                    className="w-full px-3 py-2 rounded-lg bg-[#1D1D22] border border-white/10 text-white text-[13px] outline-none focus:border-purple-500"
                                >
                                    <option value="technical-interview">Technical Interview (DSA / System Design)</option>
                                    <option value="assessment">Assessment & Coding Test (Auto-Type)</option>
                                    <option value="looking-for-work">Interview STAR behavioral</option>
                                    <option value="sales">Sales & Discovery</option>
                                    <option value="team-meet">Team Standup / Meeting</option>
                                    <option value="recruiting">Recruiting & Screening</option>
                                    <option value="lecture">Lecture & Concepts</option>
                                    <option value="seminar">Seminar & Research</option>
                                    <option value="call-center">Support & Ops</option>
                                </select>
                            </div>
                        </div>

                        <div className="flex justify-end gap-2 pt-2">
                            <button
                                onClick={() => setShowNewModal(false)}
                                className="px-3.5 py-1.5 text-[12px] font-medium rounded-lg text-slate-300 hover:bg-white/5"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={handleCreateMode}
                                disabled={!newModeName.trim()}
                                className="px-4 py-1.5 text-[12px] font-medium rounded-lg bg-purple-600 hover:bg-purple-500 text-white disabled:opacity-50 transition-all shadow-sm"
                            >
                                Create Mode
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default ModesSettings;
