import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Bot,
  CheckCircle2,
  ChevronRight,
  Copy,
  Download,
  FileText,
  Paperclip,
  Plus,
  RefreshCw,
  Search,
  Send,
  ShieldAlert,
  Sparkles,
  User,
  Wrench,
  X,
} from 'lucide-react';
import type { AppState, SectionId, SubViewId } from '../types/copier';
import type { InspectionTarget } from './InspectionDrawer';
import { ANALYTICS_TRADES } from '../data/performanceAnalytics';
import { triggerCsvDownload } from '../utils/storage';

export type MevoMode = 'analyst' | 'operator';

export interface ProposedCopierAction {
  id: string;
  actionType:
    | 'pause_sub_account'
    | 'resume_sub_account'
    | 'pause_master_pool'
    | 'resume_master_pool'
    | 'update_sub_multiplier'
    | 'heal_orphan_trade'
    | 'toggle_signal_feed'
    | 'navigate_to_module';
  targetId: string;
  title: string;
  rationale: string;
  deterministicCheck: string;
  multiplier?: string;
  subView?: string;
  section?: string;
  severity: 'info' | 'warning' | 'critical';
}

interface MevoMessage {
  id: string;
  role: 'user' | 'assistant' | 'error';
  text: string;
  timestamp: string;
  contextView?: string;
  toolsUsed?: string[];
  proposedActions?: ProposedCopierAction[];
  actionStates?: Record<string, 'pending' | 'executed' | 'dismissed'>;
}

interface MevoAssistantDrawerProps {
  open: boolean;
  state: AppState;
  onClose: () => void;
  onInspect: (target: InspectionTarget) => void;
  onSelectSubView: (s: SectionId, v: SubViewId) => void;
  onExecuteProposedAction: (action: ProposedCopierAction) => boolean;
  onCopyText: (text: string) => void;
}

function extractEntityRefs(
  text: string,
  state: AppState
): { label: string; target: InspectionTarget }[] {
  const refs: { label: string; target: InspectionTarget }[] = [];
  const seen = new Set<string>();

  const matches =
    text.match(/\b(MA-\d+|SUB-\d+|ORC-\d+|DLQ-\d+|FIX-\d+|SIG-\d+|NB-\d+|TRD-\d+)\b/g) ?? [];
  for (const id of matches) {
    if (seen.has(id)) continue;
    seen.add(id);

    if (id.startsWith('MA-') && state.masterAccounts.some((m) => m.id === id)) {
      refs.push({ label: id, target: { type: 'master-account', id } });
    } else if (id.startsWith('SUB-') && state.subAccounts.some((s) => s.id === id)) {
      refs.push({ label: id, target: { type: 'sub-account', id } });
    } else if (id.startsWith('ORC-') && state.orphanTrades.some((o) => o.id === id)) {
      refs.push({ label: id, target: { type: 'reconciliation-delta', id } });
    } else if (id.startsWith('DLQ-') && state.deadLetterQueue.some((d) => d.id === id)) {
      refs.push({ label: id, target: { type: 'dlq-order', id } });
    } else if (id.startsWith('FIX-') && state.fixSessions.some((f) => f.id === id)) {
      refs.push({ label: id, target: { type: 'fix-session', id } });
    } else if (id.startsWith('SIG-') && state.signalFeeds.some((s) => s.id === id)) {
      refs.push({ label: id, target: { type: 'signal-feed', id } });
    } else if (id.startsWith('NB-') && state.newsBlackouts.some((n) => n.id === id)) {
      refs.push({ label: id, target: { type: 'news-blackout', id } });
    } else if (id.startsWith('TRD-') && ANALYTICS_TRADES.some((t) => t.id === id)) {
      refs.push({ label: id, target: { type: 'analytics-trade', tradeId: id } });
    }
  }
  return refs;
}

function renderFormattedText(text: string) {
  const lines = text.split('\n');
  return (
    <div className="space-y-1.5 text-xs leading-relaxed text-slate-200">
      {lines.map((line, i) => {
        const trimmed = line.trim();
        if (!trimmed) return <div key={i} className="h-1" />;
        if (trimmed.startsWith('### ') || trimmed.startsWith('## ')) {
          return (
            <div key={i} className="text-[11.5px] font-bold text-amber-300 pt-1">
              {trimmed.replace(/^#{2,3}\s+/, '').replace(/\*\*/g, '')}
            </div>
          );
        }
        if (/^\*\*[^*]+\*\*:?$/.test(trimmed)) {
          return (
            <div key={i} className="text-[11.5px] font-bold text-cyan-300 pt-1">
              {trimmed.replace(/\*\*/g, '')}
            </div>
          );
        }
        if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
          const clean = trimmed.slice(2).replace(/\*\*/g, '');
          return (
            <div key={i} className="flex items-start gap-2 pl-1">
              <span className="text-amber-400 mt-0.5">•</span>
              <span className="text-slate-200">{clean}</span>
            </div>
          );
        }
        return (
          <p key={i} className="text-slate-200">
            {trimmed.replace(/\*\*/g, '')}
          </p>
        );
      })}
    </div>
  );
}

export const MevoAssistantDrawer: React.FC<MevoAssistantDrawerProps> = ({
  open,
  state,
  onClose,
  onInspect,
  onExecuteProposedAction,
  onCopyText,
}) => {
  const [mode, setMode] = useState<MevoMode>('operator');
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [searchFilter, setSearchFilter] = useState('');
  const [showSearch, setShowSearch] = useState(false);
  const [attachedFile, setAttachedFile] = useState<string | null>(null);

  const [messages, setMessages] = useState<MevoMessage[]>([
    {
      id: 'welcome-mevo',
      role: 'assistant',
      timestamp: 'Ready',
      text: 'MEVO AI Assistant online. I have live context for the entire copier, active master accounts, linked slave terminals (Exness/XM), drawdown limits, and Trade Healer reconciliation. How can I assist your desk?',
    },
  ]);

  const scrollRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, loading]);

  // Context-aware dynamic suggested prompts based on user's current module
  const contextualPrompts = useMemo(() => {
    switch (state.activeSubView) {
      case 'master-mass-pool':
        return [
          'Which master account has the highest open exposure right now?',
          'Compare Apex Global Master allocation vs institutional benchmark.',
          'Check if any master pool is approaching risk limits.',
        ];
      case 'sub-account-settings':
      case 'allocation-rules':
        return [
          'Find accounts receiving unexpected lot sizes or scaling errors.',
          'Audit Exness vs XM slave equity multipliers.',
          'Show all paused or throttled sub-accounts.',
        ];
      case 'reconciliation-hub':
      case 'trade-healer':
        return [
          'Investigate unresolved orphan trades and desync root causes.',
          'Check whether all master positions match slave broker executions.',
          'Prepare a synthetic Trade Healer repair for desynced tickets.',
        ];
      case 'drawdown-switches':
      case 'risk-analytics':
        return [
          'Show accounts approaching their configured daily drawdown limits.',
          'Quantify aggregate gold (XAUUSD) open exposure across all sleeves.',
          'Audit prop firm rule compliance for funded accounts.',
        ];
      case 'latency-monitor':
      case 'slippage-analytics':
      case 'order-routing-matrix':
        return [
          'Which broker has the lowest execution latency and slippage today?',
          'Audit Exness MT5 bridge latency and adverse slippage clusters.',
          'Review FIX session drop copy and heartbeat health.',
        ];
      default:
        return [
          "Summarise today's copying performance and live risk.",
          'Which accounts have unresolved reconciliation issues?',
          'Ask the Execution Agent to investigate failed or rejected orders.',
        ];
    }
  }, [state.activeSubView]);

  if (!open) return null;

  const currentModuleLabel = state.activeSubView
    .split('-')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');

  const handleNewConversation = () => {
    setMessages([
      {
        id: `welcome-${Date.now()}`,
        role: 'assistant',
        timestamp: 'Ready',
        text: `New conversation started with context pinned to ${currentModuleLabel}. How can I help?`,
      },
    ]);
    setAttachedFile(null);
  };

  const handleSimulateAttachment = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setAttachedFile(file.name);
    }
  };

  const sendQuery = async (promptText: string) => {
    const trimmed = promptText.trim();
    if (!trimmed || loading) return;

    const userMsg: MevoMessage = {
      id: `usr-${Date.now()}`,
      role: 'user',
      text: attachedFile ? `[Attached: ${attachedFile}] ${trimmed}` : trimmed,
      timestamp: new Date().toTimeString().slice(0, 8),
      contextView: state.activeSubView,
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const historyPayload = messages
        .filter((m) => !m.id.startsWith('welcome-') && m.role !== 'error')
        .slice(-6)
        .map((m) => ({ role: m.role, text: m.text }));

      const telemetryPayload = {
        globalCopying: state.globalCopying,
        emergencyHalted: state.emergencyHalted,
        latency: state.latency,
        cpu: state.cpu,
        ram: state.ram,
        activeSubView: state.activeSubView,
        activeSection: state.activeSection,
        masterAccounts: state.masterAccounts,
        subAccounts: state.subAccounts,
        fixSessions: state.fixSessions,
        signalFeeds: state.signalFeeds,
        nodes: state.nodes,
        routingMatrix: state.routingMatrix,
        deadLetterQueue: state.deadLetterQueue,
        symbolMappings: state.symbolMappings,
        slippageShorteners: state.slippageShorteners,
        riskControls: state.riskControls,
        newsBlackouts: state.newsBlackouts,
        orphanTrades: state.orphanTrades,
        liveExecutions: state.liveExecutions,
        auditLogs: state.auditLogs.slice(0, 25),
        reports: state.reports,
        failoverConfig: state.failoverConfig,
        analyticsTrades: ANALYTICS_TRADES,
        attachedFileName: attachedFile,
      };

      const res = await fetch('/api/mevo/query', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          mode,
          history: historyPayload,
          telemetry: telemetryPayload,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || `MEVO backend returned status ${res.status}`);
      }

      const actions: ProposedCopierAction[] = Array.isArray(data.proposedActions)
        ? data.proposedActions
        : [];
      const initialActionStates: Record<string, 'pending' | 'executed' | 'dismissed'> = {};
      for (const act of actions) {
        initialActionStates[act.id] = 'pending';
      }

      const assistantMsg: MevoMessage = {
        id: `mevo-${Date.now()}`,
        role: 'assistant',
        text: String(data.answer || 'Investigation completed.'),
        timestamp: new Date().toTimeString().slice(0, 8),
        toolsUsed: Array.isArray(data.toolsUsed) ? data.toolsUsed : [],
        proposedActions: actions,
        actionStates: initialActionStates,
        contextView: state.activeSubView,
      };
      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unable to reach MEVO Intelligence service.';
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: 'error',
          text: msg,
          timestamp: new Date().toTimeString().slice(0, 8),
        },
      ]);
    } finally {
      setLoading(false);
      setAttachedFile(null);
    }
  };

  const handleConfirmAction = (msgId: string, action: ProposedCopierAction) => {
    const ok = onExecuteProposedAction(action);
    if (!ok) return;
    setMessages((prev) =>
      prev.map((m) =>
        m.id === msgId
          ? {
              ...m,
              actionStates: { ...(m.actionStates ?? {}), [action.id]: 'executed' },
            }
          : m
      )
    );
  };

  const handleDismissAction = (msgId: string, actionId: string) => {
    setMessages((prev) =>
      prev.map((m) =>
        m.id === msgId
          ? {
              ...m,
              actionStates: { ...(m.actionStates ?? {}), [actionId]: 'dismissed' },
            }
          : m
      )
    );
  };

  const handleExportReport = (text: string) => {
    const stamp = new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-');
    triggerCsvDownload(`MEVO_AI_Chat_Log_${stamp}.txt`, text);
  };

  const filteredMessages = searchFilter.trim()
    ? messages.filter((m) => m.text.toLowerCase().includes(searchFilter.toLowerCase()))
    : messages;

  return (
    <aside
      className="w-full sm:w-[420px] lg:w-[440px] shrink-0 bg-[#070b14] border-l border-[#1e293b] h-screen sticky top-0 flex flex-col shadow-2xl text-slate-200 z-30 overflow-hidden"
      role="region"
      aria-label="MEVO AI Global Chat Assistant"
    >
      {/* Top Chat Header */}
      <div className="px-4 py-3 border-b border-[#1e293b] bg-[#0b111f] flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-amber-500 to-amber-600 flex items-center justify-center text-[#070b14] shadow-md shadow-amber-500/20 shrink-0">
            <Sparkles className="w-4 h-4 fill-current" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-white tracking-wide">MEVO AI</span>
              <span className="px-1.5 py-0.5 rounded bg-amber-400/15 border border-amber-400/30 text-amber-300 text-[10px] font-mono-num font-semibold">
                Gemini 3.5
              </span>
            </div>
            <div className="text-[10px] text-slate-400 truncate">
              Operations Chat · Context-Aware
            </div>
          </div>
        </div>

        {/* Top Controls */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setShowSearch(!showSearch)}
            title="Search conversation"
            className={`p-1.5 rounded-md text-slate-400 hover:text-white hover:bg-[#141d31] transition-colors cursor-pointer ${
              showSearch ? 'text-cyan-400 bg-[#141d31]' : ''
            }`}
          >
            <Search className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={handleNewConversation}
            title="New conversation"
            className="p-1.5 rounded-md text-slate-400 hover:text-white hover:bg-[#141d31] transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close AI Chat"
            title="Close panel (Esc)"
            className="p-1.5 rounded-md text-slate-400 hover:text-white hover:bg-[#141d31] transition-colors cursor-pointer ml-1"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Active Application Context Ribbon */}
      <div className="px-4 py-2 border-b border-[#1e293b] bg-[#090e1a] flex items-center justify-between gap-2 text-[11px] shrink-0">
        <div className="flex items-center gap-1.5 min-w-0 text-slate-400">
          <span className="text-[10px] uppercase tracking-wider text-slate-500 font-bold shrink-0">
            Context:
          </span>
          <span className="text-cyan-300 font-semibold truncate">{currentModuleLabel}</span>
        </div>
        <div className="flex items-center gap-1.5 font-mono-num text-[10px] text-slate-400 shrink-0">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
          <span>Telemetry Active</span>
        </div>
      </div>

      {/* In-chat Search Input */}
      {showSearch && (
        <div className="px-4 py-2 border-b border-[#1e293b] bg-[#0c1322] flex items-center gap-2 shrink-0">
          <Search className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          <input
            type="text"
            value={searchFilter}
            onChange={(e) => setSearchFilter(e.target.value)}
            placeholder="Search in this session..."
            className="w-full bg-transparent text-xs text-white placeholder-slate-500 focus:outline-none"
          />
          {searchFilter && (
            <button
              type="button"
              onClick={() => setSearchFilter('')}
              className="text-slate-400 hover:text-white cursor-pointer"
            >
              <X className="w-3 h-3" />
            </button>
          )}
        </div>
      )}

      {/* Message Stream */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-4">
        {filteredMessages.map((msg) => {
          const isUser = msg.role === 'user';
          const isError = msg.role === 'error';
          const entityRefs = !isUser && !isError ? extractEntityRefs(msg.text, state) : [];

          return (
            <div
              key={msg.id}
              className={`flex flex-col ${isUser ? 'items-end' : 'items-start'} space-y-1.5`}
            >
              <div className="flex items-center gap-2 text-[10.5px] text-slate-500 font-mono-num px-1">
                {isUser ? (
                  <>
                    <span>{msg.timestamp}</span>
                    <span className="text-cyan-400 font-semibold flex items-center gap-1">
                      <User className="w-3 h-3" />
                      You
                    </span>
                  </>
                ) : (
                  <>
                    <span className="text-amber-400 font-semibold flex items-center gap-1">
                      <Bot className="w-3 h-3" />
                      MEVO AI
                    </span>
                    <span>{msg.timestamp}</span>
                  </>
                )}
              </div>

              <div
                className={`rounded-xl px-4 py-3 max-w-[95%] text-xs shadow-md ${
                  isUser
                    ? 'bg-gradient-to-br from-cyan-600/30 to-blue-700/30 border border-cyan-500/40 text-cyan-50'
                    : isError
                      ? 'bg-rose-950/40 border border-rose-500/40 text-rose-200'
                      : 'bg-[#0e1627] border border-[#1e293b] text-slate-200'
                }`}
              >
                {isUser ? (
                  <p className="whitespace-pre-wrap leading-relaxed">{msg.text}</p>
                ) : (
                  renderFormattedText(msg.text)
                )}

                {/* Clickable Entity References */}
                {entityRefs.length > 0 && (
                  <div className="mt-3 pt-2.5 border-t border-[#1e293b] flex flex-wrap items-center gap-1.5">
                    <span className="text-[10px] text-slate-400 font-semibold">Inspect:</span>
                    {entityRefs.map((ref) => (
                      <button
                        key={ref.label}
                        type="button"
                        onClick={() => onInspect(ref.target)}
                        className="px-2 py-0.5 rounded bg-[#151f32] hover:bg-cyan-500/20 border border-cyan-500/30 text-[10.5px] font-mono-num text-cyan-300 font-semibold cursor-pointer transition-colors"
                      >
                        {ref.label} →
                      </button>
                    ))}
                  </div>
                )}

                {/* Proposed Operational Actions (Approval-Gated) */}
                {msg.proposedActions && msg.proposedActions.length > 0 && (
                  <div className="mt-3.5 space-y-2 pt-2.5 border-t border-[#1e293b]">
                    <div className="text-[10.5px] font-bold text-amber-300 flex items-center gap-1.5">
                      <ShieldAlert className="w-3.5 h-3.5" />
                      Approval-Gated Action Proposed:
                    </div>
                    {msg.proposedActions.map((act) => {
                      const stateStatus = msg.actionStates?.[act.id] ?? 'pending';
                      return (
                        <div
                          key={act.id}
                          className="rounded-lg bg-[#070b14] border border-amber-500/30 p-2.5 space-y-2"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <span className="font-semibold text-white text-[11.5px]">
                              {act.title}
                            </span>
                            <span
                              className={`text-[9.5px] font-bold px-1.5 py-0.5 rounded font-mono-num uppercase ${
                                act.severity === 'critical'
                                  ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                                  : 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                              }`}
                            >
                              {act.severity}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-400">{act.rationale}</p>
                          <div className="text-[10px] font-mono-num text-slate-400 bg-[#0d1424] p-1.5 rounded border border-[#1e293b]">
                            Guard: {act.deterministicCheck}
                          </div>
                          {stateStatus === 'pending' ? (
                            <div className="flex gap-2 pt-1">
                              <button
                                type="button"
                                onClick={() => handleConfirmAction(msg.id, act)}
                                className="flex-1 py-1.5 rounded bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-[11px] cursor-pointer transition-colors"
                              >
                                Approve &amp; Execute
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDismissAction(msg.id, act.id)}
                                className="px-3 py-1.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] cursor-pointer"
                              >
                                Dismiss
                              </button>
                            </div>
                          ) : (
                            <div className="text-[11px] font-semibold text-emerald-400 flex items-center gap-1.5">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              Action Executed Successfully
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Assistant Message Footer Tools & Copy */}
                {!isUser && !isError && (
                  <div className="mt-2.5 flex items-center justify-between text-[10px] text-slate-400">
                    <div className="flex items-center gap-1.5 font-mono-num">
                      {msg.toolsUsed && msg.toolsUsed.length > 0 ? (
                        <span className="flex items-center gap-1 text-slate-400">
                          <Wrench className="w-3 h-3 text-cyan-400" />
                          {msg.toolsUsed.length} tool(s)
                        </span>
                      ) : (
                        <span>Verified Telemetry</span>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onCopyText(msg.text)}
                        title="Copy message"
                        className="hover:text-cyan-300 cursor-pointer flex items-center gap-1"
                      >
                        <Copy className="w-3 h-3" />
                        Copy
                      </button>
                      <button
                        type="button"
                        onClick={() => handleExportReport(msg.text)}
                        title="Export as report text"
                        className="hover:text-cyan-300 cursor-pointer flex items-center gap-1"
                      >
                        <Download className="w-3 h-3" />
                        Export
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          );
        })}

        {loading && (
          <div className="flex items-center gap-2.5 p-3 rounded-xl bg-[#0e1627] border border-[#1e293b] text-slate-400 text-xs">
            <RefreshCw className="w-3.5 h-3.5 text-cyan-400 animate-spin" />
            <span className="text-[11px]">
              MEVO AI is inspecting copier state &amp; synthesising response...
            </span>
          </div>
        )}
      </div>

      {/* Suggested Contextual Prompts */}
      <div className="px-4 py-2 border-t border-[#1e293b] bg-[#090e1a]/90 space-y-1.5 shrink-0">
        <div className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider flex items-center justify-between">
          <span>Suggested for {currentModuleLabel}:</span>
        </div>
        <div className="flex flex-col gap-1 max-h-24 overflow-y-auto">
          {contextualPrompts.map((prompt) => (
            <button
              key={prompt}
              type="button"
              onClick={() => sendQuery(prompt)}
              className="text-left text-[11px] text-slate-300 hover:text-cyan-300 hover:bg-[#141d31] p-1 rounded transition-colors flex items-center justify-between group cursor-pointer truncate"
            >
              <span className="truncate">{prompt}</span>
              <ChevronRight className="w-3 h-3 text-slate-500 group-hover:text-cyan-300 shrink-0 ml-1" />
            </button>
          ))}
        </div>
      </div>

      {/* File Attachment Notification */}
      {attachedFile && (
        <div className="px-4 py-1.5 bg-[#141d31] border-t border-[#1e293b] flex items-center justify-between text-[11px] text-cyan-300 shrink-0">
          <div className="flex items-center gap-1.5 truncate">
            <FileText className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
            <span className="truncate font-mono-num">{attachedFile}</span>
          </div>
          <button
            type="button"
            onClick={() => setAttachedFile(null)}
            className="text-slate-400 hover:text-white cursor-pointer ml-2"
          >
            <X className="w-3 h-3" />
          </button>
        </div>
      )}

      {/* Composer Bottom Area */}
      <div className="p-3 border-t border-[#1e293b] bg-[#0b111f] shrink-0 space-y-2">
        <div className="flex items-center justify-between text-[10.5px]">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setMode('analyst')}
              className={`px-2 py-0.5 rounded cursor-pointer transition-colors ${
                mode === 'analyst'
                  ? 'bg-cyan-500/20 text-cyan-300 font-semibold border border-cyan-500/30'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Analyst Mode
            </button>
            <button
              type="button"
              onClick={() => setMode('operator')}
              className={`px-2 py-0.5 rounded cursor-pointer transition-colors ${
                mode === 'operator'
                  ? 'bg-amber-500/20 text-amber-300 font-semibold border border-amber-500/30'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Operator Mode
            </button>
          </div>
          <span className="text-[10px] text-slate-500">Ctrl+Enter to send</span>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendQuery(input);
          }}
          className="flex items-center gap-2"
        >
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleSimulateAttachment}
            className="hidden"
            accept=".csv,.json,.log,.txt"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            title="Attach trade log, JSON report, or audit statement"
            className="p-2 rounded-lg bg-[#111827] hover:bg-[#1a2337] border border-[#1e293b] text-slate-400 hover:text-cyan-300 cursor-pointer shrink-0 transition-colors"
          >
            <Paperclip className="w-4 h-4" />
          </button>

          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={`Ask MEVO AI about ${currentModuleLabel}...`}
            className="flex-1 bg-[#070b14] border border-[#1e293b] rounded-lg px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-400/60"
          />

          <button
            type="submit"
            disabled={!input.trim() || loading}
            className="p-2 rounded-lg bg-amber-500 hover:bg-amber-400 active:scale-95 disabled:opacity-40 text-[#070b14] font-bold cursor-pointer shrink-0 transition-all shadow-md"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </aside>
  );
};
