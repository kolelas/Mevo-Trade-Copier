import React, { useEffect } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  Check,
  Copy,
  Download,
  Pencil,
  Play,
  RefreshCw,
  ShieldCheck,
  Trash2,
  X,
  Zap,
} from 'lucide-react';
import type { AppState, SectionId, SubViewId } from '../types/copier';
import {
  ANALYTICS_TRADES,
  formatDisplayDate,
  formatSignedCurrency,
  type AnalyticsTimeBlock,
  type AnalyticsTrade,
  type AnalyticsWeekday,
} from '../data/performanceAnalytics';

export type InspectionTarget =
  | { type: 'master-account'; id: string }
  | { type: 'sub-account'; id: string }
  | { type: 'kpi'; key: string; title: string; value: string; context: string }
  | { type: 'compute-node'; id: string }
  | { type: 'fix-session'; id: string }
  | { type: 'signal-feed'; id: string }
  | { type: 'routing-rule'; id: string }
  | { type: 'dlq-order'; id: string }
  | { type: 'latency-hop'; stage: string; p50: string; p99: string; status: string }
  | { type: 'symbol-mapping'; id: number }
  | {
      type: 'exposure-symbol';
      symbol: string;
      netLots: string;
      notional: string;
      var99: string;
      utilPct: number;
    }
  | { type: 'risk-rule'; id: string; title: string; description: string; statusText: string }
  | { type: 'news-blackout'; id: string }
  | { type: 'reconciliation-delta'; id: string }
  | { type: 'execution-fill'; index: number }
  | { type: 'audit-log'; index: number }
  | { type: 'report'; id: string }
  | { type: 'api-endpoint'; id: string }
  | { type: 'user'; id: string }
  | { type: 'module-status'; title: string; badgeText: string; subtitle: string; subView: SubViewId }
  | {
      type: 'analytics-cell';
      weekday: AnalyticsWeekday;
      timeBlock: AnalyticsTimeBlock;
      trades: AnalyticsTrade[];
      isExcluded?: boolean;
      onToggleExclude?: (key: string) => void;
    }
  | { type: 'analytics-trade'; tradeId: string }
  | {
      type: 'analytics-symbol-setup';
      label: string;
      category: 'Symbol' | 'Setup' | 'Session' | 'Weekday';
      trades: AnalyticsTrade[];
    }
  | null;

interface InspectionDrawerProps {
  target: InspectionTarget;
  state: AppState;
  onClose: () => void;
  onInspect: (next: InspectionTarget) => void;
  onSelectSubView: (s: SectionId, v: SubViewId) => void;
  onOpenMasterWorkspace?: (id: string) => void;
  onOpenEditMaster: (id: string) => void;
  onToggleMasterStatus: (id: string) => void;
  onUpdateMasterCapital: (id: string, val: number) => void;
  onDeleteMaster: (id: string) => void;
  onOpenEditSub: (id: string) => void;
  onToggleSubStatus: (id: string) => void;
  onUpdateSubMode: (id: string, mode: string) => void;
  onSimulateDdBreach: (id: string) => void;
  onDeleteSub: (id: string) => void;
  onUpdateNodeWeight: (id: string, weight: number) => void;
  onTestFixPing: (id: string) => void;
  onToggleFixSession: (id: string) => void;
  onUpdateFixHeartbeat: (id: string, hbSec: number) => void;
  onToggleSignalFeed: (id: string) => void;
  onInjectExecution: () => void;
  onUpdateRoutingRule: (
    id: string,
    patch: { partialFillMode?: string; retryMs?: number; maxSlippagePips?: number }
  ) => void;
  onRetryDlq: (id: string) => void;
  onDismissDlq: (id: string) => void;
  onOpenEditSymbol: (id: number) => void;
  onToggleSymbolMapping: (id: number) => void;
  onUpdateSymbolSlippage: (id: number, maxSlippagePips: number) => void;
  onUpdateNewsBlackout: (
    id: string,
    patch: { preMin?: number; postMin?: number; action?: 'Pause Entries' | 'Flatten All' }
  ) => void;
  onDeleteNewsBlackout: (id: string) => void;
  onHealOrphan: (id: string) => void;
  onRunReportNow: (id: string) => void;
  onDownloadReport: (slug: string) => void;
  onCopyKey: (key: string) => void;
  onRotateApiKey: (id: string) => void;
  onUpdateUserRole: (id: string, role: string) => void;
  onRevokeUserSession: (id: string) => void;
  onToggleMasterExecution: () => void;
  onOpenEmergencyModal: () => void;
}

export const InspectionDrawer: React.FC<InspectionDrawerProps> = ({
  target,
  state,
  onClose,
  onInspect,
  onSelectSubView,
  onOpenMasterWorkspace,
  onOpenEditMaster,
  onToggleMasterStatus,
  onUpdateMasterCapital,
  onDeleteMaster,
  onOpenEditSub,
  onToggleSubStatus,
  onUpdateSubMode,
  onSimulateDdBreach,
  onDeleteSub,
  onUpdateNodeWeight,
  onTestFixPing,
  onToggleFixSession,
  onUpdateFixHeartbeat,
  onToggleSignalFeed,
  onInjectExecution,
  onUpdateRoutingRule,
  onRetryDlq,
  onDismissDlq,
  onOpenEditSymbol,
  onToggleSymbolMapping,
  onUpdateSymbolSlippage,
  onUpdateNewsBlackout,
  onDeleteNewsBlackout,
  onHealOrphan,
  onRunReportNow,
  onDownloadReport,
  onCopyKey,
  onRotateApiKey,
  onUpdateUserRole,
  onRevokeUserSession,
  onToggleMasterExecution,
  onOpenEmergencyModal,
}) => {
  useEffect(() => {
    if (!target) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [target, onClose]);

  if (!target) return null;

  const renderContent = () => {
    switch (target.type) {
      case 'master-account': {
        const m = state.masterAccounts.find((x) => x.id === target.id);
        if (!m) return <div className="p-6 text-xs text-slate-400">Master pool not found.</div>;
        const linkedSubs = state.subAccounts.filter((s) => s.masterId === m.id);
        const fix = state.fixSessions.find((f) => f.name === m.fixSession);
        const route = state.routingMatrix.find((r) => r.masterId === m.id);
        const fills = state.liveExecutions.filter((e) => e.master === m.id);

        return (
          <div className="space-y-5 text-xs">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="text-[11px] font-mono-num text-cyan-400 font-semibold">
                  {m.id} · {m.region} · {m.riskTier}
                </div>
                <h3 className="text-lg font-bold text-white mt-0.5">{m.name}</h3>
                <p className="text-slate-400">
                  {m.entity} · Liquidity Provider: <strong className="text-slate-200">{m.lp}</strong>
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {onOpenMasterWorkspace && (
                  <button
                    type="button"
                    onClick={() => {
                      onOpenMasterWorkspace(m.id);
                      onClose();
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white font-semibold cursor-pointer"
                  >
                    Enter Full Workspace
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onToggleMasterStatus(m.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                    m.status === 'Active'
                      ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/40'
                      : m.status === 'Halted'
                        ? 'bg-red-500/15 text-red-400 border-red-500/40'
                        : 'bg-amber-500/15 text-amber-400 border-amber-500/40'
                  }`}
                >
                  {m.status} (Toggle)
                </button>
                <button
                  type="button"
                  onClick={() => onOpenEditMaster(m.id)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#151f32] hover:bg-slate-800 border border-slate-700 text-slate-200 cursor-pointer"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  Edit
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 font-mono-num">
              <div className="bg-[#0c1322] border border-[#1e293b] rounded-lg p-3">
                <div className="text-[10px] font-sans text-slate-400">Allocated Capital</div>
                <div className="text-base font-bold text-white mt-0.5">
                  ${m.capitalNum.toFixed(1)}M
                </div>
              </div>
              <div className="bg-[#0c1322] border border-[#1e293b] rounded-lg p-3">
                <div className="text-[10px] font-sans text-slate-400">Risk Limit Cap</div>
                <div className="text-base font-bold text-cyan-400 mt-0.5">${m.riskLimitNum}M</div>
              </div>
              <div className="bg-[#0c1322] border border-[#1e293b] rounded-lg p-3">
                <div className="text-[10px] font-sans text-slate-400">Net Exposure</div>
                <div className="text-base font-bold text-white mt-0.5">
                  {m.netLots.toFixed(1)} Lots
                </div>
              </div>
              <div className="bg-[#0c1322] border border-[#1e293b] rounded-lg p-3">
                <div className="text-[10px] font-sans text-slate-400">Open PnL</div>
                <div
                  className={`text-base font-bold mt-0.5 ${
                    m.openPnl >= 0 ? 'text-emerald-400' : 'text-rose-400'
                  }`}
                >
                  {m.openPnl >= 0 ? '+' : ''}${m.openPnl.toLocaleString()}
                </div>
              </div>
            </div>

            {/* Pool Risk Parameters */}
            <div className="bg-[#0c1322] border border-[#1e293b] rounded-lg p-3.5 grid grid-cols-3 gap-3 font-mono-num text-[11px]">
              <div>
                <div className="text-slate-400 font-sans">Daily Volume</div>
                <div className="text-white font-bold mt-0.5">${m.dailyVolNum.toFixed(1)}M</div>
              </div>
              <div>
                <div className="text-slate-400 font-sans">Risk Tier Policy</div>
                <div className="text-cyan-400 font-bold mt-0.5">{m.riskTier}</div>
              </div>
              <div>
                <div className="text-slate-400 font-sans">DD Hard Cap</div>
                <div className="text-amber-400 font-bold mt-0.5">
                  {state.riskControls.dailyEquityDdCap}% / {state.riskControls.maxTrailingDdCap}%
                </div>
              </div>
            </div>

            <div className="bg-[#0c1322] border border-[#1e293b] rounded-lg p-3.5 space-y-2">
              <div className="flex justify-between">
                <span className="text-slate-300 font-semibold">Live Capital Weighting ($M)</span>
                <span className="font-mono-num text-cyan-400 font-bold">
                  ${m.capitalNum.toFixed(1)}M
                </span>
              </div>
              <input
                type="range"
                min="1"
                max="120"
                step="0.5"
                value={m.capitalNum}
                onChange={(e) => onUpdateMasterCapital(m.id, parseFloat(e.target.value))}
                className="w-full accent-cyan-400 cursor-pointer"
              />
            </div>

            {/* FIX Session & Routing */}
            <div className="space-y-2">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                FIX Session &amp; Compute Routing
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() =>
                    fix
                      ? onInspect({ type: 'fix-session', id: fix.id })
                      : onSelectSubView('master-accounts', 'fix-sessions')
                  }
                  className="text-left bg-[#0c1322] hover:bg-[#151f32] border border-[#1e293b] hover:border-cyan-500/40 rounded-lg p-3 transition-colors cursor-pointer"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[10.5px] text-slate-400">Assigned FIX Session</span>
                    <ArrowUpRight className="w-3.5 h-3.5 text-cyan-400" />
                  </div>
                  <div className="font-mono-num font-bold text-cyan-400 mt-1">{m.fixSession}</div>
                  <div className="text-[11px] text-slate-300 mt-0.5">
                    {fix ? `${fix.targetCompId} · ${fix.latencyMs}ms RTT` : 'Inspect FIX Gateway'}
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    route
                      ? onInspect({ type: 'routing-rule', id: route.id })
                      : onInspect({ type: 'compute-node', id: m.node })
                  }
                  className="text-left bg-[#0c1322] hover:bg-[#151f32] border border-[#1e293b] hover:border-cyan-500/40 rounded-lg p-3 transition-colors cursor-pointer"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[10.5px] text-slate-400">Node &amp; SOR Policy</span>
                    <ArrowUpRight className="w-3.5 h-3.5 text-cyan-400" />
                  </div>
                  <div className="font-mono-num font-bold text-white mt-1">
                    {m.node} {route ? `· ${route.id}` : ''}
                  </div>
                  <div className="text-[11px] text-slate-300 mt-0.5">
                    {route ? `${route.partialFillMode} · Max ${route.maxSlippagePips}p` : 'Inspect Node'}
                  </div>
                </button>
              </div>
            </div>

            {/* Linked Sub-Accounts */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Linked Sub-Account Sleeves ({linkedSubs.length} detailed · {m.linkedSubs} total)
                </span>
                <button
                  type="button"
                  onClick={() => onSelectSubView('sub-accounts', 'allocation-rules')}
                  className="text-[11px] text-cyan-400 hover:underline cursor-pointer"
                >
                  All Sub-Accounts →
                </button>
              </div>
              {linkedSubs.length === 0 ? (
                <div className="bg-[#0c1322] border border-[#1e293b] rounded-lg p-3 text-slate-400">
                  No local sleeve overrides linked to this pool.
                </div>
              ) : (
                <div className="space-y-2">
                  {linkedSubs.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => onInspect({ type: 'sub-account', id: s.id })}
                      className="w-full text-left bg-[#0c1322] hover:bg-[#151f32] border border-[#1e293b] hover:border-cyan-500/40 rounded-lg p-3 flex items-center justify-between gap-3 cursor-pointer"
                    >
                      <div>
                        <div className="font-mono-num font-bold text-cyan-400">
                          {s.id} <span className="font-sans text-white ml-1.5">{s.client}</span>
                        </div>
                        <div className="text-[11px] text-slate-400">
                          {s.broker} · {s.mode} ({s.multiplier})
                        </div>
                      </div>
                      <div className="text-right font-mono-num">
                        <div className="text-white font-semibold">${s.equity.toLocaleString()}</div>
                        <div
                          className={`text-[10.5px] ${
                            s.status === 'Active' ? 'text-emerald-400' : 'text-amber-400'
                          }`}
                        >
                          {s.status} · DD {s.dailyDd}%
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Recent Executions for Pool */}
            <div className="space-y-2">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Recent Master Fills ({fills.length})
              </div>
              <div className="bg-[#0c1322] border border-[#1e293b] rounded-lg divide-y divide-[#1e293b]">
                {fills.length === 0 ? (
                  <div className="p-3 text-slate-400">No recent fills recorded for {m.id}.</div>
                ) : (
                  fills.slice(0, 3).map((ex, i) => (
                    <div
                      key={`${ex.time}-${i}`}
                      className="p-2.5 flex items-center justify-between font-mono-num text-[11px]"
                    >
                      <span>
                        <span className="text-slate-400">{ex.time}</span> ·{' '}
                        <strong className={ex.side === 'BUY' ? 'text-emerald-400' : 'text-rose-400'}>
                          {ex.side}
                        </strong>{' '}
                        <strong className="text-white">
                          {ex.masterLots} {ex.symbol}
                        </strong>
                      </span>
                      <span className="text-cyan-300">
                        {ex.slavesFilled} · {ex.latency}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="pt-2 border-t border-[#1e293b] flex items-center justify-between">
              <button
                type="button"
                onClick={() => {
                  onDeleteMaster(m.id);
                  onClose();
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-red-500/15 hover:bg-red-500/25 border border-red-500/40 text-red-300 font-semibold cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Delete Pool
              </button>
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-medium cursor-pointer"
              >
                Close Inspector
              </button>
            </div>
          </div>
        );
      }

      case 'sub-account': {
        const s = state.subAccounts.find((x) => x.id === target.id);
        if (!s) return <div className="p-6 text-xs text-slate-400">Sub-account not found.</div>;
        const parentMaster = state.masterAccounts.find((m) => m.id === s.masterId);
        const ddPct = Math.min(100, Math.round((s.dailyDd / s.maxDd) * 100));

        return (
          <div className="space-y-5 text-xs">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="text-[11px] font-mono-num text-cyan-400 font-semibold">
                  {s.id} · {s.broker}
                </div>
                <h3 className="text-lg font-bold text-white mt-0.5">{s.client}</h3>
                {parentMaster && (
                  <button
                    type="button"
                    onClick={() => onInspect({ type: 'master-account', id: parentMaster.id })}
                    className="mt-1 inline-flex items-center gap-1 text-cyan-400 hover:underline cursor-pointer"
                  >
                    Parent Pool: {parentMaster.id} ({parentMaster.name})
                    <ArrowUpRight className="w-3 h-3" />
                  </button>
                )}
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onToggleSubStatus(s.id)}
                  className={`px-3 py-1.5 rounded-lg font-semibold border cursor-pointer ${
                    s.status === 'Active'
                      ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/40'
                      : s.status === 'Halted'
                        ? 'bg-red-500/15 text-red-400 border-red-500/40'
                        : 'bg-amber-500/15 text-amber-400 border-amber-500/40'
                  }`}
                >
                  {s.status} (Toggle)
                </button>
                <button
                  type="button"
                  onClick={() => onOpenEditSub(s.id)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#151f32] hover:bg-slate-800 border border-slate-700 text-slate-200 cursor-pointer"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  Edit
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 font-mono-num">
              <div className="bg-[#0c1322] border border-[#1e293b] rounded-lg p-3">
                <div className="text-[10px] font-sans text-slate-400">Live Equity</div>
                <div className="text-base font-bold text-white mt-0.5">
                  ${s.equity.toLocaleString()}
                </div>
              </div>
              <div className="bg-[#0c1322] border border-[#1e293b] rounded-lg p-3">
                <div className="text-[10px] font-sans text-slate-400">Account Balance</div>
                <div className="text-base font-bold text-slate-200 mt-0.5">
                  ${s.balance.toLocaleString()}
                </div>
              </div>
              <div className="bg-[#0c1322] border border-[#1e293b] rounded-lg p-3">
                <div className="text-[10px] font-sans text-slate-400">Open Lots</div>
                <div className="text-base font-bold text-cyan-400 mt-0.5">
                  {s.openLots.toFixed(2)}
                </div>
              </div>
              <div className="bg-[#0c1322] border border-[#1e293b] rounded-lg p-3">
                <div className="text-[10px] font-sans text-slate-400">Multiplier</div>
                <div className="text-base font-bold text-emerald-400 mt-0.5">{s.multiplier}</div>
              </div>
            </div>

            <div className="bg-[#0c1322] border border-[#1e293b] rounded-lg p-4 space-y-3">
              <div>
                <label className="block text-slate-400 mb-1.5 font-semibold">
                  Allocation Sizing Engine
                </label>
                <select
                  value={s.mode}
                  onChange={(e) => onUpdateSubMode(s.id, e.target.value)}
                  className="w-full bg-[#090e1a] border border-slate-700 rounded-lg px-3 py-2 text-white cursor-pointer"
                >
                  {[
                    'Proportional Equity',
                    'Proportional Balance',
                    'Risk % Per Trade',
                    'Fixed Lot',
                    'MAM Cash Allocation',
                  ].map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <div className="flex justify-between font-mono-num">
                  <span className="text-slate-400 font-sans">Daily Drawdown vs. Sleeve Cap</span>
                  <span className={s.dailyDd > 1.5 ? 'text-amber-400' : 'text-emerald-400'}>
                    {s.dailyDd.toFixed(2)}% / {s.maxDd.toFixed(2)}%
                  </span>
                </div>
                <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full ${
                      ddPct > 70 ? 'bg-rose-500' : 'bg-emerald-400'
                    }`}
                    style={{ width: `${ddPct}%` }}
                  />
                </div>
              </div>
            </div>

            <div className="pt-2 border-t border-[#1e293b] flex flex-wrap items-center justify-between gap-2">
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => onSimulateDdBreach(s.id)}
                  className="px-3 py-2 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/40 text-rose-300 font-semibold cursor-pointer"
                >
                  Test DD Kill-Switch
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onDeleteSub(s.id);
                    onClose();
                  }}
                  className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-red-950/60 text-slate-300 hover:text-red-300 cursor-pointer"
                >
                  Unlink Sleeve
                </button>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-medium cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        );
      }

      case 'kpi': {
        const totalSubs = state.masterAccounts.reduce((a, m) => a + m.linkedSubs, 0);
        const totalAum = state.masterAccounts.reduce((a, m) => a + m.capitalNum, 0).toFixed(1);
        return (
          <div className="space-y-4 text-xs">
            <div>
              <div className="text-[11px] font-mono-num text-cyan-400 uppercase">
                Telemetry Metric Inspection
              </div>
              <h3 className="text-lg font-bold text-white mt-0.5">{target.title}</h3>
              <p className="text-slate-400 mt-1">{target.context}</p>
            </div>

            <div className="bg-[#0c1322] border border-[#1e293b] rounded-lg p-4 flex items-center justify-between">
              <span className="text-slate-400">Live Aggregated Reading</span>
              <span className="text-2xl font-bold font-mono-num text-cyan-400">{target.value}</span>
            </div>

            <div className="space-y-2">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Contributing Institutional Breakdown
              </div>
              <div className="bg-[#0c1322] border border-[#1e293b] rounded-lg divide-y divide-[#1e293b]">
                {state.masterAccounts.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => onInspect({ type: 'master-account', id: m.id })}
                    className="w-full text-left px-3.5 py-2.5 hover:bg-[#151f32] flex items-center justify-between cursor-pointer"
                  >
                    <span className="text-slate-200 font-medium">
                      <span className="font-mono-num text-cyan-400 mr-2">{m.id}</span>
                      {m.name}
                    </span>
                    <span className="font-mono-num text-slate-300">
                      ${m.capitalNum.toFixed(1)}M · {m.linkedSubs} subs
                    </span>
                  </button>
                ))}
              </div>
              <div className="text-[11px] font-mono-num text-slate-400 flex justify-between pt-1">
                <span>Aggregated AUM: ${totalAum}M</span>
                <span>Connected Sleeves: {totalSubs}</span>
              </div>
            </div>

            <div className="flex flex-wrap justify-between gap-2 pt-2 border-t border-[#1e293b]">
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onSelectSubView('allocation-engine', 'latency-monitor');
                    onClose();
                  }}
                  className="px-3 py-2 rounded-lg bg-[#151f32] hover:bg-slate-800 border border-slate-700 text-cyan-400 font-medium cursor-pointer"
                >
                  Open Latency Monitor →
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onSelectSubView('dashboard', 'performance-metrics');
                    onClose();
                  }}
                  className="px-3 py-2 rounded-lg bg-[#151f32] hover:bg-slate-800 border border-slate-700 text-slate-200 font-medium cursor-pointer"
                >
                  Performance Alpha →
                </button>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-lg bg-slate-800 text-slate-200 cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        );
      }

      case 'compute-node': {
        const n = state.nodes.find((x) => x.id === target.id);
        if (!n) return <div className="p-6 text-xs text-slate-400">Compute node not found.</div>;
        const poolsOnNode = state.masterAccounts.filter((m) => m.node === n.id);
        return (
          <div className="space-y-4 text-xs">
            <div className="flex items-start justify-between">
              <div>
                <div className="text-[11px] font-mono-num text-cyan-400">Colocated Execution Node</div>
                <h3 className="text-lg font-bold font-mono-num text-white mt-0.5">{n.id}</h3>
                <p className="text-slate-400">
                  {n.region} · {n.role}
                </p>
              </div>
              <span
                className={`text-xs font-bold ${
                  n.status === 'Online' ? 'text-emerald-400' : 'text-amber-400'
                }`}
              >
                {n.status}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-3 font-mono-num">
              <div className="bg-[#0c1322] border border-[#1e293b] rounded-lg p-3">
                <div className="text-[10px] font-sans text-slate-400">CPU Utilization</div>
                <div className="text-base font-bold text-emerald-400">{n.cpu}%</div>
              </div>
              <div className="bg-[#0c1322] border border-[#1e293b] rounded-lg p-3">
                <div className="text-[10px] font-sans text-slate-400">Memory Usage</div>
                <div className="text-base font-bold text-cyan-400">{n.ram}%</div>
              </div>
              <div className="bg-[#0c1322] border border-[#1e293b] rounded-lg p-3">
                <div className="text-[10px] font-sans text-slate-400">Traffic Weight</div>
                <div className="text-base font-bold text-white">{n.weight}%</div>
              </div>
            </div>

            <div className="bg-[#0c1322] border border-[#1e293b] rounded-lg p-3.5 space-y-1.5">
              <div className="flex justify-between">
                <span className="text-slate-300 font-semibold">Adjust Traffic Routing Weight</span>
                <span className="font-mono-num text-cyan-400 font-bold">{n.weight}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="100"
                value={n.weight}
                onChange={(e) => onUpdateNodeWeight(n.id, parseInt(e.target.value, 10))}
                className="w-full accent-cyan-400 cursor-pointer"
              />
            </div>

            <div className="space-y-2">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Hosted Master Pools ({poolsOnNode.length})
              </div>
              {poolsOnNode.length === 0 ? (
                <div className="bg-[#0c1322] border border-[#1e293b] rounded-lg p-3 text-slate-400">
                  No active pools pinned (Hot Standby / Failover Replica).
                </div>
              ) : (
                <div className="space-y-1.5">
                  {poolsOnNode.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => onInspect({ type: 'master-account', id: m.id })}
                      className="w-full text-left bg-[#0c1322] hover:bg-[#151f32] border border-[#1e293b] rounded-lg px-3 py-2 flex justify-between cursor-pointer"
                    >
                      <span className="text-white font-medium">
                        <span className="font-mono-num text-cyan-400 mr-2">{m.id}</span>
                        {m.name}
                      </span>
                      <span className="font-mono-num text-slate-300">${m.capitalNum.toFixed(1)}M</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        );
      }

      case 'fix-session': {
        const s = state.fixSessions.find((x) => x.id === target.id);
        if (!s) return <div className="p-6 text-xs text-slate-400">FIX session not found.</div>;
        return (
          <div className="space-y-4 text-xs">
            <div className="flex items-start justify-between">
              <div>
                <div className="text-[11px] font-mono-num text-cyan-400">FIX 4.4 / TLS 1.3 Tunnel</div>
                <h3 className="text-lg font-bold font-mono-num text-white mt-0.5">{s.name}</h3>
                <p className="font-mono-num text-slate-400">
                  {s.senderCompId} → {s.targetCompId}
                </p>
              </div>
              <span
                className={`text-xs font-bold ${
                  s.status === 'Connected' ? 'text-emerald-400' : 'text-rose-400'
                }`}
              >
                {s.status}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-3 font-mono-num">
              <div className="bg-[#0c1322] border border-[#1e293b] rounded-lg p-3">
                <div className="text-[10px] font-sans text-slate-400">Socket Endpoint</div>
                <div className="text-xs font-bold text-white mt-1">{s.host}</div>
              </div>
              <div className="bg-[#0c1322] border border-[#1e293b] rounded-lg p-3">
                <div className="text-[10px] font-sans text-slate-400">RTT Latency</div>
                <div className="text-base font-bold text-emerald-400 mt-0.5">
                  {s.latencyMs.toFixed(2)}ms
                </div>
              </div>
              <div className="bg-[#0c1322] border border-[#1e293b] rounded-lg p-3">
                <div className="text-[10px] font-sans text-slate-400">Heartbeat Interval</div>
                <div className="text-base font-bold text-cyan-400 mt-0.5">{s.hbSec}s</div>
              </div>
            </div>

            <div className="bg-[#0c1322] border border-[#1e293b] rounded-lg p-3.5 space-y-1.5">
              <div className="flex justify-between">
                <span className="text-slate-300 font-semibold">HeartBtInt (Tag 108) Interval</span>
                <span className="font-mono-num text-cyan-400">{s.hbSec} sec</span>
              </div>
              <input
                type="range"
                min="5"
                max="60"
                step="5"
                value={s.hbSec}
                onChange={(e) => onUpdateFixHeartbeat(s.id, parseInt(e.target.value, 10))}
                className="w-full accent-cyan-400 cursor-pointer"
              />
            </div>

            <div className="flex flex-wrap justify-between gap-2 pt-2 border-t border-[#1e293b]">
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => onTestFixPing(s.id)}
                  className="px-3.5 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white font-semibold cursor-pointer"
                >
                  Send TestRequest (35=1)
                </button>
                <button
                  type="button"
                  onClick={() => onToggleFixSession(s.id)}
                  className="px-3.5 py-2 rounded-lg bg-[#151f32] hover:bg-slate-800 border border-slate-700 text-slate-200 font-semibold cursor-pointer"
                >
                  {s.status === 'Connected' ? 'Disconnect Session' : 'Connect Session'}
                </button>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-lg bg-slate-800 text-slate-200 cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        );
      }

      case 'signal-feed': {
        const f = state.signalFeeds.find((x) => x.id === target.id);
        if (!f) return <div className="p-6 text-xs text-slate-400">Signal feed not found.</div>;
        return (
          <div className="space-y-4 text-xs">
            <div className="flex items-start justify-between">
              <div>
                <div className="text-[11px] font-mono-num text-cyan-400">{f.id} · Ingress Adapter</div>
                <h3 className="text-lg font-bold text-white mt-0.5">{f.name}</h3>
                <p className="font-mono-num text-slate-400">{f.protocol}</p>
              </div>
              <span
                className={`text-xs font-bold ${f.active ? 'text-emerald-400' : 'text-slate-400'}`}
              >
                {f.active ? 'ENABLED' : 'DISABLED'}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-3 font-mono-num">
              <div className="bg-[#0c1322] border border-[#1e293b] rounded-lg p-3">
                <div className="text-[10px] font-sans text-slate-400">Throughput</div>
                <div className="text-sm font-bold text-white mt-1">{f.throughput}</div>
              </div>
              <div className="bg-[#0c1322] border border-[#1e293b] rounded-lg p-3">
                <div className="text-[10px] font-sans text-slate-400">Ingress Hop</div>
                <div className="text-sm font-bold text-emerald-400 mt-1">{f.latency}</div>
              </div>
              <div className="bg-[#0c1322] border border-[#1e293b] rounded-lg p-3">
                <div className="text-[10px] font-sans text-slate-400">Packet Loss</div>
                <div className="text-sm font-bold text-cyan-400 mt-1">0.000%</div>
              </div>
            </div>
            <div className="flex flex-wrap justify-between gap-2 pt-2 border-t border-[#1e293b]">
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => onToggleSignalFeed(f.id)}
                  className="px-3.5 py-2 rounded-lg bg-[#151f32] hover:bg-slate-800 border border-slate-700 text-white font-semibold cursor-pointer"
                >
                  {f.active ? 'Disable Adapter' : 'Enable Adapter'}
                </button>
                <button
                  type="button"
                  onClick={onInjectExecution}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white font-semibold cursor-pointer"
                >
                  <Zap className="w-3.5 h-3.5" />
                  Inject Test Signal
                </button>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-lg bg-slate-800 text-slate-200 cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        );
      }

      case 'routing-rule': {
        const r = state.routingMatrix.find((x) => x.id === target.id);
        if (!r) return <div className="p-6 text-xs text-slate-400">Routing rule not found.</div>;
        return (
          <div className="space-y-4 text-xs">
            <div>
              <div className="text-[11px] font-mono-num text-cyan-400">
                {r.id} · Smart Order Routing Rule
              </div>
              <h3 className="text-lg font-bold text-white mt-0.5">{r.lp}</h3>
              <button
                type="button"
                onClick={() => onInspect({ type: 'master-account', id: r.masterId })}
                className="text-cyan-400 hover:underline inline-flex items-center gap-1 cursor-pointer mt-0.5"
              >
                Master Pool: {r.masterId}
                <ArrowUpRight className="w-3 h-3" />
              </button>
            </div>
            <div className="bg-[#0c1322] border border-[#1e293b] rounded-lg p-4 space-y-3">
              <div>
                <label className="block text-slate-400 mb-1">Partial-Fill Distribution</label>
                <select
                  value={r.partialFillMode}
                  onChange={(e) => onUpdateRoutingRule(r.id, { partialFillMode: e.target.value })}
                  className="w-full bg-[#090e1a] border border-slate-700 rounded-lg px-3 py-2 text-white cursor-pointer"
                >
                  {['Proportional Pro-Rata', 'Fill-or-Kill Sweep', 'Sequential Waterfall'].map(
                    (m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    )
                  )}
                </select>
              </div>
              <div>
                <div className="flex justify-between mb-1">
                  <span className="text-slate-400">Retry Timeout Window</span>
                  <span className="font-mono-num text-cyan-400 font-bold">{r.retryMs}ms</span>
                </div>
                <input
                  type="range"
                  min="5"
                  max="100"
                  step="5"
                  value={r.retryMs}
                  onChange={(e) =>
                    onUpdateRoutingRule(r.id, { retryMs: parseInt(e.target.value, 10) })
                  }
                  className="w-full accent-cyan-400 cursor-pointer"
                />
              </div>
              <div>
                <div className="flex justify-between mb-1">
                  <span className="text-slate-400">Max Slippage Tolerance</span>
                  <span className="font-mono-num text-amber-400 font-bold">
                    {r.maxSlippagePips} pips
                  </span>
                </div>
                <input
                  type="range"
                  min="0.2"
                  max="5.0"
                  step="0.1"
                  value={r.maxSlippagePips}
                  onChange={(e) =>
                    onUpdateRoutingRule(r.id, { maxSlippagePips: parseFloat(e.target.value) })
                  }
                  className="w-full accent-amber-400 cursor-pointer"
                />
              </div>
            </div>
          </div>
        );
      }

      case 'dlq-order': {
        const d = state.deadLetterQueue.find((x) => x.id === target.id);
        if (!d)
          return (
            <div className="p-6 text-xs text-slate-400">
              Dead-letter order already resolved or dismissed.
            </div>
          );
        return (
          <div className="space-y-4 text-xs">
            <div>
              <div className="text-[11px] font-mono-num text-amber-400">{d.id} · Dead-Letter Trace</div>
              <h3 className="text-lg font-bold font-mono-num text-white mt-0.5">
                {d.side} {d.lots} {d.symbol}
              </h3>
              <p className="text-rose-400 mt-1">Rejection Reason: {d.reason}</p>
            </div>
            <div className="bg-[#0c1322] border border-[#1e293b] rounded-lg p-3.5 font-mono-num space-y-1.5">
              <div className="flex justify-between">
                <span className="text-slate-400">Timestamp:</span>
                <span className="text-white">{d.time}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Target Sub-Account:</span>
                <button
                  type="button"
                  onClick={() => onInspect({ type: 'sub-account', id: d.subId })}
                  className="text-cyan-400 hover:underline cursor-pointer"
                >
                  {d.subId} →
                </button>
              </div>
            </div>
            <div className="flex justify-between pt-2 border-t border-[#1e293b]">
              <button
                type="button"
                onClick={() => {
                  onDismissDlq(d.id);
                  onClose();
                }}
                className="px-3.5 py-2 rounded-lg bg-slate-800 text-slate-300 cursor-pointer"
              >
                Dismiss Entry
              </button>
              <button
                type="button"
                onClick={() => {
                  onRetryDlq(d.id);
                  onClose();
                }}
                className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold cursor-pointer"
              >
                Retry Execution Now
              </button>
            </div>
          </div>
        );
      }

      case 'latency-hop': {
        return (
          <div className="space-y-4 text-xs">
            <div>
              <div className="text-[11px] font-mono-num text-cyan-400">Pipeline Stage Telemetry</div>
              <h3 className="text-base font-bold text-white mt-0.5">{target.stage}</h3>
            </div>
            <div className="grid grid-cols-3 gap-3 font-mono-num">
              <div className="bg-[#0c1322] border border-[#1e293b] rounded-lg p-3">
                <div className="text-[10px] font-sans text-slate-400">Median (P50)</div>
                <div className="text-base font-bold text-cyan-400 mt-0.5">{target.p50}</div>
              </div>
              <div className="bg-[#0c1322] border border-[#1e293b] rounded-lg p-3">
                <div className="text-[10px] font-sans text-slate-400">Tail (P99)</div>
                <div className="text-base font-bold text-emerald-400 mt-0.5">{target.p99}</div>
              </div>
              <div className="bg-[#0c1322] border border-[#1e293b] rounded-lg p-3">
                <div className="text-[10px] font-sans text-slate-400">SLA Status</div>
                <div className="text-base font-bold text-white mt-0.5">{target.status}</div>
              </div>
            </div>
            <div className="bg-[#0c1322] border border-[#1e293b] rounded-lg p-3.5 font-mono-num space-y-1.5 text-[11px]">
              <div className="flex justify-between">
                <span className="text-slate-400">Kernel Bypass / Solarflare NIC:</span>
                <span className="text-emerald-400">Enabled (OpenOnload)</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Ring Buffer Saturation:</span>
                <span className="text-white">0.8%</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">CPU Core Pinning:</span>
                <span className="text-cyan-400">Isolated NUMA Node 0</span>
              </div>
            </div>
          </div>
        );
      }

      case 'symbol-mapping': {
        const m = state.symbolMappings.find((x) => x.id === target.id);
        if (!m) return <div className="p-6 text-xs text-slate-400">Mapping not found.</div>;
        return (
          <div className="space-y-4 text-xs">
            <div className="flex items-start justify-between">
              <div>
                <div className="text-[11px] font-mono-num text-cyan-400">Symbol Translation Rule</div>
                <h3 className="text-lg font-bold font-mono-num text-white mt-0.5">
                  {m.masterSymbol} → <span className="text-cyan-400">{m.slaveSymbol}</span>
                </h3>
                <p className="text-slate-400">Target Broker: {m.slaveBroker}</p>
              </div>
              <button
                type="button"
                onClick={() => onToggleSymbolMapping(m.id)}
                className={`px-3 py-1.5 rounded-lg font-semibold border cursor-pointer ${
                  m.active
                    ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/40'
                    : 'bg-slate-800 text-slate-400 border-slate-700'
                }`}
              >
                {m.active ? 'Active' : 'Disabled'}
              </button>
            </div>
            <div className="grid grid-cols-3 gap-3 font-mono-num">
              <div className="bg-[#0c1322] border border-[#1e293b] rounded-lg p-3">
                <div className="text-[10px] font-sans text-slate-400">Multiplier</div>
                <div className="text-base font-bold text-white">{m.contractMult.toFixed(2)}x</div>
              </div>
              <div className="bg-[#0c1322] border border-[#1e293b] rounded-lg p-3">
                <div className="text-[10px] font-sans text-slate-400">Volume Step</div>
                <div className="text-base font-bold text-cyan-400">{m.lotStep.toFixed(2)}</div>
              </div>
              <div className="bg-[#0c1322] border border-[#1e293b] rounded-lg p-3">
                <div className="text-[10px] font-sans text-slate-400">Max Slippage</div>
                <div className="text-base font-bold text-amber-400">{m.maxSlippagePips}p</div>
              </div>
            </div>
            <div className="bg-[#0c1322] border border-[#1e293b] rounded-lg p-3.5 space-y-1.5">
              <div className="flex justify-between">
                <span className="text-slate-300 font-semibold">Max Slippage Guard (Pips)</span>
                <span className="font-mono-num text-amber-400 font-bold">
                  {m.maxSlippagePips} pips
                </span>
              </div>
              <input
                type="range"
                min="0.2"
                max="10.0"
                step="0.1"
                value={m.maxSlippagePips}
                onChange={(e) => onUpdateSymbolSlippage(m.id, parseFloat(e.target.value))}
                className="w-full accent-amber-400 cursor-pointer"
              />
            </div>
            <div className="flex justify-between pt-2 border-t border-[#1e293b]">
              <button
                type="button"
                onClick={() => onOpenEditSymbol(m.id)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white font-semibold cursor-pointer"
              >
                <Pencil className="w-3.5 h-3.5" />
                Edit Mapping
              </button>
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-lg bg-slate-800 text-slate-200 cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        );
      }

      case 'exposure-symbol': {
        const mappings = state.symbolMappings.filter((m) => m.masterSymbol === target.symbol);
        return (
          <div className="space-y-4 text-xs">
            <div>
              <div className="text-[11px] font-mono-num text-cyan-400">
                Symbol Risk &amp; VaR Breakdown
              </div>
              <h3 className="text-lg font-bold font-mono-num text-white mt-0.5">{target.symbol}</h3>
            </div>
            <div className="grid grid-cols-2 gap-3 font-mono-num">
              <div className="bg-[#0c1322] border border-[#1e293b] rounded-lg p-3">
                <div className="text-[10px] font-sans text-slate-400">Net Aggregated Lots</div>
                <div className="text-base font-bold text-white">{target.netLots}</div>
              </div>
              <div className="bg-[#0c1322] border border-[#1e293b] rounded-lg p-3">
                <div className="text-[10px] font-sans text-slate-400">Notional Value</div>
                <div className="text-base font-bold text-cyan-400">{target.notional}</div>
              </div>
              <div className="bg-[#0c1322] border border-[#1e293b] rounded-lg p-3">
                <div className="text-[10px] font-sans text-slate-400">1-Day 99% VaR</div>
                <div className="text-base font-bold text-amber-400">{target.var99}</div>
              </div>
              <div className="bg-[#0c1322] border border-[#1e293b] rounded-lg p-3">
                <div className="text-[10px] font-sans text-slate-400">Committee Cap Used</div>
                <div className="text-base font-bold text-emerald-400">{target.utilPct}%</div>
              </div>
            </div>
            {mappings.length > 0 && (
              <div className="space-y-1.5">
                <div className="text-[11px] font-bold uppercase text-slate-400">
                  Active Broker Symbol Translations
                </div>
                {mappings.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => onInspect({ type: 'symbol-mapping', id: m.id })}
                    className="w-full text-left bg-[#0c1322] hover:bg-[#151f32] border border-[#1e293b] rounded-lg px-3 py-2 flex justify-between cursor-pointer"
                  >
                    <span className="text-white">
                      {m.slaveBroker} → <strong className="text-cyan-400">{m.slaveSymbol}</strong>
                    </span>
                    <span className="font-mono-num text-slate-400">
                      Step {m.lotStep} · {m.maxSlippagePips}p
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        );
      }

      case 'risk-rule': {
        return (
          <div className="space-y-4 text-xs">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="text-[11px] font-mono-num text-cyan-400">
                  Compliance &amp; Risk Control Policy
                </div>
                <h3 className="text-base font-bold text-white mt-0.5">{target.title}</h3>
              </div>
              <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0" />
            </div>
            <p className="text-slate-300 leading-relaxed">{target.description}</p>
            <div className="bg-[#0c1322] border border-[#1e293b] rounded-lg p-3.5 font-mono-num text-emerald-400">
              Enforcement State: {target.statusText}
            </div>
          </div>
        );
      }

      case 'news-blackout': {
        const n = state.newsBlackouts.find((x) => x.id === target.id);
        if (!n) return <div className="p-6 text-xs text-slate-400">Blackout rule not found.</div>;
        return (
          <div className="space-y-4 text-xs">
            <div>
              <div className="text-[11px] font-mono-num text-cyan-400">
                {n.currency} · {n.impact} Impact Macro Blackout
              </div>
              <h3 className="text-lg font-bold text-white mt-0.5">{n.event}</h3>
            </div>
            <div className="bg-[#0c1322] border border-[#1e293b] rounded-lg p-4 space-y-3">
              <div>
                <label className="block text-slate-400 mb-1">Automated Trigger Action</label>
                <select
                  value={n.action}
                  onChange={(e) =>
                    onUpdateNewsBlackout(n.id, {
                      action: e.target.value as 'Pause Entries' | 'Flatten All',
                    })
                  }
                  className="w-full bg-[#090e1a] border border-slate-700 rounded-lg px-3 py-2 text-white cursor-pointer"
                >
                  <option value="Pause Entries">Pause Entries</option>
                  <option value="Flatten All">Flatten All</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <div className="flex justify-between mb-1">
                    <span className="text-slate-400">Pre-Release (min)</span>
                    <span className="font-mono-num text-cyan-400">-{n.preMin}m</span>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="30"
                    value={n.preMin}
                    onChange={(e) =>
                      onUpdateNewsBlackout(n.id, { preMin: parseInt(e.target.value, 10) })
                    }
                    className="w-full accent-cyan-400 cursor-pointer"
                  />
                </div>
                <div>
                  <div className="flex justify-between mb-1">
                    <span className="text-slate-400">Post-Release (min)</span>
                    <span className="font-mono-num text-cyan-400">+{n.postMin}m</span>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="30"
                    value={n.postMin}
                    onChange={(e) =>
                      onUpdateNewsBlackout(n.id, { postMin: parseInt(e.target.value, 10) })
                    }
                    className="w-full accent-cyan-400 cursor-pointer"
                  />
                </div>
              </div>
            </div>
            <div className="flex justify-between pt-2 border-t border-[#1e293b]">
              <button
                type="button"
                onClick={() => {
                  onDeleteNewsBlackout(n.id);
                  onClose();
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-red-500/15 hover:bg-red-500/25 border border-red-500/40 text-red-300 font-semibold cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Delete Rule
              </button>
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-lg bg-slate-800 text-slate-200 cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        );
      }

      case 'reconciliation-delta': {
        const o = state.orphanTrades.find((x) => x.id === target.id);
        if (!o) return <div className="p-6 text-xs text-slate-400">Delta record not found.</div>;
        return (
          <div className="space-y-4 text-xs">
            <div className="flex items-start justify-between">
              <div>
                <div className="text-[11px] font-mono-num text-cyan-400">
                  Position Reconciliation Delta
                </div>
                <h3 className="text-lg font-bold font-mono-num text-white mt-0.5">
                  {o.id} · {o.side} {o.lots} {o.symbol}
                </h3>
                <p className="text-slate-400 mt-0.5">Root Cause: {o.deltaReason}</p>
              </div>
              <span
                className={`font-semibold ${
                  o.status === 'Healed' ? 'text-emerald-400' : 'text-amber-400'
                }`}
              >
                {o.status}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-3 font-mono-num">
              <button
                type="button"
                onClick={() => onInspect({ type: 'sub-account', id: o.subAccount })}
                className="text-left bg-[#0c1322] hover:bg-[#151f32] border border-[#1e293b] rounded-lg p-3 cursor-pointer"
              >
                <div className="text-[10px] font-sans text-slate-400">Sub-Account Sleeve</div>
                <div className="text-sm font-bold text-cyan-400 mt-0.5">{o.subAccount} →</div>
              </button>
              <button
                type="button"
                onClick={() => onInspect({ type: 'master-account', id: o.masterId })}
                className="text-left bg-[#0c1322] hover:bg-[#151f32] border border-[#1e293b] rounded-lg p-3 cursor-pointer"
              >
                <div className="text-[10px] font-sans text-slate-400">Master Reference Pool</div>
                <div className="text-sm font-bold text-white mt-0.5">{o.masterId} →</div>
              </button>
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-[#1e293b]">
              {o.status === 'Desynced' ? (
                <button
                  type="button"
                  onClick={() => onHealOrphan(o.id)}
                  className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold cursor-pointer"
                >
                  Heal Ticket Parity Now
                </button>
              ) : (
                <span className="inline-flex items-center gap-1.5 text-emerald-400 font-semibold px-3 py-2">
                  <Check className="w-4 h-4" />
                  Position Synchronized
                </span>
              )}
            </div>
          </div>
        );
      }

      case 'execution-fill': {
        const ex = state.liveExecutions[target.index];
        if (!ex) return <div className="p-6 text-xs text-slate-400">Execution record unavailable.</div>;
        return (
          <div className="space-y-4 text-xs">
            <div>
              <div className="text-[11px] font-mono-num text-cyan-400">
                Execution Fan-Out Trace · {ex.time} UTC
              </div>
              <h3 className="text-lg font-bold font-mono-num text-white mt-0.5">
                <span className={ex.side === 'BUY' ? 'text-emerald-400' : 'text-rose-400'}>
                  {ex.side}
                </span>{' '}
                {ex.masterLots} {ex.symbol}
              </h3>
            </div>
            <div className="grid grid-cols-3 gap-3 font-mono-num">
              <div className="bg-[#0c1322] border border-[#1e293b] rounded-lg p-3">
                <div className="text-[10px] font-sans text-slate-400">Sub-Accounts Filled</div>
                <div className="text-base font-bold text-emerald-400">{ex.slavesFilled}</div>
              </div>
              <div className="bg-[#0c1322] border border-[#1e293b] rounded-lg p-3">
                <div className="text-[10px] font-sans text-slate-400">Route Latency</div>
                <div className="text-base font-bold text-cyan-400">{ex.latency}</div>
              </div>
              <div className="bg-[#0c1322] border border-[#1e293b] rounded-lg p-3">
                <div className="text-[10px] font-sans text-slate-400">Avg Slippage</div>
                <div className="text-base font-bold text-white">{ex.slippage}</div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onInspect({ type: 'master-account', id: ex.master })}
              className="w-full text-left bg-[#0c1322] hover:bg-[#151f32] border border-[#1e293b] rounded-lg p-3 flex items-center justify-between cursor-pointer"
            >
              <span>Inspect Origin Master Pool ({ex.master})</span>
              <ArrowUpRight className="w-4 h-4 text-cyan-400" />
            </button>
          </div>
        );
      }

      case 'audit-log': {
        const l = state.auditLogs[target.index];
        if (!l) return <div className="p-6 text-xs text-slate-400">Audit event not found.</div>;
        return (
          <div className="space-y-4 text-xs">
            <div>
              <div className="text-[11px] font-mono-num text-cyan-400">
                Immutable Audit Record · {l.ts}
              </div>
              <h3 className="text-base font-bold text-white mt-0.5">
                [{l.module}] · {l.severity}
              </h3>
            </div>
            <div className="bg-[#0c1322] border border-[#1e293b] rounded-lg p-3.5 space-y-2">
              <div className="text-slate-200 leading-relaxed">{l.message}</div>
              <div className="font-mono-num text-[11px] text-slate-400 pt-2 border-t border-[#1e293b]">
                Actor / Target: <span className="text-cyan-400">{l.actor}</span>
              </div>
            </div>
          </div>
        );
      }

      case 'report': {
        const r = state.reports.find((x) => x.id === target.id);
        if (!r) return <div className="p-6 text-xs text-slate-400">Report not found.</div>;
        return (
          <div className="space-y-4 text-xs">
            <div className="flex items-start justify-between">
              <div>
                <div className="text-[11px] font-mono-num text-cyan-400">
                  {r.id} · {r.type} · {r.frequency}
                </div>
                <h3 className="text-lg font-bold text-white mt-0.5">{r.name}</h3>
                <p className="text-slate-400 font-mono-num mt-0.5">
                  Last Executed: {r.lastRun} · Status: {r.status}
                </p>
              </div>
            </div>
            <div className="bg-[#0c1322] border border-[#1e293b] rounded-lg overflow-hidden">
              <table className="w-full text-left text-[11px] font-mono-num">
                <thead>
                  <tr className="border-b border-[#1e293b] text-slate-400">
                    <th className="py-2 px-3">Pool</th>
                    <th className="py-2 px-3 text-right">AUM ($M)</th>
                    <th className="py-2 px-3 text-right">Subs</th>
                    <th className="py-2 px-3 text-right">Avg Slippage</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1e293b]">
                  {state.masterAccounts.slice(0, 4).map((m) => (
                    <tr key={m.id}>
                      <td className="py-2 px-3 text-cyan-400">{m.id}</td>
                      <td className="py-2 px-3 text-right text-white">${m.capitalNum.toFixed(1)}M</td>
                      <td className="py-2 px-3 text-right text-slate-300">{m.linkedSubs}</td>
                      <td className="py-2 px-3 text-right text-emerald-400">-0.12 bps</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="flex justify-between pt-2 border-t border-[#1e293b]">
              <button
                type="button"
                onClick={() => onRunReportNow(r.id)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#151f32] hover:bg-slate-800 border border-slate-700 text-cyan-400 font-semibold cursor-pointer"
              >
                <Play className="w-3.5 h-3.5" />
                Re-Run Now
              </button>
              <button
                type="button"
                onClick={() => onDownloadReport(r.name.replace(/[^a-zA-Z0-9]/g, '_'))}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                Export CSV
              </button>
            </div>
          </div>
        );
      }

      case 'api-endpoint': {
        const k = state.apiEndpoints.find((x) => x.id === target.id);
        if (!k) return <div className="p-6 text-xs text-slate-400">API key not found.</div>;
        return (
          <div className="space-y-4 text-xs">
            <div>
              <div className="text-[11px] font-mono-num text-cyan-400">
                {k.id} · Scope: {k.scope}
              </div>
              <h3 className="text-lg font-bold text-white mt-0.5">{k.label}</h3>
            </div>
            <div className="bg-[#0c1322] border border-[#1e293b] rounded-lg p-3.5 font-mono-num space-y-2">
              <div className="text-slate-400">
                Endpoint: <span className="text-white break-all">{k.endpoint}</span>
              </div>
              <div className="text-slate-400">
                Secret: <span className="text-emerald-400 break-all">{k.key}</span>
              </div>
              <div className="text-slate-400">
                Transport: <span className="text-cyan-400">TLS 1.3 · Mutual mTLS Ready</span>
              </div>
            </div>
            <div className="flex justify-between pt-2 border-t border-[#1e293b]">
              <button
                type="button"
                onClick={() => onCopyKey(k.key)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#151f32] hover:bg-slate-800 border border-slate-700 text-white font-semibold cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" />
                Copy Secret
              </button>
              <button
                type="button"
                onClick={() => onRotateApiKey(k.id)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-amber-600/20 hover:bg-amber-600/30 border border-amber-500/40 text-amber-300 font-semibold cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Rotate Secret Key
              </button>
            </div>
          </div>
        );
      }

      case 'user': {
        const u = state.users.find((x) => x.id === target.id);
        if (!u) return <div className="p-6 text-xs text-slate-400">Operator not found.</div>;
        return (
          <div className="space-y-4 text-xs">
            <div>
              <div className="text-[11px] font-mono-num text-cyan-400">{u.id} · Desk Operator</div>
              <h3 className="text-lg font-bold text-white mt-0.5">{u.name}</h3>
              <p className="font-mono-num text-slate-400">{u.email}</p>
            </div>
            <div className="bg-[#0c1322] border border-[#1e293b] rounded-lg p-4 space-y-3">
              <div>
                <label className="block text-slate-400 mb-1">Assigned RBAC Role</label>
                <select
                  value={u.role}
                  onChange={(e) => onUpdateUserRole(u.id, e.target.value)}
                  className="w-full bg-[#090e1a] border border-slate-700 rounded-lg px-3 py-2 text-cyan-300 cursor-pointer"
                >
                  {['Tier-1 Admin', 'Risk Officer', 'Execution Trader', 'Read-Only Auditor'].map(
                    (r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    )
                  )}
                </select>
              </div>
              <div className="flex justify-between font-mono-num text-[11px]">
                <span className="text-slate-400">2FA Hardware:</span>
                <span className="text-emerald-400">{u.twoFactor}</span>
              </div>
              <div className="flex justify-between font-mono-num text-[11px]">
                <span className="text-slate-400">Session Activity:</span>
                <span className="text-white">{u.lastActive}</span>
              </div>
            </div>
            <div className="flex justify-between pt-2 border-t border-[#1e293b]">
              <button
                type="button"
                onClick={() => onRevokeUserSession(u.id)}
                className="px-3.5 py-2 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/40 text-rose-300 font-semibold cursor-pointer"
              >
                Revoke Active Session
              </button>
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-lg bg-slate-800 text-slate-200 cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        );
      }

      case 'module-status': {
        return (
          <div className="space-y-4 text-xs">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="text-[11px] font-mono-num text-cyan-400">
                  Module Telemetry &amp; Health Diagnostics
                </div>
                <h3 className="text-base font-bold text-white mt-0.5">{target.title}</h3>
                <p className="text-slate-400 mt-1">{target.subtitle}</p>
              </div>
              <Activity className="w-5 h-5 text-cyan-400 shrink-0" />
            </div>

            <div className="grid grid-cols-2 gap-3 font-mono-num">
              <div className="bg-[#0c1322] border border-[#1e293b] rounded-lg p-3">
                <div className="text-[10px] font-sans text-slate-400">Module Status</div>
                <div className="text-sm font-bold text-cyan-400 mt-0.5">{target.badgeText}</div>
              </div>
              <div className="bg-[#0c1322] border border-[#1e293b] rounded-lg p-3">
                <div className="text-[10px] font-sans text-slate-400">Engine State</div>
                <div
                  className={`text-sm font-bold mt-0.5 ${
                    state.emergencyHalted
                      ? 'text-red-400'
                      : state.globalCopying
                        ? 'text-emerald-400'
                        : 'text-amber-400'
                  }`}
                >
                  {state.emergencyHalted
                    ? 'HALTED'
                    : state.globalCopying
                      ? 'COPYING ACTIVE'
                      : 'PAUSED'}
                </div>
              </div>
              <div className="bg-[#0c1322] border border-[#1e293b] rounded-lg p-3">
                <div className="text-[10px] font-sans text-slate-400">Avg Routing Latency</div>
                <div className="text-sm font-bold text-white mt-0.5">
                  {state.latency.toFixed(2)}ms
                </div>
              </div>
              <div className="bg-[#0c1322] border border-[#1e293b] rounded-lg p-3">
                <div className="text-[10px] font-sans text-slate-400">Active FIX Sessions</div>
                <div className="text-sm font-bold text-emerald-400 mt-0.5">
                  {state.fixSessions.filter((f) => f.status === 'Connected').length}/
                  {state.fixSessions.length} Online
                </div>
              </div>
            </div>

            <div className="flex flex-wrap justify-between gap-2 pt-2 border-t border-[#1e293b]">
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={onToggleMasterExecution}
                  className="px-3.5 py-2 rounded-lg bg-[#151f32] hover:bg-slate-800 border border-slate-700 text-white font-semibold cursor-pointer"
                >
                  {state.globalCopying ? 'Pause Copying' : 'Activate Copying'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenEmergencyModal();
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-red-600/20 hover:bg-red-600/30 border border-red-500/40 text-red-300 font-semibold cursor-pointer"
                >
                  <AlertTriangle className="w-3.5 h-3.5" />
                  Emergency Flatten
                </button>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-lg bg-slate-800 text-slate-200 cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        );
      }

      case 'analytics-cell': {
        const cellKey = `${target.weekday}|${target.timeBlock}`;
        const net = target.trades.reduce((acc, t) => acc + t.pnl, 0);
        const wins = target.trades.filter((t) => t.pnl >= 0).length;
        const wr = target.trades.length > 0 ? (wins / target.trades.length) * 100 : 0;
        const avg = target.trades.length > 0 ? net / target.trades.length : 0;
        const avgSlip =
          target.trades.length > 0
            ? target.trades.reduce((acc, t) => acc + t.slippageBps, 0) / target.trades.length
            : 0;

        return (
          <div className="space-y-4 text-xs">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <div className="text-[11px] font-mono-num text-amber-400 font-semibold">
                  Timing Matrix Cell · America/New_York
                </div>
                <h3 className="text-lg font-bold text-white mt-0.5">
                  {target.weekday} · {target.timeBlock} Window
                </h3>
                <p className="text-slate-400">
                  {target.trades.length} executed {target.trades.length === 1 ? 'trade' : 'trades'} inside
                  this time block. Click any trade row to inspect full routing telemetry.
                </p>
              </div>
              {target.onToggleExclude && (
                <button
                  type="button"
                  onClick={() => {
                    target.onToggleExclude?.(cellKey);
                    onClose();
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                    target.isExcluded
                      ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40'
                      : 'bg-amber-500/15 text-amber-300 border-amber-500/40 hover:bg-amber-500/25'
                  }`}
                >
                  {target.isExcluded ? 'Restore Block in Sample' : `Simulate Exclude ${target.weekday} ${target.timeBlock}`}
                </button>
              )}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 font-mono-num">
              <div className="bg-[#0c1322] border border-[#1e293b] rounded-lg p-3">
                <div className="text-[10px] font-sans text-slate-400">Cell Net PnL</div>
                <div
                  className={`text-base font-bold mt-0.5 ${
                    net >= 0 ? 'text-emerald-400' : 'text-rose-400'
                  }`}
                >
                  {formatSignedCurrency(net)}
                </div>
              </div>
              <div className="bg-[#0c1322] border border-[#1e293b] rounded-lg p-3">
                <div className="text-[10px] font-sans text-slate-400">Avg PnL / Trade</div>
                <div
                  className={`text-base font-bold mt-0.5 ${
                    avg >= 0 ? 'text-emerald-400' : 'text-rose-400'
                  }`}
                >
                  {formatSignedCurrency(avg)}
                </div>
              </div>
              <div className="bg-[#0c1322] border border-[#1e293b] rounded-lg p-3">
                <div className="text-[10px] font-sans text-slate-400">Win Rate</div>
                <div className="text-base font-bold text-white mt-0.5">{wr.toFixed(1)}%</div>
              </div>
              <div className="bg-[#0c1322] border border-[#1e293b] rounded-lg p-3">
                <div className="text-[10px] font-sans text-slate-400">Avg Slippage</div>
                <div
                  className={`text-base font-bold mt-0.5 ${
                    avgSlip <= 0 ? 'text-emerald-400' : 'text-amber-400'
                  }`}
                >
                  {avgSlip > 0 ? `+${avgSlip.toFixed(2)}` : avgSlip.toFixed(2)} bps
                </div>
              </div>
            </div>

            <div className="border border-[#1e293b] rounded-lg overflow-hidden">
              <div className="bg-[#0c1322] px-3 py-2 border-b border-[#1e293b] font-semibold text-slate-300">
                Trades in {target.weekday} {target.timeBlock} ({target.trades.length})
              </div>
              {target.trades.length === 0 ? (
                <div className="p-4 text-slate-500">No trades recorded in this time window.</div>
              ) : (
                <div className="divide-y divide-[#1e293b]/70 font-mono-num">
                  {target.trades.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => onInspect({ type: 'analytics-trade', tradeId: t.id })}
                      className="w-full px-3 py-2.5 flex items-center justify-between gap-2 hover:bg-[#151f32] text-left cursor-pointer"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-cyan-400 font-semibold">{t.id}</span>
                          <span className="text-white font-bold">{t.symbol}</span>
                          <span
                            className={`text-[10px] font-bold ${
                              t.side === 'BUY' ? 'text-emerald-400' : 'text-rose-400'
                            }`}
                          >
                            {t.side}
                          </span>
                          <span className="text-[10px] text-slate-400 font-sans">{t.setup}</span>
                        </div>
                        <div className="text-[10.5px] text-slate-500 mt-0.5">
                          {formatDisplayDate(t.openDate)} {t.openTime} · {t.masterId} · {t.lots.toFixed(1)} lots
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <div
                          className={`font-bold ${t.pnl >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}
                        >
                          {formatSignedCurrency(t.pnl)}
                        </div>
                        <div className="text-[10px] text-slate-400">
                          {t.rMultiple >= 0 ? '+' : ''}
                          {t.rMultiple.toFixed(2)}R
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        );
      }

      case 'analytics-trade': {
        const trade = ANALYTICS_TRADES.find((t) => t.id === target.tradeId);
        if (!trade) {
          return <div className="p-6 text-xs text-slate-400">Trade ticket not found.</div>;
        }
        const master = state.masterAccounts.find((m) => m.id === trade.masterId);
        return (
          <div className="space-y-4 text-xs">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="text-[11px] font-mono-num text-cyan-400 font-semibold">
                  {trade.id} · {trade.session} Session · {trade.weekday} {trade.timeBlock}
                </div>
                <h3 className="text-lg font-bold text-white mt-0.5">
                  {trade.symbol} {trade.side} — {trade.setup}
                </h3>
                <p className="text-slate-400">
                  {formatDisplayDate(trade.openDate)} at {trade.openTime} EST
                </p>
              </div>
              <span
                className={`px-2.5 py-1 rounded text-[11px] font-semibold border ${
                  trade.ruleFollowed
                    ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40'
                    : 'bg-amber-500/15 text-amber-300 border-amber-500/40'
                }`}
              >
                {trade.ruleFollowed ? 'Rule Compliant' : trade.reviewTag}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 font-mono-num">
              <div className="bg-[#0c1322] border border-[#1e293b] rounded-lg p-3">
                <div className="text-[10px] font-sans text-slate-400">Realized PnL</div>
                <div
                  className={`text-base font-bold mt-0.5 ${
                    trade.pnl >= 0 ? 'text-emerald-400' : 'text-rose-400'
                  }`}
                >
                  {formatSignedCurrency(trade.pnl)}
                </div>
              </div>
              <div className="bg-[#0c1322] border border-[#1e293b] rounded-lg p-3">
                <div className="text-[10px] font-sans text-slate-400">R-Multiple</div>
                <div
                  className={`text-base font-bold mt-0.5 ${
                    trade.rMultiple >= 0 ? 'text-emerald-400' : 'text-rose-400'
                  }`}
                >
                  {trade.rMultiple >= 0 ? '+' : ''}
                  {trade.rMultiple.toFixed(2)}R
                </div>
              </div>
              <div className="bg-[#0c1322] border border-[#1e293b] rounded-lg p-3">
                <div className="text-[10px] font-sans text-slate-400">Slippage</div>
                <div
                  className={`text-base font-bold mt-0.5 ${
                    trade.slippageBps <= 0 ? 'text-emerald-400' : 'text-amber-400'
                  }`}
                >
                  {trade.slippageBps > 0 ? `+${trade.slippageBps.toFixed(2)}` : trade.slippageBps.toFixed(2)} bps
                </div>
              </div>
              <div className="bg-[#0c1322] border border-[#1e293b] rounded-lg p-3">
                <div className="text-[10px] font-sans text-slate-400">FIX Latency</div>
                <div className="text-base font-bold text-cyan-400 mt-0.5">
                  {trade.latencyMs.toFixed(2)}ms
                </div>
              </div>
            </div>

            <div className="bg-[#0c1322] border border-[#1e293b] rounded-lg p-3.5 space-y-2 font-mono-num text-[11px]">
              <div className="flex justify-between">
                <span className="text-slate-400 font-sans">Master Strategy Pool</span>
                <button
                  type="button"
                  onClick={() => onInspect({ type: 'master-account', id: trade.masterId })}
                  className="text-cyan-400 hover:underline font-semibold inline-flex items-center gap-1 cursor-pointer"
                >
                  {trade.masterId} {master ? `(${master.name})` : ''}
                  <ArrowUpRight className="w-3 h-3" />
                </button>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400 font-sans">Executed Size</span>
                <span className="text-white">{trade.lots.toFixed(2)} Lots</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400 font-sans">Entry / Exit Price</span>
                <span className="text-white">
                  {trade.entryPrice} → {trade.exitPrice}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400 font-sans">Review Classification</span>
                <span className="text-amber-300">{trade.reviewTag}</span>
              </div>
            </div>

            <div className="bg-[#0c1322] border border-[#1e293b] rounded-lg p-3.5">
              <div className="text-[11px] font-semibold text-slate-300 mb-1">
                Execution &amp; Post-Trade Memo
              </div>
              <p className="text-slate-400 leading-relaxed">{trade.notes}</p>
            </div>
          </div>
        );
      }

      case 'analytics-symbol-setup': {
        const net = target.trades.reduce((acc, t) => acc + t.pnl, 0);
        const wins = target.trades.filter((t) => t.pnl >= 0).length;
        const wr = target.trades.length > 0 ? (wins / target.trades.length) * 100 : 0;
        const avgR =
          target.trades.length > 0
            ? target.trades.reduce((acc, t) => acc + t.rMultiple, 0) / target.trades.length
            : 0;
        return (
          <div className="space-y-4 text-xs">
            <div>
              <div className="text-[11px] font-mono-num text-amber-400 font-semibold">
                {target.category} Attribution Drill-Down
              </div>
              <h3 className="text-lg font-bold text-white mt-0.5">{target.label}</h3>
              <p className="text-slate-400">
                Inspecting {target.trades.length} filtered executions matched to {target.label}.
              </p>
            </div>

            <div className="grid grid-cols-3 gap-3 font-mono-num">
              <div className="bg-[#0c1322] border border-[#1e293b] rounded-lg p-3">
                <div className="text-[10px] font-sans text-slate-400">Net PnL</div>
                <div
                  className={`text-base font-bold mt-0.5 ${
                    net >= 0 ? 'text-emerald-400' : 'text-rose-400'
                  }`}
                >
                  {formatSignedCurrency(net)}
                </div>
              </div>
              <div className="bg-[#0c1322] border border-[#1e293b] rounded-lg p-3">
                <div className="text-[10px] font-sans text-slate-400">Win Rate</div>
                <div className="text-base font-bold text-white mt-0.5">{wr.toFixed(1)}%</div>
              </div>
              <div className="bg-[#0c1322] border border-[#1e293b] rounded-lg p-3">
                <div className="text-[10px] font-sans text-slate-400">Avg R-Multiple</div>
                <div
                  className={`text-base font-bold mt-0.5 ${
                    avgR >= 0 ? 'text-emerald-400' : 'text-rose-400'
                  }`}
                >
                  {avgR >= 0 ? '+' : ''}
                  {avgR.toFixed(2)}R
                </div>
              </div>
            </div>

            <div className="border border-[#1e293b] rounded-lg overflow-hidden divide-y divide-[#1e293b]/70 font-mono-num">
              {target.trades.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => onInspect({ type: 'analytics-trade', tradeId: t.id })}
                  className="w-full px-3 py-2.5 flex items-center justify-between hover:bg-[#151f32] text-left cursor-pointer"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-cyan-400 font-semibold">{t.id}</span>
                      <span className="text-white font-bold">{t.symbol}</span>
                      <span className="text-[10px] text-slate-400 font-sans">{t.setup}</span>
                    </div>
                    <div className="text-[10.5px] text-slate-500 mt-0.5">
                      {formatDisplayDate(t.openDate)} {t.openTime} · {t.weekday} {t.timeBlock}
                    </div>
                  </div>
                  <span
                    className={`font-bold ${t.pnl >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}
                  >
                    {formatSignedCurrency(t.pnl)}
                  </span>
                </button>
              ))}
            </div>
          </div>
        );
      }
    }
  };

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Entity Inspection Drawer"
    >
      <div className="w-full max-w-xl bg-[#0b1220] border-l border-slate-700 h-full overflow-y-auto p-5 sm:p-6 shadow-2xl flex flex-col">
        <div className="flex items-center justify-between pb-3 mb-4 border-b border-[#1e293b]">
          <span className="text-[11px] font-mono-num font-bold uppercase tracking-wider text-slate-400">
            Institutional Inspector
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close inspector"
            className="p-1.5 rounded-md text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="flex-1">{renderContent()}</div>
      </div>
    </div>
  );
};
