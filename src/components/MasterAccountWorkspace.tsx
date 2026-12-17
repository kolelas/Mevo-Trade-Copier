import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  ArrowUpRight,
  BarChart3,
  Bot,
  Calculator,
  Check,
  CheckCircle2,
  Clock,
  Cpu,
  Download,
  FileText,
  History,
  Layers,
  Lock,
  Pause,
  Pencil,
  Play,
  Plus,
  RefreshCw,
  Search,
  Send,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Trash2,
  TrendingUp,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import type { AppState, ChartSymbol, MasterAccount, PoolStatus } from '../types/copier';
import type { InspectionTarget } from './InspectionDrawer';
import { TerminalPositionsOrders } from './TerminalPositionsOrders';
import { ANALYTICS_TRADES, formatSignedCurrency } from '../data/performanceAnalytics';
import {
  MASTER_CAPITAL_EVENTS,
  MASTER_CONNECTIVITY_LOGS,
  MASTER_ORDERS,
  MASTER_POSITIONS,
  MASTER_RISK_EVENTS,
  computeAllocationPreview,
  hydrateMasterAccount,
} from '../data/masterWorkspaceData';
import { rankBySmartSearch } from '../utils/smartSearch';
import { triggerCsvDownload } from '../utils/storage';

export type MasterWorkspaceTab =
  | 'overview'
  | 'financials'
  | 'allocation'
  | 'positions'
  | 'risk'
  | 'connectivity'
  | 'performance'
  | 'history'
  | 'reports'
  | 'settings';

interface MasterAccountWorkspaceProps {
  master: MasterAccount;
  state: AppState;
  initialTab?: MasterWorkspaceTab;
  initialTicket?: string;
  onBackToDirectory: () => void;
  onInspect: (target: InspectionTarget) => void;
  onOpenEditMaster: (id: string) => void;
  onToggleMasterStatus: (id: string) => void;
  onUpdateMasterAccount: (id: string, updater: (prev: MasterAccount) => MasterAccount) => void;
  onOpenAddSubModal: (masterId: string) => void;
  onOpenEditSubModal: (subId: string) => void;
  onToggleSubStatus: (subId: string) => void;
  onDeleteSubAccount: (subId: string) => void;
  onUpdateSubAllocation: (
    subId: string,
    patch: { mode: string; multiplier: string; exposureLimitM?: number; riskLimitPct?: number }
  ) => void;
  onTestFixPing: (fixId: string) => void;
  onHealOrphan: (orphanId: string) => void;
  onToast: (message: string, type: 'success' | 'error' | 'warning' | 'info') => void;
}

const WORKSPACE_TABS: {
  id: MasterWorkspaceTab;
  label: string;
  sub: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'overview', label: 'Account Overview', sub: 'Summary & account health', icon: Activity },
  {
    id: 'financials',
    label: 'Capital & Financials',
    sub: 'Capital, equity & margin',
    icon: Wallet,
  },
  {
    id: 'allocation',
    label: 'Sub-Account Allocation',
    sub: 'Linked sleeves & calculator',
    icon: Users,
  },
  {
    id: 'positions',
    label: 'Positions & Orders',
    sub: 'Open trades & order book',
    icon: Layers,
  },
  { id: 'risk', label: 'Risk Management', sub: 'DD caps & exposure controls', icon: ShieldAlert },
  {
    id: 'connectivity',
    label: 'Execution & Connectivity',
    sub: 'FIX, broker, latency & node',
    icon: Cpu,
  },
  {
    id: 'performance',
    label: 'Performance Analytics',
    sub: 'P&L, slippage & comparisons',
    icon: BarChart3,
  },
  {
    id: 'history',
    label: 'Transaction History',
    sub: 'Trades & activity ledger',
    icon: History,
  },
  {
    id: 'reports',
    label: 'Reports & Audit Trail',
    sub: 'Statements & master logs',
    icon: FileText,
  },
  {
    id: 'settings',
    label: 'Account Configuration',
    sub: 'Settings, alerts & access',
    icon: Settings,
  },
];

const ACCOUNT_AI_PROMPTS = [
  "Analyse this account's allocation efficiency",
  'Identify underperforming slave accounts',
  'Investigate execution delays',
  'Review account risk exposure',
  'Compare broker execution quality',
  'Generate account performance report',
];

export const MasterAccountWorkspace: React.FC<MasterAccountWorkspaceProps> = ({
  master,
  state,
  initialTab,
  initialTicket,
  onBackToDirectory,
  onInspect,
  onOpenEditMaster,
  onToggleMasterStatus,
  onUpdateMasterAccount,
  onOpenAddSubModal,
  onOpenEditSubModal,
  onToggleSubStatus,
  onDeleteSubAccount,
  onUpdateSubAllocation,
  onTestFixPing,
  onHealOrphan,
  onToast,
}) => {
  const [activeTab, setActiveTab] = useState<MasterWorkspaceTab>(initialTab ?? 'overview');
  const [aiDrawerOpen, setAiDrawerOpen] = useState(false);

  // Allocation calculator state
  const linkedSubs = useMemo(
    () => state.subAccounts.filter((s) => s.masterId === master.id),
    [state.subAccounts, master.id]
  );

  const hydrated = useMemo(
    () => hydrateMasterAccount(master, state.riskControls),
    [master, state.riskControls]
  );

  const [calcSubId, setCalcSubId] = useState<string>(linkedSubs[0]?.id ?? '');
  const activeCalcSub =
    linkedSubs.find((s) => s.id === calcSubId) ?? linkedSubs[0] ?? null;

  const [calcMode, setCalcMode] = useState<string>(
    activeCalcSub?.mode ?? hydrated.config.defaultAllocationMode
  );
  const [calcMultiplierVal, setCalcMultiplierVal] = useState<number>(
    activeCalcSub ? parseFloat(activeCalcSub.multiplier) || 1.0 : 1.0
  );
  const [calcSymbol, setCalcSymbol] = useState<ChartSymbol>('XAUUSD');
  const [calcMasterLots, setCalcMasterLots] = useState<number>(10.0);
  const [calcSlPips, setCalcSlPips] = useState<number>(35);

  // Positions & orders terminal selected ticket
  const [selectedPositionTicket, setSelectedPositionTicket] = useState<string>(initialTicket ?? '');

  useEffect(() => {
    if (initialTab) setActiveTab(initialTab);
  }, [initialTab, master.id]);

  useEffect(() => {
    if (initialTicket) setSelectedPositionTicket(initialTicket);
  }, [initialTicket]);

  // History filter & search popup state
  const [historySearch, setHistorySearch] = useState('');
  const [historyPopupOpen, setHistoryPopupOpen] = useState(false);
  const [historyTypeFilter, setHistoryTypeFilter] = useState<string>('All');
  const historySearchWrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (historySearchWrapRef.current && !historySearchWrapRef.current.contains(e.target as Node)) {
        setHistoryPopupOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, []);

  // Account-specific MEVO AI state
  const [aiInput, setAiInput] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiReply, setAiReply] = useState<{
    question: string;
    answer: string;
    toolsUsed: string[];
    timestamp: string;
  } | null>(null);

  // Scoped datasets
  const masterPositions = useMemo(
    () => MASTER_POSITIONS.filter((p) => p.masterId === master.id),
    [master.id]
  );
  const masterOrders = useMemo(
    () => MASTER_ORDERS.filter((o) => o.masterId === master.id),
    [master.id]
  );
  const masterTrades = useMemo(
    () => ANALYTICS_TRADES.filter((t) => t.masterId === master.id),
    [master.id]
  );
  const masterOrphans = useMemo(
    () => state.orphanTrades.filter((o) => o.masterId === master.id),
    [state.orphanTrades, master.id]
  );
  const masterDlq = useMemo(() => {
    const subIds = new Set(linkedSubs.map((s) => s.id));
    return state.deadLetterQueue.filter((d) => subIds.has(d.subId));
  }, [state.deadLetterQueue, linkedSubs]);
  const masterExecutions = useMemo(
    () => state.liveExecutions.filter((e) => e.master === master.id),
    [state.liveExecutions, master.id]
  );
  const masterFix = useMemo(
    () => state.fixSessions.find((f) => f.name === master.fixSession),
    [state.fixSessions, master.fixSession]
  );
  const masterRouting = useMemo(
    () => state.routingMatrix.find((r) => r.masterId === master.id),
    [state.routingMatrix, master.id]
  );
  const masterNode = useMemo(
    () => state.nodes.find((n) => n.id === master.node),
    [state.nodes, master.node]
  );
  const masterFeed = useMemo(
    () => state.signalFeeds.find((f) => f.id === hydrated.config.signalFeedId) ?? state.signalFeeds[0],
    [state.signalFeeds, hydrated.config.signalFeedId]
  );
  const masterAuditLogs = useMemo(() => {
    const subIds = linkedSubs.map((s) => s.id);
    return state.auditLogs.filter(
      (log) =>
        log.actor === master.id ||
        log.actor === master.fixSession ||
        log.message.includes(master.id) ||
        subIds.some((sid) => log.actor === sid || log.message.includes(sid))
    );
  }, [state.auditLogs, master.id, master.fixSession, linkedSubs]);

  const capitalEvents = useMemo(
    () => MASTER_CAPITAL_EVENTS.filter((c) => c.masterId === master.id),
    [master.id]
  );
  const riskEvents = useMemo(
    () => MASTER_RISK_EVENTS.filter((r) => r.masterId === master.id),
    [master.id]
  );
  const connLogs = useMemo(
    () => MASTER_CONNECTIVITY_LOGS.filter((c) => c.masterId === master.id),
    [master.id]
  );

  // Financial derived metrics (strictly separating Committed Capital vs Broker Equity vs Allocated Capital)
  const committedCapitalUsd = master.capitalNum * 1_000_000;
  const allocatedCapitalUsd = linkedSubs.reduce((acc, s) => acc + s.equity, 0);
  const unallocatedCapitalUsd = Math.max(0, committedCapitalUsd - allocatedCapitalUsd);
  const freeMarginUsd = Math.max(0, hydrated.accountEquity - hydrated.usedMargin);
  const openNotionalUsd = Math.abs(master.netLots) * 240_000;
  const marginUtilPct =
    hydrated.accountEquity > 0 ? (hydrated.usedMargin / hydrated.accountEquity) * 100 : 0;

  // Allocation Calculator preview
  const allocationPreview = useMemo(() => {
    if (!activeCalcSub) return null;
    const mapping = state.symbolMappings.find((sm) => sm.masterSymbol === calcSymbol);
    return computeAllocationPreview({
      masterEquityUsd: hydrated.accountEquity,
      masterBalanceUsd: hydrated.accountBalance,
      masterSignalLots: calcMasterLots,
      symbol: calcSymbol,
      stopLossPips: calcSlPips,
      subAccount: activeCalcSub,
      proposedMode: calcMode,
      proposedMultiplierValue: calcMultiplierVal,
      symbolMapping: mapping,
      maxOpenLotsCap: state.subSettings.maxOpenLotsPerSub,
    });
  }, [
    activeCalcSub,
    state.symbolMappings,
    state.subSettings.maxOpenLotsPerSub,
    calcSymbol,
    hydrated.accountEquity,
    hydrated.accountBalance,
    calcMasterLots,
    calcSlPips,
    calcMode,
    calcMultiplierVal,
  ]);

  const handleSelectCalcSub = (subId: string) => {
    setCalcSubId(subId);
    const sub = linkedSubs.find((s) => s.id === subId);
    if (sub) {
      setCalcMode(sub.mode);
      setCalcMultiplierVal(parseFloat(sub.multiplier) || 1.0);
    }
  };

  const handleSaveCalculatedAllocation = () => {
    if (!activeCalcSub || !allocationPreview) return;
    const suffix =
      calcMode === 'Risk % Per Trade'
        ? '%'
        : calcMode === 'Fixed Lot'
          ? ' Lots'
          : 'x';
    const formattedMult = `${calcMultiplierVal.toFixed(2)}${suffix}`;
    onUpdateSubAllocation(activeCalcSub.id, {
      mode: calcMode,
      multiplier: formattedMult,
    });
  };

  const runAccountAiQuery = async (promptText: string) => {
    const trimmed = promptText.trim();
    if (!trimmed || aiLoading) return;
    setAiLoading(true);
    setAiError(null);

    try {
      const scopedPrompt = `Scoped exclusively to Master Account ${master.id} (${master.name}, Entity: ${master.entity}, LP: ${master.lp}, Region: ${master.region}, Capital: $${master.capitalNum.toFixed(1)}M, Open PnL: $${master.openPnl}, Configured Subs: ${master.linkedSubs}, Loaded Child Sleeves: ${linkedSubs.length}): ${trimmed}`;

      const res = await fetch('/api/mevo/query', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: scopedPrompt,
          mode: 'analyst',
          telemetry: {
            globalCopying: state.globalCopying,
            emergencyHalted: state.emergencyHalted,
            latency: state.latency,
            cpu: state.cpu,
            ram: state.ram,
            activeSubView: `master-workspace:${master.id}:${activeTab}`,
            masterAccounts: [master],
            subAccounts: linkedSubs,
            fixSessions: masterFix ? [masterFix] : state.fixSessions,
            signalFeeds: masterFeed ? [masterFeed] : state.signalFeeds,
            nodes: masterNode ? [masterNode] : state.nodes,
            routingMatrix: masterRouting ? [masterRouting] : state.routingMatrix,
            deadLetterQueue: masterDlq,
            symbolMappings: state.symbolMappings,
            slippageShorteners: state.slippageShorteners,
            riskControls: state.riskControls,
            newsBlackouts: state.newsBlackouts,
            orphanTrades: masterOrphans,
            liveExecutions: masterExecutions,
            auditLogs: masterAuditLogs,
            analyticsTrades: masterTrades,
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'MEVO account analysis failed.');
      setAiReply({
        question: trimmed,
        answer: String(data.answer || ''),
        toolsUsed: Array.isArray(data.toolsUsed) ? data.toolsUsed : [],
        timestamp: new Date().toTimeString().slice(0, 8),
      });
      setAiInput('');
    } catch (err: unknown) {
      setAiError(err instanceof Error ? err.message : 'Unable to reach MEVO AI service.');
    } finally {
      setAiLoading(false);
    }
  };

  // Performance scoped calculations
  const perfStats = useMemo(() => {
    const net = masterTrades.reduce((a, t) => a + t.pnl, 0);
    const wins = masterTrades.filter((t) => t.pnl >= 0).length;
    const totalVol = masterTrades.reduce((a, t) => a + t.lots, 0);
    const avgLat =
      masterTrades.length > 0
        ? masterTrades.reduce((a, t) => a + t.latencyMs, 0) / masterTrades.length
        : state.latency;
    const avgSlip =
      masterTrades.length > 0
        ? masterTrades.reduce((a, t) => a + t.slippageBps, 0) / masterTrades.length
        : -0.09;
    return {
      netPnl: net,
      winRate: masterTrades.length > 0 ? (wins / masterTrades.length) * 100 : 66.7,
      totalVol,
      avgLat,
      avgSlip,
      rejectedCount: masterOrders.filter((o) => o.status === 'Rejected').length,
      partialPct:
        masterOrders.length > 0
          ? (masterOrders.filter((o) => o.status === 'Partially Filled').length /
              masterOrders.length) *
            100
          : 0,
    };
  }, [masterTrades, masterOrders, state.latency]);

  // Combined traceable history events scoped to this master
  const combinedHistory = useMemo(() => {
    const items: {
      id: string;
      ts: string;
      type: string;
      actor: string;
      symbol: string;
      summary: string;
      severity: 'INFO' | 'WARN' | 'ERROR';
    }[] = [
      ...masterAuditLogs.map((l, idx) => ({
        id: `AUD-${idx}`,
        ts: l.ts,
        type: l.module,
        actor: l.actor,
        symbol:
          ['XAUUSD', 'EURUSD', 'US100', 'BTCUSD'].find((s) => l.message.includes(s)) ?? 'POOL',
        summary: l.message,
        severity: l.severity,
      })),
      ...masterTrades.map((t) => ({
        id: t.id,
        ts: `${t.openDate} ${t.openTime}`,
        type: 'TRADE_CLOSED',
        actor: t.masterId,
        symbol: t.symbol,
        summary: `${t.side} ${t.lots.toFixed(2)} ${t.symbol} (${t.setup}) closed at ${t.exitPrice} (${formatSignedCurrency(t.pnl)})`,
        severity: (t.pnl >= 0 ? 'INFO' : 'WARN') as 'INFO' | 'WARN',
      })),
      ...riskEvents.map((r) => ({
        id: r.id,
        ts: r.timestamp,
        type: 'RISK_EVENT',
        actor: r.rule,
        symbol: 'POLICY',
        summary: `${r.detail} → ${r.actionTaken}`,
        severity: (r.severity === 'CRITICAL' ? 'ERROR' : r.severity) as 'INFO' | 'WARN' | 'ERROR',
      })),
      ...capitalEvents.map((c) => ({
        id: c.id,
        ts: `${c.date} 09:00:00`,
        type: 'CAPITAL',
        actor: c.operator,
        symbol: 'USD',
        summary: `${c.type}: ${c.deltaLabel} (Committed $${c.committedAfterM.toFixed(1)}M)`,
        severity: 'INFO' as const,
      })),
    ];

    const typeFiltered = items.filter(
      (item) => historyTypeFilter === 'All' || item.type === historyTypeFilter
    );
    if (!historySearch.trim()) {
      return typeFiltered.sort((a, b) => b.ts.localeCompare(a.ts));
    }
    return rankBySmartSearch(
      typeFiltered,
      historySearch,
      (item) => [
        { label: 'ID', text: item.id, weight: 1.2 },
        { label: 'Symbol', text: item.symbol, weight: 1.15 },
        { label: 'Type', text: item.type, weight: 1.0 },
        { label: 'Actor', text: item.actor, weight: 1.0 },
        { label: 'Summary', text: item.summary, weight: 0.95 },
        { label: 'Timestamp', text: item.ts, weight: 0.85 },
      ],
      60
    ).map((h) => h.item);
  }, [masterAuditLogs, masterTrades, riskEvents, capitalEvents, historySearch, historyTypeFilter]);

  const historyTypes = useMemo(
    () => ['All', ...Array.from(new Set(combinedHistory.map((h) => h.type)))],
    [combinedHistory]
  );

  return (
    <div className="space-y-4">
      {/* Persistent Breadcrumb & Workspace Header */}
      <div className="rounded-xl bg-[#0b111f] border border-[#1e293b] p-4 sm:p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
          <div className="flex items-center gap-2 font-mono-num text-slate-400">
            <span className="text-slate-500">MEVO TRADE COPIER</span>
            <span>/</span>
            <button
              type="button"
              onClick={onBackToDirectory}
              className="text-cyan-400 hover:underline cursor-pointer"
            >
              MASTER ACCOUNTS
            </button>
            <span>/</span>
            <span className="text-white font-semibold">{master.id}</span>
          </div>
          <button
            type="button"
            onClick={onBackToDirectory}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#141c2f] hover:bg-slate-800 border border-slate-700 text-xs font-semibold text-slate-200 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5 text-cyan-400" />
            Back to Master Accounts
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-xl font-bold text-white tracking-tight">{master.name}</h1>
              <span
                className={`px-2 py-0.5 rounded text-[10.5px] font-mono-num font-bold border ${
                  master.status === 'Active'
                    ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40'
                    : master.status === 'Halted'
                      ? 'bg-red-500/15 text-red-300 border-red-500/40'
                      : 'bg-amber-500/15 text-amber-300 border-amber-500/40'
                }`}
              >
                {master.status.toUpperCase()}
              </span>
              <span className="px-2 py-0.5 rounded bg-[#141d31] border border-cyan-500/35 text-[10.5px] font-mono-num font-semibold text-cyan-300">
                {master.riskTier.toUpperCase()}
              </span>
              <span className="px-2 py-0.5 rounded bg-[#141d31] border border-slate-700 text-[10.5px] font-mono-num text-slate-300">
                {hydrated.config.fixVersion}
              </span>
            </div>
            <p className="text-xs font-mono-num text-slate-400">
              {master.id} · {master.entity} · {master.region} · {master.lp} ({hydrated.config.brokerServer})
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setAiDrawerOpen((o) => !o)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-semibold cursor-pointer transition-colors ${
                aiDrawerOpen
                  ? 'bg-amber-400 text-[#090e1a] border-amber-300'
                  : 'bg-[#141a29] hover:bg-amber-500/15 border-amber-500/45 text-amber-300'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              MEVO AI · Account Analyst
            </button>
            <button
              type="button"
              onClick={() => onToggleMasterStatus(master.id)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-semibold cursor-pointer ${
                master.status === 'Active'
                  ? 'bg-amber-500/15 hover:bg-amber-500/25 border-amber-500/40 text-amber-300'
                  : 'bg-emerald-500/15 hover:bg-emerald-500/25 border-emerald-500/40 text-emerald-300'
              }`}
            >
              {master.status === 'Active' ? (
                <>
                  <Pause className="w-3.5 h-3.5" />
                  Pause Pool
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5" />
                  Activate Pool
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => onOpenEditMaster(master.id)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#151f32] hover:bg-slate-800 border border-slate-700 text-xs font-semibold text-white cursor-pointer"
            >
              <Pencil className="w-3.5 h-3.5" />
              Edit Pool
            </button>
          </div>
        </div>
      </div>

      {/* Collapsible Account-Specific MEVO AI Panel */}
      {aiDrawerOpen && (
        <div className="rounded-xl bg-[#0c1220] border border-amber-500/45 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-lg bg-amber-500/15 border border-amber-400/40 flex items-center justify-center text-amber-300">
                <Bot className="w-4 h-4" />
              </div>
              <div>
                <div className="text-xs font-bold text-white">
                  MEVO AI · Account Intelligence ({master.id})
                </div>
                <div className="text-[11px] text-slate-400">
                  Retrieves telemetry scoped strictly to {master.name} &amp; its {linkedSubs.length}{' '}
                  loaded child sleeves
                </div>
              </div>
            </div>
            <span className="px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/35 text-[10px] font-mono-num text-emerald-300">
              Scoped Read-Only Telemetry
            </span>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {ACCOUNT_AI_PROMPTS.map((p) => (
              <button
                key={p}
                type="button"
                disabled={aiLoading}
                onClick={() => runAccountAiQuery(p)}
                className="px-2.5 py-1.5 rounded-md bg-[#121a2d] hover:bg-amber-500/15 border border-[#243045] hover:border-amber-500/45 text-[11px] text-slate-200 cursor-pointer disabled:opacity-50"
              >
                {p}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              runAccountAiQuery(aiInput);
            }}
            className="flex gap-2"
          >
            <input
              type="text"
              value={aiInput}
              onChange={(e) => setAiInput(e.target.value)}
              placeholder={`Ask MEVO anything specific to ${master.id} (${master.name})...`}
              className="flex-1 bg-[#090e1a] border border-[#243045] focus:border-amber-400 focus:outline-none rounded-lg px-3 py-2 text-xs text-white placeholder-slate-500"
            />
            <button
              type="submit"
              disabled={aiLoading || !aiInput.trim()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-amber-400 hover:bg-amber-300 disabled:opacity-40 text-[#090e1a] font-bold text-xs cursor-pointer"
            >
              {aiLoading ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
              Analyze {master.id}
            </button>
          </form>

          {aiError && (
            <div className="rounded-lg bg-rose-950/40 border border-rose-500/40 p-3 text-xs text-rose-200">
              {aiError}
            </div>
          )}

          {aiReply && (
            <div className="rounded-lg bg-[#090e1a] border border-[#1e293b] p-3.5 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[10.5px] border-b border-[#1a2234] pb-2">
                <span className="font-semibold text-amber-300">{aiReply.question}</span>
                <span className="font-mono-num text-slate-500">{aiReply.timestamp}</span>
              </div>
              {aiReply.toolsUsed.length > 0 && (
                <div className="flex flex-wrap gap-1.5 text-[10px] font-mono-num">
                  {aiReply.toolsUsed.map((t) => (
                    <span
                      key={t}
                      className="px-1.5 py-0.5 rounded bg-[#11192a] border border-cyan-500/30 text-cyan-300"
                    >
                      {t}
                    </span>
                  ))}
                </div>
              )}
              <div className="text-xs text-slate-200 whitespace-pre-line leading-relaxed">
                {aiReply.answer}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Workspace Shell: Left 10-Section Account Navigation + Main Section Viewport */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Account Navigation Rail */}
        <nav
          aria-label="Master Account Sections"
          className="lg:col-span-3 rounded-xl bg-[#0b111f] border border-[#1e293b] p-3 space-y-1"
        >
          <div className="px-2.5 py-1.5 border-b border-[#1a2234] mb-1.5">
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
              Account Sections
            </div>
            <div className="text-xs font-mono-num font-bold text-cyan-400 mt-0.5">
              {master.id} Workspace
            </div>
          </div>

          {WORKSPACE_TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`w-full flex items-start gap-2.5 px-3 py-2.5 rounded-lg text-left transition-colors cursor-pointer ${
                  active
                    ? 'bg-cyan-500/15 border border-cyan-500/40 text-white'
                    : 'hover:bg-[#141c2f] border border-transparent text-slate-300'
                }`}
              >
                <Icon
                  className={`w-4 h-4 mt-0.5 shrink-0 ${active ? 'text-cyan-400' : 'text-slate-500'}`}
                />
                <div className="min-w-0">
                  <div className={`text-xs font-semibold ${active ? 'text-cyan-300' : 'text-slate-200'}`}>
                    {tab.label}
                  </div>
                  <div className="text-[10.5px] text-slate-500 truncate">{tab.sub}</div>
                </div>
              </button>
            );
          })}
        </nav>

        {/* Main Workspace Content Area */}
        <div className="lg:col-span-9 space-y-4 min-w-0">
          {/* 01. ACCOUNT OVERVIEW */}
          {activeTab === 'overview' && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 font-mono-num">
                <div className="rounded-xl bg-[#0c1322] border border-[#1e293b] p-3.5">
                  <div className="text-[10px] font-sans text-slate-400">Committed Capital</div>
                  <div className="text-lg font-bold text-white mt-1">
                    ${master.capitalNum.toFixed(1)}M
                  </div>
                </div>
                <div className="rounded-xl bg-[#0c1322] border border-[#1e293b] p-3.5">
                  <div className="text-[10px] font-sans text-slate-400">Broker Equity</div>
                  <div className="text-lg font-bold text-cyan-300 mt-1">
                    ${(hydrated.accountEquity / 1e6).toFixed(2)}M
                  </div>
                </div>
                <div className="rounded-xl bg-[#0c1322] border border-[#1e293b] p-3.5">
                  <div className="text-[10px] font-sans text-slate-400">Account Balance</div>
                  <div className="text-lg font-bold text-slate-200 mt-1">
                    ${(hydrated.accountBalance / 1e6).toFixed(2)}M
                  </div>
                </div>
                <div className="rounded-xl bg-[#0c1322] border border-[#1e293b] p-3.5">
                  <div className="text-[10px] font-sans text-slate-400">Unrealised P&amp;L</div>
                  <div
                    className={`text-lg font-bold mt-1 ${
                      master.openPnl >= 0 ? 'text-emerald-400' : 'text-rose-400'
                    }`}
                  >
                    {master.openPnl >= 0 ? '+' : ''}${master.openPnl.toLocaleString()}
                  </div>
                </div>
                <div className="rounded-xl bg-[#0c1322] border border-[#1e293b] p-3.5">
                  <div className="text-[10px] font-sans text-slate-400">Realised P&amp;L (YTD)</div>
                  <div className="text-lg font-bold text-emerald-400 mt-1">
                    +${(hydrated.realisedPnl / 1000).toFixed(1)}K
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 font-mono-num">
                <div className="rounded-xl bg-[#0c1322] border border-[#1e293b] p-3.5">
                  <div className="text-[10px] font-sans text-slate-400">Used Margin</div>
                  <div className="text-sm font-bold text-amber-300 mt-1">
                    ${(hydrated.usedMargin / 1e6).toFixed(2)}M
                  </div>
                </div>
                <div className="rounded-xl bg-[#0c1322] border border-[#1e293b] p-3.5">
                  <div className="text-[10px] font-sans text-slate-400">Free / Avail Margin</div>
                  <div className="text-sm font-bold text-emerald-400 mt-1">
                    ${(freeMarginUsd / 1e6).toFixed(2)}M
                  </div>
                </div>
                <div className="rounded-xl bg-[#0c1322] border border-[#1e293b] p-3.5">
                  <div className="text-[10px] font-sans text-slate-400">Total Exposure</div>
                  <div className="text-sm font-bold text-white mt-1">
                    ${(openNotionalUsd / 1e6).toFixed(2)}M
                  </div>
                </div>
                <div className="rounded-xl bg-[#0c1322] border border-[#1e293b] p-3.5">
                  <div className="text-[10px] font-sans text-slate-400">Open Master Lots</div>
                  <div className="text-sm font-bold text-cyan-300 mt-1">
                    {master.netLots.toFixed(1)} Lots
                  </div>
                </div>
                <div className="rounded-xl bg-[#0c1322] border border-[#1e293b] p-3.5">
                  <div className="text-[10px] font-sans text-slate-400">Copy Success Rate</div>
                  <div className="text-sm font-bold text-emerald-400 mt-1">
                    {hydrated.copySuccessPct.toFixed(1)}%
                  </div>
                </div>
              </div>

              {/* Operational Status Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="rounded-xl bg-[#0c1322] border border-[#1e293b] p-4 space-y-2.5 text-xs">
                  <h3 className="font-bold text-white">Operational &amp; Bridge Telemetry</h3>
                  <div className="space-y-1.5 font-mono-num text-[11px]">
                    <div className="flex justify-between">
                      <span className="text-slate-400 font-sans">Broker Connection:</span>
                      <span className="text-emerald-400 font-semibold">
                        {master.lp} ({hydrated.connectionHealth})
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400 font-sans">FIX Session Status:</span>
                      <span className="text-cyan-300">
                        {master.fixSession} · {masterFix?.status ?? 'Connected'} (
                        {masterFix?.latencyMs.toFixed(2) ?? '0.33'}ms)
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400 font-sans">Allocation Engine:</span>
                      <span className="text-white">{hydrated.config.defaultAllocationMode}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400 font-sans">Linked Sub-Accounts:</span>
                      <span className="text-white">
                        {master.linkedSubs} configured ({linkedSubs.length} loaded sleeves)
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400 font-sans">Last Sync Timestamp:</span>
                      <span className="text-slate-300">{hydrated.lastSyncTs}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400 font-sans">Outstanding Copy Errors:</span>
                      <span
                        className={
                          masterOrphans.filter((o) => o.status !== 'Healed').length + masterDlq.length >
                          0
                            ? 'text-amber-400 font-bold'
                            : 'text-emerald-400'
                        }
                      >
                        {masterOrphans.filter((o) => o.status !== 'Healed').length} Orphans ·{' '}
                        {masterDlq.length} DLQ
                      </span>
                    </div>
                  </div>
                </div>

                {/* Exposure by Instrument & Quick Actions */}
                <div className="rounded-xl bg-[#0c1322] border border-[#1e293b] p-4 space-y-3 text-xs">
                  <div className="flex items-center justify-between">
                    <h3 className="font-bold text-white">Active Position Exposure &amp; Health</h3>
                    <button
                      type="button"
                      onClick={() => setActiveTab('allocation')}
                      className="text-[11px] text-cyan-400 hover:underline cursor-pointer"
                    >
                      Manage Sleeves →
                    </button>
                  </div>
                  {masterPositions.length === 0 ? (
                    <div className="text-slate-400 py-4">No active open positions on this pool.</div>
                  ) : (
                    <div className="space-y-2">
                      {masterPositions.map((pos) => (
                        <button
                          key={pos.ticket}
                          type="button"
                          onClick={() => {
                            setSelectedPositionTicket(pos.ticket);
                            setActiveTab('positions');
                          }}
                          className="w-full text-left bg-[#090e1a] hover:bg-[#141c2e] border border-[#1e293b] rounded-lg p-2.5 flex items-center justify-between cursor-pointer"
                        >
                          <div className="font-mono-num">
                            <span className="text-white font-bold">{pos.symbol}</span>{' '}
                            <span
                              className={
                                pos.side === 'BUY' ? 'text-emerald-400' : 'text-rose-400'
                              }
                            >
                              {pos.side}
                            </span>{' '}
                            <span className="text-slate-400">{pos.volume.toFixed(1)} lots</span>
                          </div>
                          <div className="font-mono-num text-right">
                            <div
                              className={`font-bold ${
                                pos.floatingPnl >= 0 ? 'text-emerald-400' : 'text-rose-400'
                              }`}
                            >
                              {pos.floatingPnl >= 0 ? '+' : ''}${pos.floatingPnl.toLocaleString()}
                            </div>
                            <div className="text-[10px] text-slate-400">
                              {pos.copiedCount}/{pos.totalSubs} copied
                            </div>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* 02. CAPITAL & FINANCIALS */}
          {activeTab === 'financials' && (
            <div className="space-y-4">
              <div className="rounded-xl bg-[#0c1322] border border-cyan-500/25 p-4 text-xs text-slate-300 flex flex-wrap items-center justify-between gap-2">
                <span>
                  <strong className="text-cyan-300">Institutional Accounting Separation:</strong>{' '}
                  Committed Capital, Broker Account Equity, and Allocated Sleeve Capital are tracked
                  as independent ledgers.
                </span>
                <span className="font-mono-num text-white">
                  Margin Utilization: <strong>{marginUtilPct.toFixed(1)}%</strong>
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 font-mono-num">
                {[
                  {
                    label: 'Committed Capital',
                    val: `$${(committedCapitalUsd / 1e6).toFixed(2)}M`,
                    sub: 'Original LP commitment',
                    cls: 'text-white',
                  },
                  {
                    label: 'Account Balance',
                    val: `$${(hydrated.accountBalance / 1e6).toFixed(2)}M`,
                    sub: 'Settled cash balance',
                    cls: 'text-slate-200',
                  },
                  {
                    label: 'Broker Account Equity',
                    val: `$${(hydrated.accountEquity / 1e6).toFixed(2)}M`,
                    sub: 'Balance + floating P&L',
                    cls: 'text-cyan-300',
                  },
                  {
                    label: 'Allocated Capital',
                    val: `$${(allocatedCapitalUsd / 1e6).toFixed(2)}M`,
                    sub: `Across ${linkedSubs.length} loaded sleeves`,
                    cls: 'text-emerald-400',
                  },
                  {
                    label: 'Unallocated Capital',
                    val: `$${(unallocatedCapitalUsd / 1e6).toFixed(2)}M`,
                    sub: 'Available commitment capacity',
                    cls: 'text-amber-300',
                  },
                  {
                    label: 'Used Margin',
                    val: `$${(hydrated.usedMargin / 1e6).toFixed(2)}M`,
                    sub: 'Locked position margin',
                    cls: 'text-amber-400',
                  },
                  {
                    label: 'Free Margin',
                    val: `$${(freeMarginUsd / 1e6).toFixed(2)}M`,
                    sub: 'Available collateral',
                    cls: 'text-emerald-400',
                  },
                  {
                    label: 'Open Exposure',
                    val: `$${(openNotionalUsd / 1e6).toFixed(2)}M`,
                    sub: `${master.netLots.toFixed(1)} net lots`,
                    cls: 'text-white',
                  },
                  {
                    label: 'Realised P&L',
                    val: `+$${(hydrated.realisedPnl / 1000).toFixed(1)}K`,
                    sub: 'Closed trade settlements',
                    cls: 'text-emerald-400',
                  },
                  {
                    label: 'Floating P&L',
                    val: `${master.openPnl >= 0 ? '+' : ''}$${master.openPnl.toLocaleString()}`,
                    sub: 'Mark-to-market open P&L',
                    cls: master.openPnl >= 0 ? 'text-emerald-400' : 'text-rose-400',
                  },
                ].map((m) => (
                  <div key={m.label} className="rounded-xl bg-[#0c1322] border border-[#1e293b] p-3.5">
                    <div className="text-[10px] font-sans text-slate-400">{m.label}</div>
                    <div className={`text-base font-bold mt-1 ${m.cls}`}>{m.val}</div>
                    <div className="text-[10px] font-sans text-slate-500 mt-1">{m.sub}</div>
                  </div>
                ))}
              </div>

              {/* Capital Utilization Progress Bars */}
              <div className="rounded-xl bg-[#0c1322] border border-[#1e293b] p-4 space-y-3 text-xs">
                <h3 className="font-bold text-white">Capital &amp; Margin Utilization</h3>
                <div className="space-y-2">
                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-slate-400">
                        Loaded Sleeve Allocation vs Committed Capital
                      </span>
                      <span className="font-mono-num text-cyan-300">
                        ${(allocatedCapitalUsd / 1e6).toFixed(2)}M / $
                        {(committedCapitalUsd / 1e6).toFixed(2)}M (
                        {committedCapitalUsd > 0
                          ? ((allocatedCapitalUsd / committedCapitalUsd) * 100).toFixed(1)
                          : '0.0'}
                        %)
                      </span>
                    </div>
                    <div className="h-2.5 bg-slate-800 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-cyan-400 rounded-full"
                        style={{
                          width: `${Math.min(
                            100,
                            committedCapitalUsd > 0
                              ? (allocatedCapitalUsd / committedCapitalUsd) * 100
                              : 0
                          )}%`,
                        }}
                      />
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-slate-400">Margin Consumption vs Broker Equity</span>
                      <span className="font-mono-num text-amber-300">
                        {marginUtilPct.toFixed(1)}% Used
                      </span>
                    </div>
                    <div className="h-2.5 bg-slate-800 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-amber-400 rounded-full"
                        style={{ width: `${Math.min(100, marginUtilPct)}%` }}
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Historical Capital Ledger Changes */}
              <div className="rounded-xl bg-[#0c1322] border border-[#1e293b] overflow-hidden">
                <div className="px-4 py-3 border-b border-[#1e293b] flex justify-between items-center">
                  <h3 className="text-xs font-bold text-white">Historical Capital &amp; Margin Changes</h3>
                  <span className="text-[11px] font-mono-num text-slate-400">
                    {capitalEvents.length} records
                  </span>
                </div>
                <table className="w-full text-left text-xs font-mono-num">
                  <thead className="bg-[#090e1a] border-b border-[#1e293b] text-slate-400">
                    <tr>
                      <th className="py-2.5 px-4">Date</th>
                      <th className="py-2.5 px-3 font-sans">Event Type</th>
                      <th className="py-2.5 px-3">Adjustment</th>
                      <th className="py-2.5 px-3 text-right">Committed After</th>
                      <th className="py-2.5 px-4 font-sans text-right">Authorized By</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#1e293b]/70">
                    {capitalEvents.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="py-6 text-center font-sans text-slate-400">
                          No historical commitment changes recorded for {master.id}.
                        </td>
                      </tr>
                    ) : (
                      capitalEvents.map((ev) => (
                        <tr key={ev.id} className="hover:bg-[#151f32]">
                          <td className="py-2.5 px-4 text-slate-300">{ev.date}</td>
                          <td className="py-2.5 px-3 font-sans text-white">{ev.type}</td>
                          <td className="py-2.5 px-3 text-emerald-400 font-semibold">
                            {ev.deltaLabel}
                          </td>
                          <td className="py-2.5 px-3 text-right text-cyan-300">
                            ${ev.committedAfterM.toFixed(1)}M
                          </td>
                          <td className="py-2.5 px-4 font-sans text-right text-slate-400">
                            {ev.operator}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 03. SUB-ACCOUNT ALLOCATION & ALLOCATION CALCULATOR (HIGHEST PRIORITY) */}
          {activeTab === 'allocation' && (
            <div className="space-y-4">
              <div className="rounded-xl bg-[#0c1322] border border-[#1e293b] p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-4 text-xs">
                  <div>
                    <div className="text-[10.5px] text-slate-400">Parent Master Pool</div>
                    <div className="font-bold text-white">{master.name}</div>
                  </div>
                  <div className="border-l border-[#1e293b] pl-4">
                    <div className="text-[10.5px] text-slate-400">Configured Linked Accounts</div>
                    <div className="font-mono-num font-bold text-cyan-400">{master.linkedSubs}</div>
                  </div>
                  <div className="border-l border-[#1e293b] pl-4">
                    <div className="text-[10.5px] text-slate-400">Loaded Child Records</div>
                    <div className="font-mono-num font-bold text-white">{linkedSubs.length}</div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenAddSubModal(master.id)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Link Sub-Account to {master.id}
                </button>
              </div>

              {/* Linked Sub-Account Directory */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {linkedSubs.length === 0 ? (
                  <div className="md:col-span-2 rounded-xl bg-[#0c1322] border border-[#1e293b] p-8 text-center text-xs text-slate-400">
                    No child sub-account records currently loaded for {master.id}. Click{' '}
                    <strong>Link Sub-Account</strong> to attach one.
                  </div>
                ) : (
                  linkedSubs.map((sub) => (
                    <div
                      key={sub.id}
                      className="rounded-xl bg-[#0c1322] border border-[#1e293b] hover:border-cyan-500/40 p-4 space-y-3 transition-colors"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-mono-num text-xs font-bold text-cyan-400">
                              {sub.id}
                            </span>
                            <span
                              className={`text-[10.5px] font-semibold ${
                                sub.status === 'Active' ? 'text-emerald-400' : 'text-amber-400'
                              }`}
                            >
                              {sub.status}
                            </span>
                          </div>
                          <h4 className="text-sm font-bold text-white mt-0.5">{sub.client}</h4>
                          <p className="text-[11px] text-slate-400">{sub.broker}</p>
                        </div>

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onToggleSubStatus(sub.id)}
                            className="px-2 py-1 rounded bg-[#151f32] hover:bg-slate-800 border border-slate-700 text-[10.5px] text-slate-200 cursor-pointer"
                          >
                            {sub.status === 'Active' ? 'Pause Copy' : 'Enable Copy'}
                          </button>
                          <button
                            type="button"
                            onClick={() => onOpenEditSubModal(sub.id)}
                            title="Edit sub-account allocation"
                            className="p-1.5 rounded bg-[#151f32] hover:bg-slate-800 border border-slate-700 text-slate-300 cursor-pointer"
                          >
                            <Pencil className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteSubAccount(sub.id)}
                            title="Remove/archive sub-account"
                            className="p-1.5 rounded bg-[#151f32] hover:bg-rose-950/60 border border-slate-700 text-slate-400 hover:text-rose-400 cursor-pointer"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 bg-[#090e1a] border border-[#1a2234] rounded-lg p-2.5 font-mono-num text-[11px]">
                        <div>
                          <div className="text-[9.5px] font-sans text-slate-500">Equity</div>
                          <div className="text-white font-bold">
                            ${(sub.equity / 1e6).toFixed(2)}M
                          </div>
                        </div>
                        <div>
                          <div className="text-[9.5px] font-sans text-slate-500">Allocation</div>
                          <div className="text-cyan-300 font-semibold truncate">{sub.mode}</div>
                        </div>
                        <div>
                          <div className="text-[9.5px] font-sans text-slate-500">Multiplier</div>
                          <div className="text-white font-bold">{sub.multiplier}</div>
                        </div>
                        <div>
                          <div className="text-[9.5px] font-sans text-slate-500">Open Lots</div>
                          <div className="text-emerald-400 font-bold">{sub.openLots.toFixed(2)}</div>
                        </div>
                      </div>

                      <div className="text-[11px] text-slate-400 font-mono-num flex items-center justify-between pt-1">
                        <span>
                          DD: {sub.dailyDd.toFixed(2)}% / {sub.maxDd.toFixed(1)}% cap
                        </span>
                        <div className="flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() => handleSelectCalcSub(sub.id)}
                            className="text-amber-300 hover:underline font-sans font-semibold cursor-pointer"
                          >
                            Simulate in Calculator
                          </button>
                          <button
                            type="button"
                            onClick={() => onInspect({ type: 'sub-account', id: sub.id })}
                            className="inline-flex items-center gap-1 text-cyan-400 hover:underline font-sans font-semibold cursor-pointer"
                          >
                            Inspect Details
                            <ArrowUpRight className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Interactive Allocation Calculator */}
              {activeCalcSub && allocationPreview && (
                <div className="rounded-xl bg-[#0c1322] border border-amber-500/40 p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Calculator className="w-4 h-4 text-amber-400" />
                      <div>
                        <h3 className="text-sm font-bold text-white">
                          Pre-Save Allocation Calculator &amp; Broker Rounding Preview
                        </h3>
                        <p className="text-[11px] text-slate-400">
                          Uses real broker contract specs, volume-step rounding, and sleeve equity
                          before applying changes.
                        </p>
                      </div>
                    </div>
                    <span className="px-2.5 py-1 rounded bg-[#090e1a] border border-[#1e293b] text-[11px] font-mono-num text-amber-300">
                      lotStep: {allocationPreview.lotStep} · contractMult:{' '}
                      {allocationPreview.contractMult}x
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 text-xs">
                    <div>
                      <label className="block text-slate-400 mb-1">Target Sub-Account</label>
                      <select
                        value={activeCalcSub.id}
                        onChange={(e) => handleSelectCalcSub(e.target.value)}
                        className="w-full bg-[#090e1a] border border-slate-700 rounded-lg px-2.5 py-2 text-white font-mono-num"
                      >
                        {linkedSubs.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.id} — {s.client}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-slate-400 mb-1">Allocation Model</label>
                      <select
                        value={calcMode}
                        onChange={(e) => setCalcMode(e.target.value)}
                        className="w-full bg-[#090e1a] border border-slate-700 rounded-lg px-2.5 py-2 text-white"
                      >
                        <option value="Proportional Equity">Proportional Equity</option>
                        <option value="Proportional Balance">Proportional Balance</option>
                        <option value="Risk % Per Trade">Risk % Per Trade</option>
                        <option value="MAM Cash Allocation">MAM Cash Allocation</option>
                        <option value="Fixed Lot">Fixed Lot</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-slate-400 mb-1">
                        {calcMode === 'Risk % Per Trade'
                          ? 'Risk % Per Trade'
                          : calcMode === 'Fixed Lot'
                            ? 'Fixed Lots'
                            : 'Multiplier (x)'}
                      </label>
                      <input
                        type="number"
                        step="0.05"
                        min="0.05"
                        max="25"
                        value={calcMultiplierVal}
                        onChange={(e) => setCalcMultiplierVal(parseFloat(e.target.value) || 0.1)}
                        className="w-full bg-[#090e1a] border border-slate-700 rounded-lg px-2.5 py-2 text-white font-mono-num"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-400 mb-1">Reference Master Signal</label>
                      <div className="flex gap-1.5">
                        <select
                          value={calcSymbol}
                          onChange={(e) => setCalcSymbol(e.target.value as ChartSymbol)}
                          className="w-1/2 bg-[#090e1a] border border-slate-700 rounded-lg px-2 py-2 text-white font-mono-num"
                        >
                          <option value="XAUUSD">XAUUSD</option>
                          <option value="EURUSD">EURUSD</option>
                          <option value="US100">US100</option>
                          <option value="BTCUSD">BTCUSD</option>
                        </select>
                        <input
                          type="number"
                          step="1"
                          min="0.5"
                          value={calcMasterLots}
                          onChange={(e) => setCalcMasterLots(parseFloat(e.target.value) || 1)}
                          className="w-1/2 bg-[#090e1a] border border-slate-700 rounded-lg px-2 py-2 text-white font-mono-num"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-slate-400 mb-1">Stop Loss Distance (Pips)</label>
                      <input
                        type="number"
                        step="5"
                        min="5"
                        value={calcSlPips}
                        onChange={(e) => setCalcSlPips(parseFloat(e.target.value) || 20)}
                        className="w-full bg-[#090e1a] border border-slate-700 rounded-lg px-2.5 py-2 text-white font-mono-num"
                      />
                    </div>
                  </div>

                  {/* Preview Comparison Grid */}
                  <div className="grid grid-cols-2 sm:grid-cols-6 gap-2.5 bg-[#090e1a] border border-[#1e293b] rounded-lg p-3 font-mono-num text-xs">
                    <div>
                      <div className="text-[10px] font-sans text-slate-400">Original Lots</div>
                      <div className="text-slate-300 font-bold mt-0.5">
                        {allocationPreview.originalLots.toFixed(2)} Lots
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] font-sans text-slate-400">Proposed (Rounded)</div>
                      <div className="text-amber-300 font-bold mt-0.5">
                        {allocationPreview.proposedRoundedLots.toFixed(2)} Lots
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] font-sans text-slate-400">Risk Exposure</div>
                      <div className="text-white font-bold mt-0.5">
                        ${allocationPreview.riskUsd.toLocaleString()} (
                        {allocationPreview.riskPctOfSubEquity}%)
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] font-sans text-slate-400">Est. Margin Req</div>
                      <div className="text-cyan-300 font-bold mt-0.5">
                        ${allocationPreview.estimatedMarginUsd.toLocaleString()}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] font-sans text-slate-400">Free Margin After</div>
                      <div className="text-emerald-400 font-bold mt-0.5">
                        ${(allocationPreview.remainingFreeMarginUsd / 1e6).toFixed(2)}M
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] font-sans text-slate-400">Limit Validation</div>
                      <div
                        className={`font-bold mt-0.5 ${
                          allocationPreview.withinLotCap &&
                          allocationPreview.withinMargin &&
                          allocationPreview.withinDailyDdBuffer
                            ? 'text-emerald-400'
                            : 'text-rose-400'
                        }`}
                      >
                        {allocationPreview.withinLotCap &&
                        allocationPreview.withinMargin &&
                        allocationPreview.withinDailyDdBuffer
                          ? 'ALL LIMITS PASS'
                          : 'LIMIT BREACH'}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                    <div className="font-mono-num text-slate-400">
                      Formula: <span className="text-slate-200">{allocationPreview.formulaExplanation}</span>
                    </div>
                    <button
                      type="button"
                      disabled={
                        !allocationPreview.withinLotCap ||
                        !allocationPreview.withinMargin ||
                        !allocationPreview.withinDailyDdBuffer
                      }
                      onClick={handleSaveCalculatedAllocation}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white font-semibold cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" />
                      Apply Proposed Allocation to {activeCalcSub.id}
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* 04. POSITIONS & ORDERS (Image-Themed Multi-Pane Terminal) */}
          {activeTab === 'positions' && (
            <TerminalPositionsOrders
              master={master}
              hydratedBalance={hydrated.accountBalance}
              hydratedEquity={hydrated.accountEquity}
              hydratedUsedMargin={hydrated.usedMargin}
              hydratedRealisedPnl={hydrated.realisedPnl}
              freeMarginUsd={freeMarginUsd}
              linkedSubs={linkedSubs}
              positions={masterPositions}
              orders={masterOrders}
              closedTrades={masterTrades}
              initialSelectedTicket={selectedPositionTicket}
              onInspect={onInspect}
              onToast={onToast}
            />
          )}

          {/* 05. RISK MANAGEMENT (Master-Scoped Policy Hierarchy) */}
          {activeTab === 'risk' && (
            <div className="space-y-4">
              <div className="rounded-xl bg-[#0c1322] border border-amber-500/35 p-4 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2 text-amber-200">
                  <Lock className="w-4 h-4 text-amber-400 shrink-0" />
                  <span>
                    <strong>Enforced Hierarchy:</strong> Global Risk Policy (Daily DD{' '}
                    {state.riskControls.dailyEquityDdCap}% / Trailing{' '}
                    {state.riskControls.maxTrailingDdCap}%) → Master Pool Policy ({master.id}) →
                    Sub-Account Limits. Lower accounts cannot exceed global caps.
                  </span>
                </div>
              </div>

              <div className="rounded-xl bg-[#0c1322] border border-[#1e293b] p-5 space-y-4">
                <h3 className="text-xs font-bold text-white uppercase tracking-wider">
                  Master-Level Risk Parameters ({master.id})
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                  <div>
                    <label className="block text-slate-400 mb-1">
                      Max Daily Drawdown (≤ {state.riskControls.dailyEquityDdCap}%)
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      min="0.5"
                      max={state.riskControls.dailyEquityDdCap}
                      value={hydrated.riskPolicy.maxDailyDdPct}
                      onChange={(e) => {
                        const raw = parseFloat(e.target.value) || 1.0;
                        const clamped = Math.min(state.riskControls.dailyEquityDdCap, Math.max(0.5, raw));
                        onUpdateMasterAccount(master.id, (prev) => ({
                          ...prev,
                          riskPolicy: {
                            ...hydrateMasterAccount(prev, state.riskControls).riskPolicy,
                            maxDailyDdPct: clamped,
                          },
                        }));
                      }}
                      className="w-full bg-[#090e1a] border border-slate-700 rounded-lg px-3 py-2 text-white font-mono-num"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-400 mb-1">
                      Max Total Drawdown (≤ {state.riskControls.maxTrailingDdCap}%)
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      min="1.0"
                      max={state.riskControls.maxTrailingDdCap}
                      value={hydrated.riskPolicy.maxTotalDdPct}
                      onChange={(e) => {
                        const raw = parseFloat(e.target.value) || 2.0;
                        const clamped = Math.min(state.riskControls.maxTrailingDdCap, Math.max(1.0, raw));
                        onUpdateMasterAccount(master.id, (prev) => ({
                          ...prev,
                          riskPolicy: {
                            ...hydrateMasterAccount(prev, state.riskControls).riskPolicy,
                            maxTotalDdPct: clamped,
                          },
                        }));
                      }}
                      className="w-full bg-[#090e1a] border border-slate-700 rounded-lg px-3 py-2 text-white font-mono-num"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-400 mb-1">Max Open Lots</label>
                    <input
                      type="number"
                      step="5"
                      min="5"
                      value={hydrated.riskPolicy.maxOpenLots}
                      onChange={(e) => {
                        const val = parseFloat(e.target.value) || 50;
                        onUpdateMasterAccount(master.id, (prev) => ({
                          ...prev,
                          riskPolicy: {
                            ...hydrateMasterAccount(prev, state.riskControls).riskPolicy,
                            maxOpenLots: val,
                          },
                        }));
                      }}
                      className="w-full bg-[#090e1a] border border-slate-700 rounded-lg px-3 py-2 text-white font-mono-num"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-400 mb-1">Max Pool Exposure ($M)</label>
                    <input
                      type="number"
                      step="5"
                      min="5"
                      value={hydrated.riskPolicy.maxExposureM}
                      onChange={(e) => {
                        const val = parseFloat(e.target.value) || 50;
                        onUpdateMasterAccount(master.id, (prev) => ({
                          ...prev,
                          riskLimitNum: val,
                          riskPolicy: {
                            ...hydrateMasterAccount(prev, state.riskControls).riskPolicy,
                            maxExposureM: val,
                          },
                        }));
                      }}
                      className="w-full bg-[#090e1a] border border-slate-700 rounded-lg px-3 py-2 text-white font-mono-num"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-400 mb-1">Max Risk / Trade (%)</label>
                    <input
                      type="number"
                      step="0.1"
                      min="0.1"
                      max="5"
                      value={hydrated.riskPolicy.maxRiskPerTradePct}
                      onChange={(e) => {
                        const val = parseFloat(e.target.value) || 0.75;
                        onUpdateMasterAccount(master.id, (prev) => ({
                          ...prev,
                          riskPolicy: {
                            ...hydrateMasterAccount(prev, state.riskControls).riskPolicy,
                            maxRiskPerTradePct: val,
                          },
                        }));
                      }}
                      className="w-full bg-[#090e1a] border border-slate-700 rounded-lg px-3 py-2 text-white font-mono-num"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-400 mb-1">Max Sub-Account Risk (%)</label>
                    <input
                      type="number"
                      step="0.1"
                      min="0.1"
                      max="5"
                      value={hydrated.riskPolicy.maxSubAccountRiskPct}
                      onChange={(e) => {
                        const val = parseFloat(e.target.value) || 1.5;
                        onUpdateMasterAccount(master.id, (prev) => ({
                          ...prev,
                          riskPolicy: {
                            ...hydrateMasterAccount(prev, state.riskControls).riskPolicy,
                            maxSubAccountRiskPct: val,
                          },
                        }));
                      }}
                      className="w-full bg-[#090e1a] border border-slate-700 rounded-lg px-3 py-2 text-white font-mono-num"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-400 mb-1">Symbol Concentration Cap (%)</label>
                    <input
                      type="number"
                      step="5"
                      min="10"
                      max="100"
                      value={hydrated.riskPolicy.symbolConcentrationPct}
                      onChange={(e) => {
                        const val = parseFloat(e.target.value) || 45;
                        onUpdateMasterAccount(master.id, (prev) => ({
                          ...prev,
                          riskPolicy: {
                            ...hydrateMasterAccount(prev, state.riskControls).riskPolicy,
                            symbolConcentrationPct: val,
                          },
                        }));
                      }}
                      className="w-full bg-[#090e1a] border border-slate-700 rounded-lg px-3 py-2 text-white font-mono-num"
                    />
                  </div>
                  <div className="flex items-end">
                    <label className="w-full flex items-center justify-between bg-[#090e1a] border border-slate-700 rounded-lg px-3 py-2 cursor-pointer">
                      <span className="text-slate-200">Auto-Pause on Breach</span>
                      <input
                        type="checkbox"
                        checked={hydrated.riskPolicy.autoPauseOnBreach}
                        onChange={(e) =>
                          onUpdateMasterAccount(master.id, (prev) => ({
                            ...prev,
                            riskPolicy: {
                              ...hydrateMasterAccount(prev, state.riskControls).riskPolicy,
                              autoPauseOnBreach: e.target.checked,
                            },
                          }))
                        }
                        className="accent-cyan-400"
                      />
                    </label>
                  </div>
                </div>
              </div>

              {/* Risk Breach & Warning History */}
              <div className="rounded-xl bg-[#0c1322] border border-[#1e293b] overflow-hidden">
                <div className="px-4 py-3 border-b border-[#1e293b] flex items-center justify-between">
                  <h3 className="text-xs font-bold text-white">Pool Risk &amp; Breach History</h3>
                  {masterOrphans.filter((o) => o.status !== 'Healed').length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        masterOrphans
                          .filter((o) => o.status !== 'Healed')
                          .forEach((o) => onHealOrphan(o.id));
                      }}
                      className="px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-semibold cursor-pointer"
                    >
                      Heal {masterOrphans.filter((o) => o.status !== 'Healed').length} Pool Delta
                    </button>
                  )}
                </div>
                <div className="divide-y divide-[#1e293b]/70 text-xs">
                  {riskEvents.length === 0 ? (
                    <div className="p-6 text-center text-slate-400">
                      Zero risk policy breaches recorded for {master.id}.
                    </div>
                  ) : (
                    riskEvents.map((ev) => (
                      <div key={ev.id} className="p-3.5 flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2 font-mono-num">
                            <span
                              className={`text-[10.5px] font-bold ${
                                ev.severity === 'CRITICAL'
                                  ? 'text-rose-400'
                                  : ev.severity === 'WARN'
                                    ? 'text-amber-400'
                                    : 'text-cyan-400'
                              }`}
                            >
                              [{ev.severity}]
                            </span>
                            <span className="text-white font-semibold font-sans">{ev.rule}</span>
                            <span className="text-slate-500">{ev.timestamp}</span>
                          </div>
                          <div className="text-slate-300 mt-1">{ev.detail}</div>
                        </div>
                        <span className="text-[11px] font-mono-num text-emerald-300">
                          {ev.actionTaken}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}

          {/* 06. EXECUTION & CONNECTIVITY */}
          {activeTab === 'connectivity' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div className="rounded-xl bg-[#0c1322] border border-[#1e293b] p-4 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <h3 className="font-bold text-white">FIX Session &amp; Broker Endpoint</h3>
                    {masterFix && (
                      <button
                        type="button"
                        onClick={() => onTestFixPing(masterFix.id)}
                        className="px-2.5 py-1 rounded bg-[#151f32] hover:bg-slate-800 border border-slate-700 text-[11px] text-cyan-400 cursor-pointer"
                      >
                        Ping 35=1
                      </button>
                    )}
                  </div>
                  <div className="space-y-1.5 font-mono-num text-[11px]">
                    <div className="flex justify-between">
                      <span className="text-slate-400 font-sans">Broker / LP:</span>
                      <span className="text-white">{master.lp}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400 font-sans">FIX Session ID:</span>
                      <span className="text-cyan-400 font-semibold">{master.fixSession}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400 font-sans">SenderCompID:</span>
                      <span className="text-slate-200">
                        {masterFix?.senderCompId ?? `MEVO_${master.region}_CORE`}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400 font-sans">TargetCompID:</span>
                      <span className="text-slate-200">
                        {masterFix?.targetCompId ?? `${master.lp.toUpperCase()}_${master.region}`}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400 font-sans">Protocol / Heartbeat:</span>
                      <span className="text-white">
                        {hydrated.config.fixVersion} · {masterFix?.hbSec ?? 30}s
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400 font-sans">Assigned Node / Feed:</span>
                      <span className="text-emerald-400">
                        {master.node} · {masterFeed?.name ?? 'ZeroMQ IPC'}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="rounded-xl bg-[#0c1322] border border-[#1e293b] p-4 space-y-2.5">
                  <h3 className="font-bold text-white">Routing &amp; Sub-Account Copy Readiness</h3>
                  <div className="space-y-1.5 font-mono-num text-[11px]">
                    <div className="flex justify-between">
                      <span className="text-slate-400 font-sans">Current / Avg Latency:</span>
                      <span className="text-emerald-400 font-bold">
                        {masterFix?.latencyMs.toFixed(2) ?? '0.32'}ms /{' '}
                        {perfStats.avgLat.toFixed(2)}ms
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400 font-sans">Partial Fill Routing:</span>
                      <span className="text-white">{hydrated.config.partialFillPolicy}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400 font-sans">Max Slippage Guard:</span>
                      <span className="text-amber-300">{hydrated.config.maxSlippagePips} pips</span>
                    </div>
                  </div>
                  <div className="pt-2 border-t border-[#1a2234] space-y-1.5">
                    {linkedSubs.map((s) => (
                      <div
                        key={s.id}
                        className="flex items-center justify-between text-[11px] font-mono-num"
                      >
                        <span className="text-slate-300">
                          {s.id} ({s.broker})
                        </span>
                        <span
                          className={
                            s.status === 'Active' ? 'text-emerald-400' : 'text-amber-400'
                          }
                        >
                          {s.status === 'Active' ? 'Ready · Synced' : `${s.status} · Held`}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="rounded-xl bg-[#0c1322] border border-[#1e293b] overflow-hidden">
                <div className="px-4 py-3 border-b border-[#1e293b] font-bold text-xs text-white">
                  Connection &amp; Reconnection History
                </div>
                <div className="divide-y divide-[#1e293b]/70 text-xs font-mono-num">
                  {connLogs.length === 0 ? (
                    <div className="p-5 text-center font-sans text-slate-400">
                      Session steady with zero disconnects in current session window.
                    </div>
                  ) : (
                    connLogs.map((cl) => (
                      <div key={cl.id} className="px-4 py-2.5 flex items-center justify-between gap-2">
                        <div>
                          <span className="text-slate-400 mr-2">{cl.timestamp}</span>
                          <span className="font-sans text-slate-200">{cl.event}</span>
                        </div>
                        <span className="text-emerald-400 font-semibold">
                          {cl.latencyMs.toFixed(2)}ms · {cl.status}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}

          {/* 07. PERFORMANCE ANALYTICS */}
          {activeTab === 'performance' && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 font-mono-num">
                <div className="rounded-xl bg-[#0c1322] border border-[#1e293b] p-3.5">
                  <div className="text-[10px] font-sans text-slate-400">Sample Realised P&amp;L</div>
                  <div
                    className={`text-lg font-bold mt-1 ${
                      perfStats.netPnl >= 0 ? 'text-emerald-400' : 'text-rose-400'
                    }`}
                  >
                    {formatSignedCurrency(perfStats.netPnl)}
                  </div>
                </div>
                <div className="rounded-xl bg-[#0c1322] border border-[#1e293b] p-3.5">
                  <div className="text-[10px] font-sans text-slate-400">Win Rate / Volume</div>
                  <div className="text-lg font-bold text-white mt-1">
                    {perfStats.winRate.toFixed(1)}% · {perfStats.totalVol.toFixed(1)}L
                  </div>
                </div>
                <div className="rounded-xl bg-[#0c1322] border border-[#1e293b] p-3.5">
                  <div className="text-[10px] font-sans text-slate-400">Avg Latency / Slippage</div>
                  <div className="text-lg font-bold text-cyan-300 mt-1">
                    {perfStats.avgLat.toFixed(2)}ms · {perfStats.avgSlip.toFixed(2)} bps
                  </div>
                </div>
                <div className="rounded-xl bg-[#0c1322] border border-[#1e293b] p-3.5">
                  <div className="text-[10px] font-sans text-slate-400">Rejections / Partials</div>
                  <div className="text-lg font-bold text-amber-300 mt-1">
                    {perfStats.rejectedCount} Rej · {perfStats.partialPct.toFixed(0)}% Part
                  </div>
                </div>
              </div>

              {/* Master vs Slave Performance Comparison */}
              <div className="rounded-xl bg-[#0c1322] border border-[#1e293b] overflow-hidden">
                <div className="px-4 py-3 border-b border-[#1e293b] flex items-center justify-between">
                  <h3 className="text-xs font-bold text-white">
                    Master vs. Linked Sub-Account Execution Comparison
                  </h3>
                  <span className="text-[11px] text-slate-400">
                    LP Benchmark: {master.lp}
                  </span>
                </div>
                <table className="w-full text-left text-xs font-mono-num">
                  <thead className="bg-[#090e1a] border-b border-[#1e293b] text-slate-400">
                    <tr>
                      <th className="py-2.5 px-4">Account</th>
                      <th className="py-2.5 px-3 font-sans">Broker / LP</th>
                      <th className="py-2.5 px-3 text-right">Allocation Mode</th>
                      <th className="py-2.5 px-3 text-right">Open Lots</th>
                      <th className="py-2.5 px-3 text-right">Daily DD</th>
                      <th className="py-2.5 px-4 text-right">Copy Parity</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#1e293b]/70">
                    <tr className="bg-[#11192b]">
                      <td className="py-2.5 px-4 font-bold text-cyan-300">{master.id} (Master)</td>
                      <td className="py-2.5 px-3 font-sans text-white">{master.lp}</td>
                      <td className="py-2.5 px-3 text-right text-slate-300">Primary Pool</td>
                      <td className="py-2.5 px-3 text-right text-white">
                        {master.netLots.toFixed(2)}
                      </td>
                      <td className="py-2.5 px-3 text-right text-emerald-400">0.24%</td>
                      <td className="py-2.5 px-4 text-right text-emerald-400 font-bold">
                        100.0% Ref
                      </td>
                    </tr>
                    {linkedSubs.map((s) => (
                      <tr
                        key={s.id}
                        onClick={() => onInspect({ type: 'sub-account', id: s.id })}
                        className="hover:bg-[#151f32] cursor-pointer"
                      >
                        <td className="py-2.5 px-4 text-white font-semibold">{s.id}</td>
                        <td className="py-2.5 px-3 font-sans text-slate-300">{s.broker}</td>
                        <td className="py-2.5 px-3 text-right text-slate-300">{s.mode}</td>
                        <td className="py-2.5 px-3 text-right text-white">
                          {s.openLots.toFixed(2)}
                        </td>
                        <td className="py-2.5 px-3 text-right text-amber-300">
                          {s.dailyDd.toFixed(2)}%
                        </td>
                        <td className="py-2.5 px-4 text-right text-emerald-400">
                          {s.status === 'Active' ? '99.4%' : 'Held'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 08. TRANSACTION HISTORY & AUDIT */}
          {activeTab === 'history' && (
            <div className="space-y-4">
              <div className="rounded-xl bg-[#0c1322] border border-[#1e293b] p-3.5 flex flex-wrap items-center justify-between gap-3">
                <div ref={historySearchWrapRef} className="relative flex-1 min-w-[220px]">
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      setHistoryPopupOpen(true);
                    }}
                    className="relative"
                  >
                    <button
                      type="submit"
                      aria-label="Search transaction history"
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-cyan-400 cursor-pointer"
                    >
                      <Search className="w-3.5 h-3.5" />
                    </button>
                    <input
                      type="text"
                      value={historySearch}
                      onChange={(e) => {
                        setHistorySearch(e.target.value);
                        setHistoryPopupOpen(e.target.value.trim().length > 0);
                      }}
                      onFocus={() => {
                        if (historySearch.trim()) setHistoryPopupOpen(true);
                      }}
                      placeholder="Search date, trade ID, symbol, sub-account, or summary (Enter or click 🔍)..."
                      className="w-full bg-[#090e1a] border border-slate-700 focus:border-cyan-400 rounded-lg pl-9 pr-8 py-1.5 text-xs text-white focus:outline-none"
                    />
                    {historySearch && (
                      <button
                        type="button"
                        onClick={() => {
                          setHistorySearch('');
                          setHistoryPopupOpen(false);
                        }}
                        aria-label="Clear history search"
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </form>

                  {historyPopupOpen && historySearch.trim() && (
                    <div className="absolute left-0 right-0 top-full mt-1 z-30 rounded-lg bg-[#0d121d] border border-slate-700 shadow-2xl overflow-hidden">
                      <div className="px-3 py-1.5 bg-[#111827] border-b border-slate-800 flex items-center justify-between text-[11px] text-slate-400">
                        <span>
                          Matching History Events ({combinedHistory.length})
                        </span>
                        <button
                          type="button"
                          onClick={() => setHistoryPopupOpen(false)}
                          className="text-slate-300 hover:text-white cursor-pointer"
                        >
                          Close
                        </button>
                      </div>
                      {combinedHistory.length === 0 ? (
                        <div className="px-3 py-3 text-xs text-slate-400">
                          No exact or similar history records found for &ldquo;{historySearch}&rdquo;.
                        </div>
                      ) : (
                        <div className="max-h-60 overflow-y-auto divide-y divide-slate-800/80">
                          {combinedHistory.slice(0, 8).map((ev) => (
                            <button
                              key={ev.id}
                              type="button"
                              onClick={() => {
                                setHistorySearch(ev.id);
                                setHistoryPopupOpen(false);
                              }}
                              className="w-full text-left px-3 py-2 hover:bg-[#151f32] flex items-center justify-between gap-2 cursor-pointer"
                            >
                              <div className="min-w-0">
                                <div className="text-[11px] font-mono-num text-cyan-400 font-semibold">
                                  {ev.id} · {ev.type} · {ev.symbol}
                                </div>
                                <div className="text-xs text-slate-200 truncate">{ev.summary}</div>
                              </div>
                              <span className="text-[10.5px] font-mono-num text-slate-400 shrink-0">
                                {ev.ts}
                              </span>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
                <select
                  value={historyTypeFilter}
                  onChange={(e) => setHistoryTypeFilter(e.target.value)}
                  className="bg-[#090e1a] border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-slate-200 cursor-pointer"
                >
                  {historyTypes.map((ht) => (
                    <option key={ht} value={ht}>
                      {ht}
                    </option>
                  ))}
                </select>
              </div>

              <div className="rounded-xl bg-[#0c1322] border border-[#1e293b] overflow-hidden">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#090e1a] border-b border-[#1e293b] text-slate-400">
                    <tr>
                      <th className="py-2.5 px-4">Timestamp</th>
                      <th className="py-2.5 px-2">Type</th>
                      <th className="py-2.5 px-2">Actor</th>
                      <th className="py-2.5 px-2">Symbol</th>
                      <th className="py-2.5 px-4">Event Detail</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#1e293b]/70">
                    {combinedHistory.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="py-6 text-center text-slate-400">
                          No historical events match the current filter.
                        </td>
                      </tr>
                    ) : (
                      combinedHistory.map((h) => (
                        <tr key={h.id} className="hover:bg-[#151f32]">
                          <td className="py-2.5 px-4 font-mono-num text-slate-400 whitespace-nowrap">
                            {h.ts}
                          </td>
                          <td className="py-2.5 px-2 font-mono-num text-[11px] text-cyan-400">
                            {h.type}
                          </td>
                          <td className="py-2.5 px-2 font-mono-num text-slate-200">{h.actor}</td>
                          <td className="py-2.5 px-2 font-mono-num text-white">{h.symbol}</td>
                          <td className="py-2.5 px-4 text-slate-300">{h.summary}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 09. REPORTS & AUDIT TRAIL */}
          {activeTab === 'reports' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {[
                  {
                    title: `${master.id} EOD Attribution Statement`,
                    desc: 'Committed capital, realized/floating PnL, margin usage & daily attribution.',
                    slug: `${master.id}_EOD_Attribution`,
                  },
                  {
                    title: `${master.id} Sub-Account Copy Parity Report`,
                    desc: 'All linked sub-account lot allocations, slippages, and orphan deltas.',
                    slug: `${master.id}_Copy_Parity`,
                  },
                  {
                    title: `${master.id} FIX & Broker Execution Audit`,
                    desc: 'Latency logs, partial fill breakdowns, and rejection trace.',
                    slug: `${master.id}_FIX_Execution_Audit`,
                  },
                  {
                    title: `${master.id} Risk & Governance Compliance Pack`,
                    desc: 'Master policy enforcement history, DD utilization & operator actions.',
                    slug: `${master.id}_Risk_Compliance`,
                  },
                ].map((rpt) => (
                  <div
                    key={rpt.slug}
                    className="rounded-xl bg-[#0c1322] border border-[#1e293b] p-4 flex items-center justify-between gap-3"
                  >
                    <div>
                      <div className="text-xs font-bold text-white">{rpt.title}</div>
                      <div className="text-[11px] text-slate-400 mt-0.5">{rpt.desc}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const csv = [
                          `MasterID,PoolName,Entity,LP,Region,CommittedCapitalM,BalanceUSD,EquityUSD,OpenPnlUSD,NetLots`,
                          `${master.id},"${master.name}","${master.entity}","${master.lp}",${master.region},${master.capitalNum},${hydrated.accountBalance},${hydrated.accountEquity},${master.openPnl},${master.netLots}`,
                        ].join('\n');
                        triggerCsvDownload(`${rpt.slug}.csv`, csv);
                        onToast(`Exported ${rpt.slug}.csv`, 'success');
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold shrink-0 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      CSV
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 10. ACCOUNT CONFIGURATION */}
          {activeTab === 'settings' && (
            <div className="space-y-4 text-xs">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* General & Broker */}
                <div className="rounded-xl bg-[#0c1322] border border-[#1e293b] p-4 space-y-3">
                  <h3 className="font-bold text-white">General &amp; Broker Connectivity</h3>
                  <div className="space-y-2.5">
                    <div>
                      <label className="block text-slate-400 mb-1">Master Pool Name</label>
                      <input
                        value={master.name}
                        onChange={(e) =>
                          onUpdateMasterAccount(master.id, (prev) => ({
                            ...prev,
                            name: e.target.value,
                          }))
                        }
                        className="w-full bg-[#090e1a] border border-slate-700 rounded-lg px-3 py-2 text-white"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-slate-400 mb-1">Liquidity Provider</label>
                        <input
                          value={master.lp}
                          onChange={(e) =>
                            onUpdateMasterAccount(master.id, (prev) => ({
                              ...prev,
                              lp: e.target.value,
                            }))
                          }
                          className="w-full bg-[#090e1a] border border-slate-700 rounded-lg px-3 py-2 text-white"
                        />
                      </div>
                      <div>
                        <label className="block text-slate-400 mb-1">Broker Server</label>
                        <input
                          value={hydrated.config.brokerServer}
                          onChange={(e) =>
                            onUpdateMasterAccount(master.id, (prev) => ({
                              ...prev,
                              config: {
                                ...hydrateMasterAccount(prev, state.riskControls).config,
                                brokerServer: e.target.value,
                              },
                            }))
                          }
                          className="w-full bg-[#090e1a] border border-slate-700 rounded-lg px-3 py-2 text-white font-mono-num"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Allocation & Execution */}
                <div className="rounded-xl bg-[#0c1322] border border-[#1e293b] p-4 space-y-3">
                  <h3 className="font-bold text-white">Allocation &amp; Execution Policy</h3>
                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-slate-400 mb-1">Default Allocation Mode</label>
                      <select
                        value={hydrated.config.defaultAllocationMode}
                        onChange={(e) =>
                          onUpdateMasterAccount(master.id, (prev) => ({
                            ...prev,
                            config: {
                              ...hydrateMasterAccount(prev, state.riskControls).config,
                              defaultAllocationMode: e.target.value,
                            },
                          }))
                        }
                        className="w-full bg-[#090e1a] border border-slate-700 rounded-lg px-2.5 py-2 text-white"
                      >
                        <option value="Proportional Equity">Proportional Equity</option>
                        <option value="Proportional Balance">Proportional Balance</option>
                        <option value="Risk % Per Trade">Risk % Per Trade</option>
                        <option value="MAM Cash Allocation">MAM Cash Allocation</option>
                        <option value="Fixed Lot">Fixed Lot</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-slate-400 mb-1">Max Slippage (Pips)</label>
                      <input
                        type="number"
                        step="0.1"
                        min="0.1"
                        value={hydrated.config.maxSlippagePips}
                        onChange={(e) =>
                          onUpdateMasterAccount(master.id, (prev) => ({
                            ...prev,
                            config: {
                              ...hydrateMasterAccount(prev, state.riskControls).config,
                              maxSlippagePips: parseFloat(e.target.value) || 1.2,
                            },
                          }))
                        }
                        className="w-full bg-[#090e1a] border border-slate-700 rounded-lg px-2.5 py-2 text-white font-mono-num"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <label className="flex items-center justify-between bg-[#090e1a] border border-slate-700 rounded-lg px-3 py-2 cursor-pointer">
                      <span className="text-slate-300">Allow Sub Overrides</span>
                      <input
                        type="checkbox"
                        checked={hydrated.config.allowSubOverrides}
                        onChange={(e) =>
                          onUpdateMasterAccount(master.id, (prev) => ({
                            ...prev,
                            config: {
                              ...hydrateMasterAccount(prev, state.riskControls).config,
                              allowSubOverrides: e.target.checked,
                            },
                          }))
                        }
                        className="accent-cyan-400"
                      />
                    </label>
                    <label className="flex items-center justify-between bg-[#090e1a] border border-slate-700 rounded-lg px-3 py-2 cursor-pointer">
                      <span className="text-slate-300">Stealth SL / TP</span>
                      <input
                        type="checkbox"
                        checked={hydrated.config.stealthSlTp}
                        onChange={(e) =>
                          onUpdateMasterAccount(master.id, (prev) => ({
                            ...prev,
                            config: {
                              ...hydrateMasterAccount(prev, state.riskControls).config,
                              stealthSlTp: e.target.checked,
                            },
                          }))
                        }
                        className="accent-cyan-400"
                      />
                    </label>
                  </div>
                </div>

                {/* Notifications */}
                <div className="rounded-xl bg-[#0c1322] border border-[#1e293b] p-4 space-y-2.5">
                  <h3 className="font-bold text-white">Notifications &amp; Escalations</h3>
                  {(
                    [
                      { key: 'email', label: 'Email Execution & DD Alerts' },
                      { key: 'platform', label: 'Platform Real-Time Toast & Audit Alerts' },
                      { key: 'telegram', label: 'Telegram Desk Bot Notifications' },
                    ] as const
                  ).map((n) => (
                    <label
                      key={n.key}
                      className="flex items-center justify-between bg-[#090e1a] border border-slate-700 rounded-lg px-3 py-2 cursor-pointer"
                    >
                      <span className="text-slate-300">{n.label}</span>
                      <input
                        type="checkbox"
                        checked={hydrated.config.notifications[n.key]}
                        onChange={(e) =>
                          onUpdateMasterAccount(master.id, (prev) => {
                            const cfg = hydrateMasterAccount(prev, state.riskControls).config;
                            return {
                              ...prev,
                              config: {
                                ...cfg,
                                notifications: { ...cfg.notifications, [n.key]: e.target.checked },
                              },
                            };
                          })
                        }
                        className="accent-cyan-400"
                      />
                    </label>
                  ))}
                </div>

                {/* Operator Permissions */}
                <div className="rounded-xl bg-[#0c1322] border border-[#1e293b] p-4 space-y-2.5">
                  <h3 className="font-bold text-white">Account Permissions (Authorized Operators)</h3>
                  {state.users.map((usr) => {
                    const checked = hydrated.config.authorizedUserIds.includes(usr.id);
                    return (
                      <label
                        key={usr.id}
                        className="flex items-center justify-between bg-[#090e1a] border border-slate-700 rounded-lg px-3 py-2 cursor-pointer"
                      >
                        <div>
                          <div className="text-white font-semibold">{usr.name}</div>
                          <div className="text-[10.5px] text-slate-400">{usr.role}</div>
                        </div>
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={(e) =>
                            onUpdateMasterAccount(master.id, (prev) => {
                              const cfg = hydrateMasterAccount(prev, state.riskControls).config;
                              const nextIds = e.target.checked
                                ? [...cfg.authorizedUserIds, usr.id]
                                : cfg.authorizedUserIds.filter((x) => x !== usr.id);
                              return { ...prev, config: { ...cfg, authorizedUserIds: nextIds } };
                            })
                          }
                          className="accent-cyan-400"
                        />
                      </label>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
