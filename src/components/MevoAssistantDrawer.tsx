import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Bot,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
  FileText,
  History,
  Loader2,
  Minus,
  Paperclip,
  Plus,
  RotateCcw,
  Search,
  Send,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Square,
  Trash2,
  X,
  Edit2,
  Pin,
  Radio,
  BookOpen,
  FileText as SummaryIcon,
} from 'lucide-react';
import type { AppState, SectionId, SubViewId } from '../types/copier';
import type {
  AgentConfig,
  AnalysisRun,
  CopierRealtimeMetrics,
  OrchestratorPipeline,
  Recommendation,
} from '../types/aiAgentPlatform';
import type { InspectionTarget } from './InspectionDrawer';
import { ANALYTICS_TRADES } from '../data/performanceAnalytics';
import {
  generateContextualBriefing,
  type LiveChatContext,
} from '../utils/mevoContextBriefing';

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

export interface StoredAttachment {
  name: string;
  size: number;
  type: string;
  contentSnippet?: string;
  content?: string;
}

export interface ConversationSummary {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  messageCount: number;
  activeAccount?: string;
  activeSection?: string;
}

export interface ActionExecutionState {
  status: 'pending' | 'executing' | 'executed' | 'dismissed';
  ticketId?: string;
  executedAt?: string;
  error?: string;
}

export interface MevoMessage {
  id: string;
  role: 'user' | 'assistant' | 'error';
  text: string;
  timestamp: string;
  contextView?: string;
  toolsUsed?: string[];
  proposedActions?: ProposedCopierAction[];
  actionStates?: Record<string, ActionExecutionState>;
  attachment?: StoredAttachment;
  streaming?: boolean;
  isContextUpdate?: boolean;
  contextLabel?: string;
  summaryText?: string;
  fullText?: string;
  displayMode?: 'summary' | 'full';
}

export interface MevoAssistantDrawerProps {
  open: boolean;
  state: AppState;
  selectedMasterId?: string | null;
  inspectTarget?: InspectionTarget | null;
  liveContext?: LiveChatContext;
  minimized?: boolean;
  onMinimizedChange?: (minimized: boolean) => void;
  aiAgents?: AgentConfig[];
  aiRecommendations?: Recommendation[];
  aiAnalysisRuns?: AnalysisRun[];
  aiPipelines?: OrchestratorPipeline[];
  copierMetrics?: CopierRealtimeMetrics;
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
    text.match(/\b(MA-\d+|SUB-\d+|ORC-\d+|DLQ-\d+|FIX-\d+|SIG-\d+|NB-\d+|TRD-\d+|REC-\d+)\b/g) ?? [];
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

function getInspectionLabel(target: InspectionTarget | null | undefined): string | null {
  if (!target) return null;
  if ('id' in target && typeof target.id === 'string') return target.id;
  if ('id' in target && typeof (target as { id: unknown }).id === 'number') {
    return String((target as { id: unknown }).id);
  }
  if ('key' in target && typeof target.key === 'string') return target.key;
  if ('tradeId' in target && typeof target.tradeId === 'string') return target.tradeId;
  if ('symbol' in target && typeof target.symbol === 'string') return target.symbol;
  return target.type;
}

function renderFormattedText(text: string, isStreaming = false) {
  const lines = text.split('\n');
  return (
    <div className="space-y-1.5 text-xs leading-relaxed text-slate-200">
      {lines.map((line, i) => {
        const trimmed = line.trim();
        if (!trimmed) return <div key={i} className="h-1" />;
        if (trimmed.startsWith('### ') || trimmed.startsWith('## ')) {
          return (
            <div key={i} className="text-[11.5px] font-bold text-cyan-300 pt-1">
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
              <span className="text-cyan-400 mt-0.5">•</span>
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
      {isStreaming && (
        <span className="inline-block w-1.5 h-3.5 bg-cyan-400 ml-1 animate-pulse align-middle" />
      )}
    </div>
  );
}

export const MevoAssistantDrawer: React.FC<MevoAssistantDrawerProps> = ({
  open,
  state,
  selectedMasterId,
  inspectTarget,
  liveContext,
  minimized,
  onMinimizedChange,
  aiAgents,
  aiRecommendations,
  aiAnalysisRuns,
  aiPipelines,
  copierMetrics,
  onClose,
  onInspect,
  onSelectSubView,
  onExecuteProposedAction,
  onCopyText,
}) => {
  const [mode] = useState<MevoMode>('operator');
  const [input, setInput] = useState('');
  const [streaming, setStreaming] = useState(false);
  const [localMinimized, setLocalMinimized] = useState(false);
  const isMinimized = minimized ?? localMinimized;
  const setIsMinimized = (val: boolean) => {
    setLocalMinimized(val);
    onMinimizedChange?.(val);
  };
  const [autoSync, setAutoSync] = useState(true);
  const [detailMode, setDetailMode] = useState<'summary' | 'full'>('summary');
  const [showHistory, setShowHistory] = useState(false);
  const [historySearch, setHistorySearch] = useState('');
  const [conversations, setConversations] = useState<ConversationSummary[]>([]);
  const [activeConversationId, setActiveConversationId] = useState<string>('conv-rec-00142');
  const [attachedFile, setAttachedFile] = useState<StoredAttachment | null>(null);
  const [copiedMsgId, setCopiedMsgId] = useState<string | null>(null);
  const [editingConvId, setEditingConvId] = useState<string | null>(null);
  const [editConvTitle, setEditConvTitle] = useState('');
  const [attachmentError, setAttachmentError] = useState<string | null>(null);

  const [messages, setMessages] = useState<MevoMessage[]>([
    {
      id: 'msg-seed-1',
      role: 'user',
      timestamp: '15:40',
      text: 'Analyze the Execution discrepancy for REC-2026-00142',
    },
    {
      id: 'msg-seed-2',
      role: 'assistant',
      timestamp: '15:40',
      text: 'Investigating REC-2026-00142 (Apex Global Master Pool). Execution discrepancy of $15,660 detected between Master and Sub-Account 48. Severity Critical. Recommend verifying fills across linked accounts.',
    },
    {
      id: 'msg-seed-3',
      role: 'user',
      timestamp: '15:41',
      text: 'Check the risk drawdown approach',
    },
    {
      id: 'msg-seed-4',
      role: 'assistant',
      timestamp: '15:41',
      text: 'Risk alert on Drawdown approaching limit on Master Account 12. Technical Agent accuracy is 92.5%. Viewing status...',
    },
  ]);

  const scrollRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const composerTextareaRef = useRef<HTMLTextAreaElement>(null);
  const lastSyncedContextKeyRef = useRef<string | null>(null);

  // Compute effective live context fallback if not explicitly passed
  const effectiveContext: LiveChatContext = useMemo(() => {
    if (liveContext) return liveContext;
    return {
      key: `${state.activeSection}:${state.activeSubView}:${selectedMasterId || ''}`,
      moduleId: state.activeSection,
      moduleLabel: state.activeSection,
      subViewId: state.activeSubView,
      subViewLabel: state.activeSubView,
      focusType: selectedMasterId ? 'master' : 'module',
      focusId: selectedMasterId || undefined,
      focusTitle: selectedMasterId || state.activeSubView,
    };
  }, [liveContext, state.activeSection, state.activeSubView, selectedMasterId]);

  const liveBriefing = useMemo(
    () =>
      generateContextualBriefing(effectiveContext, state, {
        agents: aiAgents,
        recommendations: aiRecommendations,
        analysisRuns: aiAnalysisRuns,
        pipelines: aiPipelines,
        metrics: copierMetrics,
      }),
    [effectiveContext, state, aiAgents, aiRecommendations, aiAnalysisRuns, aiPipelines, copierMetrics]
  );

  // Load persistent conversation list on mount & when opened
  const refreshConversations = async () => {
    try {
      const res = await fetch('/api/mevo/conversations');
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.conversations)) {
          setConversations(data.conversations);
        }
      }
    } catch {
      // Keep existing conversations in memory if offline
    }
  };

  useEffect(() => {
    if (open) {
      setIsMinimized(false);
    }
    refreshConversations();
  }, [open]);

  // Automatic contextual chat updates whenever the active module, AI sub-tab, agent card, or REC changes
  useEffect(() => {
    if (!autoSync) return;
    if (lastSyncedContextKeyRef.current === null) {
      // Initialize baseline key on first mount; if chat is already open on non-seed context, push update
      lastSyncedContextKeyRef.current = effectiveContext.key;
      if (!open || isMinimized) return;
    } else if (lastSyncedContextKeyRef.current === effectiveContext.key) {
      return;
    } else {
      lastSyncedContextKeyRef.current = effectiveContext.key;
    }

    const label =
      effectiveContext.focusTitle &&
      effectiveContext.focusType !== 'module' &&
      effectiveContext.focusType !== 'ai-tab'
        ? `${effectiveContext.moduleLabel} › ${effectiveContext.focusTitle}`
        : `${effectiveContext.moduleLabel} › ${effectiveContext.subViewLabel}`;

    const newCtxMsg: MevoMessage = {
      id: `ctx-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      role: 'assistant',
      text: detailMode === 'full' ? liveBriefing.fullText : liveBriefing.summaryText,
      summaryText: liveBriefing.summaryText,
      fullText: liveBriefing.fullText,
      displayMode: detailMode,
      isContextUpdate: true,
      contextLabel: label,
      timestamp: new Date().toTimeString().slice(0, 5),
      contextView: effectiveContext.subViewId,
    };

    setMessages((prev) => [...prev, newCtxMsg]);
  }, [effectiveContext.key, autoSync, open, isMinimized, detailMode, liveBriefing]);

  // Load conversation messages when activeConversationId changes
  const loadConversation = async (convId: string) => {
    try {
      const res = await fetch(`/api/mevo/conversations/${convId}`);
      if (res.ok) {
        const data = await res.json();
        setActiveConversationId(convId);
        if (Array.isArray(data.messages) && data.messages.length > 0) {
          const mapped: MevoMessage[] = data.messages.map(
            (m: {
              id: string;
              role: 'user' | 'assistant' | 'error';
              text: string;
              timestamp: string;
              contextView?: string;
              toolsUsed?: string[];
              proposedActions?: ProposedCopierAction[];
              actionStates?: Record<string, ActionExecutionState>;
              attachment?: StoredAttachment;
            }) => ({
              id: m.id,
              role: m.role,
              text: m.text,
              timestamp: m.timestamp,
              contextView: m.contextView,
              toolsUsed: m.toolsUsed,
              proposedActions: m.proposedActions,
              actionStates: m.actionStates ?? {},
              attachment: m.attachment,
            })
          );
          setMessages(mapped);
        } else {
          setMessages([]);
        }
      }
    } catch {
      // retain current messages
    }
    setShowHistory(false);
  };

  // Keyboard shortcut: Escape to close
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (showHistory) {
          setShowHistory(false);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, showHistory, onClose]);

  // Auto-scroll to bottom of conversation
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, streaming]);

  // Resolved active context
  const activeMaster = useMemo(() => {
    if (!selectedMasterId) return null;
    return state.masterAccounts.find((m) => m.id === selectedMasterId) || null;
  }, [selectedMasterId, state.masterAccounts]);

  // File Upload Handler
  const handleSelectFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    setAttachmentError(null);
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      setAttachmentError('Attachment exceeds 5MB limit. Please upload a smaller file.');
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onload = async () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      try {
        const res = await fetch('/api/mevo/upload', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: file.name,
            size: file.size,
            type: file.type || 'text/plain',
            content,
          }),
        });
        const data = await res.json();
        if (!res.ok || !data.ok) {
          setAttachmentError(data.error || 'Document validation failed.');
          return;
        }
        setAttachedFile({
          name: data.name || file.name,
          size: data.size || file.size,
          type: data.type || file.type || 'text/plain',
          contentSnippet: data.snippet || content.slice(0, 1000),
          content,
        });
      } catch {
        // Fallback to local buffer if upload validation endpoint is unreachable
        setAttachedFile({
          name: file.name,
          size: file.size,
          type: file.type || 'text/plain',
          contentSnippet: content.slice(0, 1000),
          content,
        });
      }
    };
    reader.onerror = () => {
      setAttachmentError('Failed to read file content.');
    };
    reader.readAsText(file);
  };

  const handleClearAttachment = () => {
    setAttachedFile(null);
    setAttachmentError(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  // Create New Conversation Session
  const handleCreateNewChat = async () => {
    try {
      const res = await fetch('/api/mevo/conversations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: selectedMasterId
            ? `Investigation: ${selectedMasterId}`
            : 'New Copier Investigation',
          activeAccount: selectedMasterId || undefined,
          activeSection: state.activeSection,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setActiveConversationId(data.conversation.id);
        setMessages([]);
        await refreshConversations();
      }
    } catch {
      setActiveConversationId(`conv-local-${Date.now()}`);
      setMessages([]);
    }
    setShowHistory(false);
    setInput('');
    handleClearAttachment();
    composerTextareaRef.current?.focus();
  };

  // Rename Conversation Session
  const handleSaveRename = async (convId: string) => {
    if (!editConvTitle.trim()) {
      setEditingConvId(null);
      return;
    }
    try {
      await fetch(`/api/mevo/conversations/${convId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: editConvTitle.trim() }),
      });
      await refreshConversations();
    } catch {
      // ignore
    }
    setEditingConvId(null);
    setEditConvTitle('');
  };

  // Delete Conversation Session
  const handleDeleteConversation = async (convId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await fetch(`/api/mevo/conversations/${convId}`, { method: 'DELETE' });
      await refreshConversations();
      if (activeConversationId === convId) {
        handleCreateNewChat();
      }
    } catch {
      // ignore
    }
  };

  // Abort Current Streaming Generation
  const handleStopStreaming = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setStreaming(false);
  };

  // Send Query via SSE Streaming or Fallback
  const sendQuery = async (promptText: string) => {
    const trimmed = promptText.trim();
    if ((!trimmed && !attachedFile) || streaming) return;

    const userMsgId = `usr-${Date.now()}`;
    const userMsg: MevoMessage = {
      id: userMsgId,
      role: 'user',
      text: trimmed,
      timestamp: new Date().toTimeString().slice(0, 5),
      contextView: state.activeSubView,
      attachment: attachedFile || undefined,
    };

    const assistantMsgId = `mevo-${Date.now()}`;
    const initialAssistantMsg: MevoMessage = {
      id: assistantMsgId,
      role: 'assistant',
      text: '',
      timestamp: new Date().toTimeString().slice(0, 5),
      streaming: true,
      contextView: state.activeSubView,
    };

    setMessages((prev) => [...prev, userMsg, initialAssistantMsg]);
    setInput('');
    const currentAttachment = attachedFile;
    handleClearAttachment();
    setStreaming(true);

    const abortCtrl = new AbortController();
    abortControllerRef.current = abortCtrl;

    const historyPayload = messages.slice(-6).map((m) => ({
      role: m.role,
      text: m.text,
    }));

    const telemetryPayload = {
      globalCopying: state.globalCopying,
      emergencyHalted: state.emergencyHalted,
      latency: state.latency,
      cpu: state.cpu,
      ram: state.ram,
      activeSubView: state.activeSubView,
      activeSection: state.activeSection,
      selectedMasterId: selectedMasterId || undefined,
      selectedSubId:
        inspectTarget?.type === 'sub-account' ? inspectTarget.id : undefined,
      inspectTarget: inspectTarget || undefined,
      liveContext: {
        moduleId: effectiveContext.moduleId,
        moduleLabel: effectiveContext.moduleLabel,
        subViewId: effectiveContext.subViewId,
        subViewLabel: effectiveContext.subViewLabel,
        focusType: effectiveContext.focusType,
        focusId: effectiveContext.focusId,
        focusTitle: effectiveContext.focusTitle,
      },
      aiPlatformSummary: {
        agents: aiAgents,
        recommendations: aiRecommendations,
        metrics: copierMetrics,
      },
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
    };

    try {
      const res = await fetch('/api/mevo/stream', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          conversationId: activeConversationId,
          message: trimmed,
          mode,
          history: historyPayload,
          telemetry: telemetryPayload,
          attachedDocument: currentAttachment || undefined,
        }),
        signal: abortCtrl.signal,
      });

      if (!res.ok) {
        throw new Error(`MEVO streaming error: ${res.statusText}`);
      }

      if (!res.body) {
        throw new Error('ReadableStream not supported by response');
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let accumulatedText = '';
      let proposedActions: ProposedCopierAction[] = [];
      let toolsUsed: string[] = [];

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            const dataStr = line.slice(6).trim();
            if (!dataStr) continue;

            try {
              const event = JSON.parse(dataStr);
              if (event.type === 'chunk' && event.text) {
                accumulatedText += event.text;
                setMessages((prev) =>
                  prev.map((m) =>
                    m.id === assistantMsgId
                      ? { ...m, text: accumulatedText, streaming: true }
                      : m
                  )
                );
              } else if (event.type === 'done') {
                if (Array.isArray(event.proposedActions)) {
                  proposedActions = event.proposedActions;
                }
                if (Array.isArray(event.toolsUsed)) {
                  toolsUsed = event.toolsUsed;
                }
              }
            } catch {
              // ignore parse errors for partial chunks
            }
          }
        }
      }

      // Initialize action states for proposed actions
      const initialActionStates: Record<string, ActionExecutionState> = {};
      for (const act of proposedActions) {
        initialActionStates[act.id] = { status: 'pending' };
      }

      setMessages((prev) =>
        prev.map((m) =>
          m.id === assistantMsgId
            ? {
                ...m,
                text: accumulatedText || 'Analysis complete.',
                streaming: false,
                proposedActions,
                actionStates: initialActionStates,
                toolsUsed,
              }
            : m
        )
      );
      refreshConversations();
    } catch (err: unknown) {
      if (err instanceof Error && err.name === 'AbortError') {
        // Generation stopped by user
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantMsgId
              ? {
                  ...m,
                  text: (m.text || '') + ' [Generation stopped by operator]',
                  streaming: false,
                }
              : m
          )
        );
      } else {
        const msg =
          err instanceof Error ? err.message : 'Unable to stream MEVO Intelligence response.';
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantMsgId
              ? {
                  ...m,
                  role: 'error',
                  text: msg,
                  streaming: false,
                }
              : m
          )
        );
      }
    } finally {
      setStreaming(false);
      abortControllerRef.current = null;
    }
  };

  // Authoritative Action Approval & Execution
  const handleConfirmAction = async (msgId: string, action: ProposedCopierAction) => {
    // 1. Mark as executing in UI
    setMessages((prev) =>
      prev.map((m) =>
        m.id === msgId
          ? {
              ...m,
              actionStates: {
                ...(m.actionStates ?? {}),
                [action.id]: { status: 'executing' },
              },
            }
          : m
      )
    );

    try {
      // 2. Call backend authoritative action execution endpoint
      const res = await fetch('/api/mevo/actions/execute', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action,
          operatorRole: 'Chief Risk Officer',
          conversationId: activeConversationId,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Backend action authorization failed.');
      }

      // 3. Trigger in-memory copier updates
      onExecuteProposedAction(action);

      // 4. Update UI to confirmed state with audit ticket
      setMessages((prev) =>
        prev.map((m) =>
          m.id === msgId
            ? {
                ...m,
                actionStates: {
                  ...(m.actionStates ?? {}),
                  [action.id]: {
                    status: 'executed',
                    ticketId: data.executionTicketId || `ACT-ACK-${Date.now()}`,
                    executedAt: data.executedAt || new Date().toISOString(),
                  },
                },
              }
            : m
        )
      );
    } catch (err: unknown) {
      const errorMsg =
        err instanceof Error ? err.message : 'Execution failed during deterministic checks.';
      setMessages((prev) =>
        prev.map((m) =>
          m.id === msgId
            ? {
                ...m,
                actionStates: {
                  ...(m.actionStates ?? {}),
                  [action.id]: { status: 'pending', error: errorMsg },
                },
              }
            : m
        )
      );
    }
  };

  const handleDismissAction = (msgId: string, actionId: string) => {
    setMessages((prev) =>
      prev.map((m) =>
        m.id === msgId
          ? {
              ...m,
              actionStates: {
                ...(m.actionStates ?? {}),
                [actionId]: { status: 'dismissed' },
              },
            }
          : m
      )
    );
  };

  const handleCopyMessage = (msgId: string, text: string) => {
    onCopyText(text);
    setCopiedMsgId(msgId);
    setTimeout(() => setCopiedMsgId(null), 2000);
  };

  const handleRegenerateMessage = (msgIndex: number) => {
    if (streaming) return;
    // Find nearest preceding user prompt
    for (let i = msgIndex - 1; i >= 0; i--) {
      if (messages[i].role === 'user') {
        sendQuery(messages[i].text);
        return;
      }
    }
  };

  const handleSwitchHeaderDetailMode = (nextMode: 'summary' | 'full') => {
    setDetailMode(nextMode);
    setMessages((prev) => {
      // Update the most recent context update message immediately so user sees the switch
      const idx = [...prev].reverse().findIndex((m) => m.isContextUpdate);
      if (idx === -1) return prev;
      const targetIdx = prev.length - 1 - idx;
      return prev.map((m, i) =>
        i === targetIdx
          ? {
              ...m,
              displayMode: nextMode,
              text: (nextMode === 'full' ? m.fullText : m.summaryText) ?? m.text,
            }
          : m
      );
    });
  };

  const handleToggleMessageDetailMode = (msgId: string, nextMode: 'summary' | 'full') => {
    setMessages((prev) =>
      prev.map((m) =>
        m.id === msgId
          ? {
              ...m,
              displayMode: nextMode,
              text: (nextMode === 'full' ? m.fullText : m.summaryText) ?? m.text,
            }
          : m
      )
    );
  };

  const QUICK_ACTION_CHIPS = liveBriefing.quickPrompts;

  const filteredConversations = useMemo(() => {
    if (!historySearch.trim()) return conversations;
    const q = historySearch.toLowerCase();
    return conversations.filter(
      (c) =>
        c.title.toLowerCase().includes(q) ||
        (c.activeAccount && c.activeAccount.toLowerCase().includes(q))
    );
  }, [conversations, historySearch]);

  const activeContextLabel =
    effectiveContext.focusTitle &&
    effectiveContext.focusType !== 'module' &&
    effectiveContext.focusType !== 'ai-tab'
      ? `${effectiveContext.moduleLabel} › ${effectiveContext.focusTitle}`
      : `${effectiveContext.moduleLabel} › ${effectiveContext.subViewLabel}`;

  return (
    <>
      {/* Mobile Backdrop Overlay */}
      {open && !isMinimized && (
        <div
          className="fixed inset-0 bg-black/60 backdrop-blur-xs z-30 transition-opacity duration-300 lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      {/* Minimized Dock Pill */}
      {open && isMinimized && (
        <div
          onClick={() => setIsMinimized(false)}
          className="fixed bottom-4 right-4 z-40 bg-[#0b1120] border border-cyan-500/60 shadow-[0_0_20px_rgba(6,182,212,0.3)] rounded-xl px-4 py-2.5 flex items-center gap-3 cursor-pointer hover:bg-[#10192e] transition-all"
          title="Restore MEVO AI Chat"
        >
          <div className="w-7 h-7 rounded-lg bg-gradient-to-tr from-cyan-500 to-blue-600 flex items-center justify-center text-white shadow-md shadow-cyan-500/30">
            <Sparkles className="w-3.5 h-3.5" />
          </div>
          <div className="text-left">
            <div className="text-xs font-bold text-white flex items-center gap-1.5">
              MEVO AI Chat
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            </div>
            <div className="text-[10px] text-cyan-300">Click to expand panel</div>
          </div>
        </div>
      )}

      {/* Main Viewport Fixed Drawer — Aligned beside workspace on desktop without overlapping modules */}
      <aside
        className={`fixed inset-y-0 right-0 z-40 lg:z-30 w-full sm:w-[420px] lg:w-[390px] xl:w-[420px] max-w-[100vw] h-full flex flex-col p-2 sm:p-2.5 lg:pl-1.5 pointer-events-auto transform transition-transform duration-300 ease-in-out ${
          open && !isMinimized ? 'translate-x-0' : 'translate-x-full pointer-events-none'
        }`}
        role="dialog"
        aria-modal="true"
        aria-label="MEVO AI Chat Side Panel"
      >
        {/* Outer Card with cyan glowing border matching reference image */}
        <div className="bg-[#0b1120] border border-cyan-500/50 shadow-[0_0_25px_rgba(6,182,212,0.22)] rounded-2xl flex flex-col h-full overflow-hidden">
          {/* Top Header */}
          <div className="px-4 py-3 border-b border-[#1c2942] bg-[#0c1424] flex items-center justify-between gap-3 shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-cyan-500 to-blue-600 flex items-center justify-center text-white shadow-md shadow-cyan-500/25 shrink-0">
                <Sparkles className="w-4 h-4 fill-current" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-bold text-white tracking-wide truncate">
                  MEVO AI Chat
                </div>
                <div className="text-[10px] text-slate-400 flex items-center gap-1.5 font-mono-num">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  <span>Connected | Live</span>
                </div>
              </div>
            </div>

            {/* Window Action Controls */}
            <div className="flex items-center gap-1.5 text-slate-400">
              <button
                type="button"
                onClick={() => setShowHistory(!showHistory)}
                title="Conversation History"
                className={`p-1.5 rounded-md cursor-pointer transition-colors ${
                  showHistory
                    ? 'bg-cyan-500/20 text-cyan-300'
                    : 'hover:text-cyan-300 hover:bg-[#141e33]'
                }`}
              >
                <History className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={handleCreateNewChat}
                title="New Conversation"
                className="p-1.5 rounded-md hover:text-cyan-300 hover:bg-[#141e33] cursor-pointer transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onSelectSubView('ai-agent-platform', 'ai-chat')}
                title="Open full-page Agent Chat"
                className="p-1.5 rounded-md hover:text-cyan-300 hover:bg-[#141e33] cursor-pointer transition-colors"
              >
                <ExternalLink className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setIsMinimized(true)}
                title="Minimize panel"
                className="p-1.5 rounded-md hover:text-cyan-300 hover:bg-[#141e33] cursor-pointer transition-colors"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close AI Chat"
                title="Close chat"
                className="p-1.5 rounded-md hover:text-rose-400 hover:bg-rose-500/10 cursor-pointer transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Live Context Header + Auto-Sync & Summary/Full Mode Toggles */}
          <div className="px-3 py-2 border-b border-[#1c2942]/80 bg-[#090f1e] space-y-1.5 shrink-0">
            <div className="flex items-center justify-between gap-2 text-[10px] text-slate-400">
              <div className="flex items-center gap-1.5 min-w-0">
                <Pin className="w-3 h-3 text-cyan-400 shrink-0" />
                <span className="font-semibold text-slate-300 shrink-0">Live View:</span>
                <span
                  title={activeContextLabel}
                  className="px-1.5 py-0.5 rounded bg-cyan-500/15 border border-cyan-500/30 text-cyan-300 font-mono-num truncate"
                >
                  {activeContextLabel}
                </span>
              </div>

              <button
                type="button"
                onClick={() => setAutoSync((v) => !v)}
                title="Automatically append live AI updates when switching modules, tabs, agents, or recommendations"
                className={`px-2 py-0.5 rounded-md border text-[9.5px] font-semibold flex items-center gap-1 shrink-0 cursor-pointer transition-colors ${
                  autoSync
                    ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                    : 'bg-slate-800/70 border-slate-700 text-slate-400 hover:text-slate-200'
                }`}
              >
                <Radio className={`w-2.5 h-2.5 ${autoSync ? 'animate-pulse text-emerald-400' : ''}`} />
                <span>Auto-Sync {autoSync ? 'ON' : 'OFF'}</span>
              </button>
            </div>

            {/* Segmented Mode Toggle: Summary vs Explain in Full */}
            <div className="flex items-center justify-between gap-2 text-[10px]">
              <span className="text-slate-500 font-mono-num">
                Latency: <strong className="text-slate-300">{state.latency.toFixed(2)}ms</strong>
              </span>
              <div
                className="inline-flex items-center rounded-lg bg-[#0d1526] border border-[#1d2b45] p-0.5"
                role="group"
                aria-label="Context Explanation Mode"
              >
                <button
                  type="button"
                  onClick={() => handleSwitchHeaderDetailMode('summary')}
                  className={`px-2 py-0.5 rounded-md text-[10px] font-semibold flex items-center gap-1 cursor-pointer transition-all ${
                    detailMode === 'summary'
                      ? 'bg-cyan-500/25 text-cyan-200 border border-cyan-500/40 shadow-xs'
                      : 'text-slate-400 hover:text-white border border-transparent'
                  }`}
                >
                  <SummaryIcon className="w-2.5 h-2.5" />
                  <span>Summary</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleSwitchHeaderDetailMode('full')}
                  className={`px-2 py-0.5 rounded-md text-[10px] font-semibold flex items-center gap-1 cursor-pointer transition-all ${
                    detailMode === 'full'
                      ? 'bg-blue-500/25 text-blue-200 border border-blue-500/40 shadow-xs'
                      : 'text-slate-400 hover:text-white border border-transparent'
                  }`}
                >
                  <BookOpen className="w-2.5 h-2.5" />
                  <span>Explain in Full</span>
                </button>
              </div>
            </div>
          </div>

          {/* Conversation History Drawer (Overlay View) */}
          {showHistory ? (
            <div className="flex-1 flex flex-col bg-[#090e1c] p-3 overflow-hidden">
              <div className="flex items-center justify-between gap-2 mb-3 shrink-0">
                <div className="text-xs font-bold text-white flex items-center gap-2">
                  <History className="w-4 h-4 text-cyan-400" />
                  <span>Conversation History</span>
                </div>
                <button
                  type="button"
                  onClick={() => setShowHistory(false)}
                  className="text-xs text-slate-400 hover:text-white p-1"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Search History */}
              <div className="relative mb-3 shrink-0">
                <Search className="w-3.5 h-3.5 absolute left-2.5 top-2.5 text-slate-500" />
                <input
                  type="text"
                  value={historySearch}
                  onChange={(e) => setHistorySearch(e.target.value)}
                  placeholder="Search past sessions..."
                  className="w-full bg-[#101728] border border-[#1e293b] rounded-lg pl-8 pr-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500/50"
                />
              </div>

              {/* History List */}
              <div className="flex-1 overflow-y-auto space-y-1.5 pr-1">
                {filteredConversations.length === 0 ? (
                  <div className="text-center py-8 text-xs text-slate-500">
                    No matching conversations found.
                  </div>
                ) : (
                  filteredConversations.map((conv) => {
                    const isActive = conv.id === activeConversationId;
                    const isEditing = editingConvId === conv.id;

                    return (
                      <div
                        key={conv.id}
                        onClick={() => !isEditing && loadConversation(conv.id)}
                        className={`group p-2.5 rounded-xl border text-left cursor-pointer transition-all ${
                          isActive
                            ? 'bg-[#121c32] border-cyan-500/50 shadow-sm'
                            : 'bg-[#0e1526]/70 border-[#1c2942]/60 hover:bg-[#131d33] hover:border-[#2a3c5d]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          {isEditing ? (
                            <form
                              onSubmit={(e) => {
                                e.preventDefault();
                                handleSaveRename(conv.id);
                              }}
                              onClick={(e) => e.stopPropagation()}
                              className="flex items-center gap-1 flex-1"
                            >
                              <input
                                type="text"
                                value={editConvTitle}
                                onChange={(e) => setEditConvTitle(e.target.value)}
                                autoFocus
                                className="w-full bg-[#182338] border border-cyan-500/60 rounded px-1.5 py-0.5 text-xs text-white"
                              />
                              <button
                                type="submit"
                                className="px-1.5 py-0.5 rounded bg-cyan-600 text-white text-[10px]"
                              >
                                Save
                              </button>
                            </form>
                          ) : (
                            <div className="font-semibold text-xs text-slate-200 truncate flex-1">
                              {conv.title}
                            </div>
                          )}

                          <div className="flex items-center gap-1 opacity-80 group-hover:opacity-100 shrink-0">
                            {!isEditing && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setEditingConvId(conv.id);
                                  setEditConvTitle(conv.title);
                                }}
                                title="Rename"
                                className="p-1 hover:text-cyan-300 text-slate-400"
                              >
                                <Edit2 className="w-3 h-3" />
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={(e) => handleDeleteConversation(conv.id, e)}
                              title="Delete"
                              className="p-1 hover:text-rose-400 text-slate-400"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        </div>

                        <div className="mt-1 flex items-center justify-between text-[10px] text-slate-400">
                          <span className="flex items-center gap-1 font-mono-num">
                            <Clock className="w-2.5 h-2.5" />
                            {new Date(conv.updatedAt).toLocaleDateString([], {
                              month: 'short',
                              day: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                          <div className="flex items-center gap-1.5">
                            {conv.activeAccount && (
                              <span className="px-1.5 py-0.2 rounded bg-cyan-500/20 text-cyan-300 font-mono-num font-semibold text-[9.5px]">
                                {conv.activeAccount}
                              </span>
                            )}
                            <span className="px-1.5 py-0.2 rounded bg-slate-800 text-slate-400 text-[9.5px]">
                              {conv.messageCount} msgs
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              <div className="pt-2 border-t border-[#1c2942] mt-2 shrink-0">
                <button
                  type="button"
                  onClick={handleCreateNewChat}
                  className="w-full py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-semibold text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Start New Conversation</span>
                </button>
              </div>
            </div>
          ) : (
            <>
              {/* Conversation Stream */}
              <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-4">
                {messages.length === 0 && (
                  <div className="text-center py-12 px-4 space-y-3">
                    <div className="w-12 h-12 rounded-2xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-400 mx-auto">
                      <Sparkles className="w-6 h-6" />
                    </div>
                    <div className="space-y-1">
                      <h4 className="text-sm font-bold text-white">MEVO Intelligence Active</h4>
                      <p className="text-xs text-slate-400 max-w-[280px] mx-auto">
                        Ask questions about execution slippage, linked accounts, active risk
                        limits, or trigger automated remediation workflows.
                      </p>
                    </div>
                  </div>
                )}

                {messages.map((msg, msgIndex) => {
                  const isUser = msg.role === 'user';
                  const isError = msg.role === 'error';
                  const entityRefs =
                    !isUser && !isError ? extractEntityRefs(msg.text, state) : [];

                  return (
                    <div key={msg.id} className="space-y-1.5 text-xs">
                      {/* Speaker Header with Avatar Badge */}
                      <div className="flex items-center gap-2">
                        {isUser ? (
                          <>
                            <div className="w-5 h-5 rounded-full bg-slate-700 border border-slate-600 flex items-center justify-center text-[9px] font-bold text-slate-200">
                              AD
                            </div>
                            <span className="text-[11px] font-bold text-slate-300">Admin</span>
                          </>
                        ) : (
                          <>
                            <div className="w-5 h-5 rounded-full bg-cyan-950/80 border border-cyan-500/50 flex items-center justify-center text-cyan-400 shadow-sm shadow-cyan-500/30">
                              <Bot className="w-3 h-3" />
                            </div>
                            <span className="text-[11px] font-bold text-cyan-300 flex items-center gap-1.5">
                              AI Assistant
                              {msg.streaming && (
                                <span className="text-[9.5px] font-normal text-cyan-400/80 animate-pulse">
                                  generating...
                                </span>
                              )}
                            </span>
                          </>
                        )}
                        <span className="text-[10px] text-slate-400 font-mono-num ml-auto">
                          {msg.timestamp}
                        </span>
                      </div>

                      {/* Message Bubble */}
                      <div
                        className={`rounded-xl p-3 text-xs leading-relaxed relative group ${
                          isUser
                            ? 'bg-[#182338] border border-[#243452] text-slate-100'
                            : isError
                              ? 'bg-rose-950/30 border border-rose-500/40 text-rose-200'
                              : 'bg-[#0f172a]/60 border border-[#1e293b]/70 text-slate-200'
                        }`}
                      >
                        {/* Auto-Context Module Update Badge */}
                        {msg.isContextUpdate && msg.contextLabel && (
                          <div className="mb-2 pb-1.5 border-b border-cyan-500/20 flex items-center justify-between gap-2 text-[10px]">
                            <span className="px-1.5 py-0.5 rounded bg-cyan-500/15 border border-cyan-500/30 text-cyan-300 font-mono-num font-semibold truncate">
                              Live Context • {msg.contextLabel}
                            </span>
                            <span className="text-[9.5px] text-slate-400 uppercase tracking-wider shrink-0">
                              {msg.displayMode === 'full' ? 'Full' : 'Summary'}
                            </span>
                          </div>
                        )}

                        {/* Attached File Preview if User Message */}
                        {msg.attachment && (
                          <div className="mb-2 pb-2 border-b border-[#243452] flex items-center gap-2 text-[10.5px] text-cyan-300">
                            <FileText className="w-3.5 h-3.5 shrink-0 text-cyan-400" />
                            <span className="font-semibold truncate">{msg.attachment.name}</span>
                            <span className="text-[9.5px] text-slate-400 font-mono-num shrink-0">
                              ({(msg.attachment.size / 1024).toFixed(1)} KB)
                            </span>
                          </div>
                        )}

                        {/* Content */}
                        {isUser ? (
                          <p className="whitespace-pre-wrap">{msg.text}</p>
                        ) : (
                          renderFormattedText(msg.text, msg.streaming)
                        )}

                        {/* Per-message Summary vs Explain in Full Inline Toggle */}
                        {msg.isContextUpdate && msg.summaryText && msg.fullText && (
                          <div className="mt-2.5 pt-2 border-t border-[#1e293b]/80 flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleToggleMessageDetailMode(msg.id, 'summary')}
                              className={`px-2 py-1 rounded-md text-[10px] font-semibold cursor-pointer transition-colors ${
                                msg.displayMode !== 'full'
                                  ? 'bg-cyan-500/20 border border-cyan-500/40 text-cyan-200'
                                  : 'bg-[#10192d] border border-[#1e2d4a] text-slate-400 hover:text-white'
                              }`}
                            >
                              Concise Summary
                            </button>
                            <button
                              type="button"
                              onClick={() => handleToggleMessageDetailMode(msg.id, 'full')}
                              className={`px-2 py-1 rounded-md text-[10px] font-semibold cursor-pointer transition-colors ${
                                msg.displayMode === 'full'
                                  ? 'bg-blue-500/20 border border-blue-500/40 text-blue-200'
                                  : 'bg-[#10192d] border border-[#1e2d4a] text-slate-400 hover:text-white'
                              }`}
                            >
                              Explain in Full
                            </button>
                          </div>
                        )}

                        {/* Tools Used Badge */}
                        {msg.toolsUsed && msg.toolsUsed.length > 0 && (
                          <div className="mt-2 pt-1.5 border-t border-[#1e293b]/60 flex flex-wrap items-center gap-1 text-[9.5px] text-slate-400">
                            <span className="font-mono-num text-cyan-400/80">Tools:</span>
                            {msg.toolsUsed.map((tool, idx) => (
                              <span
                                key={idx}
                                className="px-1.5 py-0.5 rounded bg-[#131d31] border border-[#1e2d4a] text-slate-300 font-mono-num"
                              >
                                {tool}
                              </span>
                            ))}
                          </div>
                        )}

                        {/* Clickable Entity References */}
                        {entityRefs.length > 0 && (
                          <div className="mt-2.5 pt-2 border-t border-[#1e293b] flex flex-wrap items-center gap-1.5">
                            <span className="text-[10px] text-slate-400 font-semibold">Inspect:</span>
                            {entityRefs.map((ref) => (
                              <button
                                key={ref.label}
                                type="button"
                                onClick={() => onInspect(ref.target)}
                                className="px-2 py-0.5 rounded bg-[#131d31] hover:bg-cyan-500/20 border border-cyan-500/30 text-[10px] font-mono-num text-cyan-300 font-semibold cursor-pointer transition-colors"
                              >
                                {ref.label} →
                              </button>
                            ))}
                          </div>
                        )}

                        {/* Proposed Operational Actions (Approval-Gated) */}
                        {msg.proposedActions && msg.proposedActions.length > 0 && (
                          <div className="mt-3 space-y-2 pt-2 border-t border-[#1e293b]">
                            <div className="text-[10.5px] font-bold text-amber-300 flex items-center gap-1.5">
                              <ShieldAlert className="w-3.5 h-3.5" />
                              Operational Action Proposed (Approval Required):
                            </div>
                            {msg.proposedActions.map((act) => {
                              const actState = msg.actionStates?.[act.id] ?? { status: 'pending' };
                              return (
                                <div
                                  key={act.id}
                                  className="rounded-lg bg-[#070b14] border border-amber-500/30 p-2.5 space-y-2 shadow-inner"
                                >
                                  <div className="flex items-start justify-between gap-2">
                                    <span className="font-semibold text-white text-[11px]">
                                      {act.title}
                                    </span>
                                    <span
                                      className={`text-[9px] font-bold px-1.5 py-0.5 rounded font-mono-num uppercase ${
                                        act.severity === 'critical'
                                          ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                                          : 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                                      }`}
                                    >
                                      {act.severity}
                                    </span>
                                  </div>
                                  <p className="text-[10.5px] text-slate-400">{act.rationale}</p>
                                  <div className="text-[9.5px] font-mono-num text-slate-400 bg-[#0d1424] p-1.5 rounded border border-[#1e293b]">
                                    Guard: {act.deterministicCheck}
                                  </div>

                                  {actState.error && (
                                    <div className="text-[10px] text-rose-300 bg-rose-950/40 border border-rose-500/40 rounded px-2 py-1">
                                      Action Guard: {actState.error}
                                    </div>
                                  )}

                                  {actState.status === 'pending' ? (
                                    <div className="flex gap-2 pt-1">
                                      <button
                                        type="button"
                                        onClick={() => handleConfirmAction(msg.id, act)}
                                        className="flex-1 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-[10.5px] cursor-pointer transition-colors flex items-center justify-center gap-1.5 shadow-sm"
                                      >
                                        <ShieldCheck className="w-3.5 h-3.5" />
                                        Approve &amp; Execute
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => handleDismissAction(msg.id, act.id)}
                                        className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 text-[10.5px] cursor-pointer"
                                      >
                                        Dismiss
                                      </button>
                                    </div>
                                  ) : actState.status === 'executing' ? (
                                    <div className="flex items-center gap-2 py-1 text-cyan-300 text-[10.5px] font-semibold">
                                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                      <span>Authorizing &amp; Executing in Copier Engine...</span>
                                    </div>
                                  ) : actState.status === 'executed' ? (
                                    <div className="space-y-1 pt-1">
                                      <div className="text-[10.5px] font-semibold text-emerald-400 flex items-center gap-1.5">
                                        <CheckCircle2 className="w-3.5 h-3.5" />
                                        <span>Execution Confirmed</span>
                                      </div>
                                      {actState.ticketId && (
                                        <div className="text-[9.5px] font-mono-num text-slate-400 flex items-center gap-1">
                                          <span>Audit Ticket:</span>
                                          <span className="text-cyan-300 font-semibold">
                                            {actState.ticketId}
                                          </span>
                                        </div>
                                      )}
                                    </div>
                                  ) : (
                                    <div className="text-[10px] text-slate-400 italic">
                                      Action dismissed by operator.
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        )}

                        {/* Hover Quick Actions (Copy / Regenerate) */}
                        {!isUser && !msg.streaming && (
                          <div className="absolute right-2 top-2 opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1">
                            {msgIndex > 0 && (
                              <button
                                type="button"
                                onClick={() => handleRegenerateMessage(msgIndex)}
                                title="Regenerate response"
                                className="p-1 rounded bg-[#101726] border border-[#233554] text-slate-400 hover:text-cyan-300 text-[10px] cursor-pointer"
                              >
                                <RotateCcw className="w-3 h-3" />
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => handleCopyMessage(msg.id, msg.text)}
                              title="Copy text"
                              className="p-1 rounded bg-[#101726] border border-[#233554] text-slate-400 hover:text-cyan-300 text-[10px] cursor-pointer"
                            >
                              {copiedMsgId === msg.id ? (
                                <Check className="w-3 h-3 text-emerald-400" />
                              ) : (
                                <Copy className="w-3 h-3" />
                              )}
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Quick Action Prompt Chips */}
              <div className="px-3 py-2 border-t border-[#1c2942] bg-[#0c1424] flex items-center gap-1.5 overflow-x-auto text-[11px] shrink-0">
                {QUICK_ACTION_CHIPS.map((chip, i) => (
                  <button
                    key={i}
                    type="button"
                    disabled={streaming}
                    onClick={() => sendQuery(chip.prompt)}
                    className="px-2.5 py-1 rounded-lg bg-[#141e33] hover:bg-[#1b2945] active:scale-95 disabled:opacity-40 border border-[#233554] text-slate-300 hover:text-white flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-all text-[10.5px]"
                  >
                    <span>{chip.label}</span>
                    {chip.badge && (
                      <span className={`px-1 py-0.2 rounded text-[9px] ${chip.badgeColor}`}>
                        {chip.badge}
                      </span>
                    )}
                  </button>
                ))}
              </div>

              {/* Message Composer Area */}
              <div className="p-3 border-t border-[#1c2942] bg-[#0a0f1d] shrink-0 space-y-2">
                {/* File Attachment Chip */}
                {attachedFile && (
                  <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-[#121c32] border border-cyan-500/40 text-xs">
                    <div className="flex items-center gap-2 min-w-0">
                      <FileText className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                      <span className="text-white font-medium truncate text-[11px]">
                        {attachedFile.name}
                      </span>
                      <span className="text-[10px] text-slate-400 font-mono-num shrink-0">
                        ({(attachedFile.size / 1024).toFixed(1)} KB)
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={handleClearAttachment}
                      className="p-0.5 rounded hover:bg-slate-800 text-slate-400 hover:text-white"
                      title="Remove attachment"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}

                {/* Attachment Error Notice */}
                {attachmentError && (
                  <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-rose-950/40 border border-rose-500/40 text-[10.5px] text-rose-300">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0 text-rose-400" />
                    <span>{attachmentError}</span>
                  </div>
                )}

                {/* Hidden File Input */}
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleSelectFile}
                  accept=".csv,.json,.txt,.log,.pdf"
                  className="hidden"
                />

                {/* Input and Action Controls */}
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    sendQuery(input);
                  }}
                  className="flex items-end gap-2"
                >
                  {/* Attach Button */}
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    title="Attach file (CSV, JSON, TXT, LOG, PDF up to 5MB)"
                    disabled={streaming}
                    className="p-2.5 rounded-xl bg-[#101728] hover:bg-[#182338] border border-[#1e293b] hover:border-cyan-500/50 text-slate-400 hover:text-cyan-300 transition-colors cursor-pointer shrink-0 disabled:opacity-40"
                  >
                    <Paperclip className="w-4 h-4" />
                  </button>

                  {/* Multiline Composer Textarea */}
                  <textarea
                    ref={composerTextareaRef}
                    rows={1}
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        sendQuery(input);
                      }
                    }}
                    placeholder="Message MEVO AI... (Enter to send, Shift+Enter for newline)"
                    className="flex-1 bg-[#101728] border border-[#1e293b] rounded-xl px-3.5 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500/60 resize-none max-h-28 overflow-y-auto"
                  />

                  {/* Send / Stop Generation Button */}
                  {streaming ? (
                    <button
                      type="button"
                      onClick={handleStopStreaming}
                      title="Stop generation"
                      className="w-9 h-9 rounded-xl bg-rose-600 hover:bg-rose-500 active:scale-95 text-white font-bold cursor-pointer shrink-0 transition-all shadow-md shadow-rose-600/30 flex items-center justify-center"
                    >
                      <Square className="w-3.5 h-3.5 fill-current" />
                    </button>
                  ) : (
                    <button
                      type="submit"
                      disabled={!input.trim() && !attachedFile}
                      title="Send message"
                      className="w-9 h-9 rounded-xl bg-cyan-500 hover:bg-cyan-400 active:scale-95 disabled:opacity-40 text-slate-950 font-bold cursor-pointer shrink-0 transition-all shadow-md shadow-cyan-500/30 flex items-center justify-center"
                    >
                      <Send className="w-4 h-4 text-slate-950" />
                    </button>
                  )}
                </form>
              </div>
            </>
          )}
        </div>
      </aside>
    </>
  );
};
