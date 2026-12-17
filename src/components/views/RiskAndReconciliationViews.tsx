import React from 'react';
import { Check, Download, Plus, Trash2, Zap } from 'lucide-react';
import type { InspectionTarget } from '../InspectionDrawer';
import { ModuleHeader } from '../ModuleHeader';
import type { AppState, RiskControls, SectionId, SubViewId } from '../../types/copier';

interface RiskReconcileProps {
  state: AppState;
  onSelectSubView: (s: SectionId, v: SubViewId) => void;
  onUpdateRiskControl: <K extends keyof RiskControls>(key: K, val: RiskControls[K]) => void;
  onSimulateDdBreach: (subId: string) => void;
  onOpenAddNewsModal: () => void;
  onDeleteNewsBlackout: (id: string) => void;
  onHealSingleOrphan: (id: string) => void;
  onHealAllOrphans: () => void;
  onExportAuditLogsCSV: () => void;
  onInspect: (target: InspectionTarget) => void;
}

export const DrawdownSwitchesView: React.FC<
  Pick<
    RiskReconcileProps,
    'state' | 'onSelectSubView' | 'onUpdateRiskControl' | 'onSimulateDdBreach' | 'onInspect'
  >
> = ({ state, onSelectSubView, onUpdateRiskControl, onSimulateDdBreach, onInspect }) => {
  const rc = state.riskControls;
  return (
    <>
      <ModuleHeader
        title="Account-Level Drawdown Kill-Switches"
        subtitle="Automated daily & trailing equity drawdown breakers with instant position flattening"
        badgeText={`Daily Cap: ${rc.dailyEquityDdCap}%`}
        activeSubView={state.activeSubView}
        onSelectSubView={onSelectSubView}
        onInspect={onInspect}
      />
      <div className="glass-card rounded-xl p-5 space-y-4 text-xs">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-slate-400 mb-1">
              Global Daily Equity Drawdown Hard Limit:{' '}
              <strong className="font-mono-num text-rose-400">{rc.dailyEquityDdCap}%</strong>
            </label>
            <input
              type="range"
              min="1.0"
              max="10.0"
              step="0.1"
              value={rc.dailyEquityDdCap}
              onChange={(e) => onUpdateRiskControl('dailyEquityDdCap', parseFloat(e.target.value))}
              className="w-full accent-rose-500 cursor-pointer"
            />
          </div>
          <div>
            <label className="block text-slate-400 mb-1">
              Max Trailing Equity Drawdown Cap:{' '}
              <strong className="font-mono-num text-amber-400">{rc.maxTrailingDdCap}%</strong>
            </label>
            <input
              type="range"
              min="2.0"
              max="15.0"
              step="0.5"
              value={rc.maxTrailingDdCap}
              onChange={(e) => onUpdateRiskControl('maxTrailingDdCap', parseFloat(e.target.value))}
              className="w-full accent-amber-400 cursor-pointer"
            />
          </div>
        </div>

        <div className="overflow-x-auto pt-2">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#1e293b] text-slate-400 bg-[#0c1322]">
                <th className="py-2.5 px-3">Sub-Account</th>
                <th className="py-2.5 px-3">Client</th>
                <th className="py-2.5 px-3 text-right">Current Daily DD</th>
                <th className="py-2.5 px-3 text-right">Hard Cap</th>
                <th className="py-2.5 px-3 text-right">Simulate Breach Drill</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1e293b]/70 font-mono-num">
              {state.subAccounts.map((s) => (
                <tr
                  key={s.id}
                  onClick={() => onInspect({ type: 'sub-account', id: s.id })}
                  className="hover:bg-[#151f32] cursor-pointer"
                >
                  <td className="py-2.5 px-3 text-cyan-400 font-bold">{s.id}</td>
                  <td className="py-2.5 px-3 font-sans text-white">{s.client}</td>
                  <td
                    className={`py-2.5 px-3 text-right ${
                      s.dailyDd >= rc.dailyEquityDdCap
                        ? 'text-rose-400 font-bold'
                        : 'text-emerald-400'
                    }`}
                  >
                    {s.dailyDd.toFixed(2)}%
                  </td>
                  <td className="py-2.5 px-3 text-right text-slate-300">
                    {rc.dailyEquityDdCap.toFixed(2)}%
                  </td>
                  <td
                    className="py-2.5 px-3 text-right font-sans"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      type="button"
                      onClick={() => onSimulateDdBreach(s.id)}
                      className="px-2.5 py-1 rounded bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/40 text-rose-300 text-[11px] font-semibold cursor-pointer"
                    >
                      Test Kill-Switch
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
};

export const DropCopyRulesView: React.FC<
  Pick<RiskReconcileProps, 'state' | 'onSelectSubView' | 'onInspect'>
> = ({ state, onSelectSubView, onInspect }) => (
  <>
    <ModuleHeader
      title="FIX Drop-Copy & Regulatory Surveillance Rules"
      subtitle="Real-time MiFID II / SEC Rule 15c3-5 pre-trade fat-finger checks & independent risk mirror feeds"
      badgeText="Compliant"
      activeSubView={state.activeSubView}
      onSelectSubView={onSelectSubView}
      onInspect={onInspect}
    />
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
      <button
        type="button"
        onClick={() =>
          onInspect({
            type: 'risk-rule',
            id: 'sec-15c3-5',
            title: 'SEC 15c3-5 Pre-Trade Credit & Fat-Finger Filter',
            description:
              'Rejects any single master order exceeding 150 standard lots or $35M notional before sub-account fan-out across Equinix LD4, NY4, and TY3 nodes.',
            statusText: 'Enforced across all 4 nodes (0 violations)',
          })
        }
        className="text-left glass-card hover:border-cyan-500/40 rounded-xl p-5 space-y-2 transition-colors cursor-pointer"
      >
        <div className="font-bold text-white text-sm">
          SEC 15c3-5 Pre-Trade Credit &amp; Fat-Finger Filter
        </div>
        <p className="text-slate-400">
          Rejects any single master order exceeding 150 standard lots or $35M notional before
          sub-account fan-out.
        </p>
        <div className="text-emerald-400 font-mono-num pt-1">Enforced across all 4 nodes</div>
      </button>
      <button
        type="button"
        onClick={() =>
          onInspect({
            type: 'risk-rule',
            id: 'prime-drop-copy',
            title: 'Independent Prime Broker Drop-Copy Stream',
            description:
              'Mirrors every FIX ExecutionReport (35=8) asynchronously to external immutable regulatory surveillance archive via TLS 1.3.',
            statusText: 'Active · 0 unacked reports · 100.0% Sync',
          })
        }
        className="text-left glass-card hover:border-cyan-500/40 rounded-xl p-5 space-y-2 transition-colors cursor-pointer"
      >
        <div className="font-bold text-white text-sm">
          Independent Prime Broker Drop-Copy Stream
        </div>
        <p className="text-slate-400">
          Mirrors every ExecutionReport (35=8) asynchronously to external risk archive via TLS 1.3.
        </p>
        <div className="text-cyan-400 font-mono-num pt-1">0 unacked reports</div>
      </button>
    </div>
  </>
);

export const NewsBlackoutView: React.FC<
  Pick<
    RiskReconcileProps,
    'state' | 'onSelectSubView' | 'onOpenAddNewsModal' | 'onDeleteNewsBlackout' | 'onInspect'
  >
> = ({ state, onSelectSubView, onOpenAddNewsModal, onDeleteNewsBlackout, onInspect }) => (
  <>
    <ModuleHeader
      title="Economic Calendar News Blackout Windows"
      subtitle="Automated entry suspension or pre-release flattening ahead of Tier-1 macro announcements"
      badgeText={`${state.newsBlackouts.length} Rules`}
      activeSubView={state.activeSubView}
      onSelectSubView={onSelectSubView}
      onInspect={onInspect}
      actions={
        <button
          type="button"
          onClick={onOpenAddNewsModal}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
        >
          <Plus className="w-3.5 h-3.5" />
          Add Blackout Rule
        </button>
      }
    />
    <div className="glass-card rounded-xl overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-[#1e293b] text-slate-400 bg-[#0c1322]">
              <th className="py-3 px-4">Macro Event</th>
              <th className="py-3 px-4">Currency</th>
              <th className="py-3 px-4 font-mono-num">Window (Pre / Post)</th>
              <th className="py-3 px-4">Automated Action</th>
              <th className="py-3 px-4 text-right">Remove</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#1e293b]/70">
            {state.newsBlackouts.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-8 text-center text-slate-400">
                  No news blackout windows configured.
                </td>
              </tr>
            ) : (
              state.newsBlackouts.map((n) => (
                <tr
                  key={n.id}
                  onClick={() => onInspect({ type: 'news-blackout', id: n.id })}
                  className="hover:bg-[#151f32] cursor-pointer"
                >
                  <td className="py-3 px-4 font-semibold text-white">{n.event}</td>
                  <td className="py-3 px-4 font-mono-num text-cyan-400 font-bold">{n.currency}</td>
                  <td className="py-3 px-4 font-mono-num text-slate-300">
                    -{n.preMin}m / +{n.postMin}m
                  </td>
                  <td className="py-3 px-4">
                    <span
                      className={`text-[11px] font-semibold ${
                        n.action === 'Flatten All' ? 'text-rose-400' : 'text-amber-400'
                      }`}
                    >
                      {n.action}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right" onClick={(e) => e.stopPropagation()}>
                    <button
                      type="button"
                      onClick={() => onDeleteNewsBlackout(n.id)}
                      aria-label={`Remove ${n.event}`}
                      className="text-slate-400 hover:text-rose-400 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5 inline" />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  </>
);

export const LimitGuardsView: React.FC<
  Pick<RiskReconcileProps, 'state' | 'onSelectSubView' | 'onUpdateRiskControl' | 'onInspect'>
> = ({ state, onSelectSubView, onUpdateRiskControl, onInspect }) => {
  const rc = state.riskControls;
  return (
    <>
      <ModuleHeader
        title="Prop-Firm & Institutional Consistency Guards"
        subtitle="Execution jitter anti-clustering & single-trade profit contribution caps"
        badgeText="Guard Active"
        activeSubView={state.activeSubView}
        onSelectSubView={onSelectSubView}
        onInspect={onInspect}
      />
      <div className="glass-card rounded-xl p-5 max-w-3xl space-y-4 text-xs">
        <div className="flex items-center justify-between bg-[#0c1322] border border-[#1e293b] hover:border-cyan-500/40 rounded-lg p-3.5">
          <button
            type="button"
            onClick={() =>
              onInspect({
                type: 'risk-rule',
                id: 'prop-consistency-guard',
                title: 'Prop-Firm Consistency Score Guard',
                description: `Monitors profit attribution per ticket and throttles/alerts when any single copied trade exceeds ${rc.maxSingleTradeProfitPct}% of cumulative evaluation profit.`,
                statusText: rc.propConsistencyGuard
                  ? `Armed (${rc.maxSingleTradeProfitPct}% cap)`
                  : 'Disabled',
              })
            }
            className="text-left cursor-pointer pr-2"
          >
            <div className="font-bold text-white hover:text-cyan-400">
              Prop-Firm Consistency Score Guard
            </div>
            <div className="text-slate-400">
              Alert or scale down when a single trade exceeds {rc.maxSingleTradeProfitPct}% of
              period profit
            </div>
          </button>
          <input
            type="checkbox"
            aria-label="Prop-Firm Consistency Score Guard"
            checked={rc.propConsistencyGuard}
            onChange={(e) => onUpdateRiskControl('propConsistencyGuard', e.target.checked)}
            className="accent-cyan-400 w-4 h-4 cursor-pointer"
          />
        </div>
        <div className="flex items-center justify-between bg-[#0c1322] border border-[#1e293b] hover:border-cyan-500/40 rounded-lg p-3.5">
          <button
            type="button"
            onClick={() =>
              onInspect({
                type: 'risk-rule',
                id: 'micro-jitter',
                title: 'Randomized Micro-Jitter (15ms – 85ms)',
                description:
                  'Introduces cryptographically uniform sub-100ms dispatch dispersion across prop evaluation sleeves to prevent mirror-clustering detection.',
                statusText: rc.randomJitterEnabled ? 'Enabled (15-85ms window)' : 'Disabled',
              })
            }
            className="text-left cursor-pointer pr-2"
          >
            <div className="font-bold text-white hover:text-cyan-400">
              Randomized Micro-Jitter (15ms – 85ms)
            </div>
            <div className="text-slate-400">
              Prevent identical-millisecond timestamp clustering across prop evaluations
            </div>
          </button>
          <input
            type="checkbox"
            aria-label="Randomized Micro-Jitter"
            checked={rc.randomJitterEnabled}
            onChange={(e) => onUpdateRiskControl('randomJitterEnabled', e.target.checked)}
            className="accent-cyan-400 w-4 h-4 cursor-pointer"
          />
        </div>
      </div>
    </>
  );
};

export const ReconciliationHubView: React.FC<
  Pick<
    RiskReconcileProps,
    'state' | 'onSelectSubView' | 'onHealSingleOrphan' | 'onHealAllOrphans' | 'onInspect'
  >
> = ({ state, onSelectSubView, onHealSingleOrphan, onHealAllOrphans, onInspect }) => {
  const desynced = state.orphanTrades.filter((o) => o.status === 'Desynced').length;
  return (
    <>
      <ModuleHeader
        title="Master ↔ Sub-Account Position Reconciliation Hub"
        subtitle="Continuous state-diff polling detecting orphan tickets, partial-fill drift & requote mismatches"
        badgeText={desynced ? `${desynced} Deltas Detected` : '100% Parity'}
        activeSubView={state.activeSubView}
        onSelectSubView={onSelectSubView}
        onInspect={onInspect}
        actions={
          <button
            type="button"
            onClick={onHealAllOrphans}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
          >
            <Zap className="w-3.5 h-3.5" />
            Auto-Heal All Deltas
          </button>
        }
      />

      <div className="glass-card rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#1e293b] text-slate-400 bg-[#0c1322]">
                <th className="py-3 px-4">Delta ID</th>
                <th className="py-3 px-4">Sub-Account</th>
                <th className="py-3 px-4">Master Pool</th>
                <th className="py-3 px-4">Position Delta</th>
                <th className="py-3 px-4">Root Cause</th>
                <th className="py-3 px-4">State</th>
                <th className="py-3 px-4 text-right">Healer Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1e293b]/70 font-mono-num">
              {state.orphanTrades.map((o) => (
                <tr
                  key={o.id}
                  onClick={() => onInspect({ type: 'reconciliation-delta', id: o.id })}
                  className="hover:bg-[#151f32] cursor-pointer"
                >
                  <td className="py-3 px-4 font-bold text-cyan-400">{o.id}</td>
                  <td className="py-3 px-4 text-white">{o.subAccount}</td>
                  <td className="py-3 px-4 text-slate-300">{o.masterId}</td>
                  <td
                    className={`py-3 px-4 font-bold ${
                      o.side === 'BUY' ? 'text-emerald-400' : 'text-rose-400'
                    }`}
                  >
                    {o.side} {o.lots} {o.symbol}
                  </td>
                  <td className="py-3 px-4 font-sans text-slate-400">{o.deltaReason}</td>
                  <td className="py-3 px-4 font-sans">
                    <span
                      className={`text-[11px] font-semibold ${
                        o.status === 'Healed' ? 'text-emerald-400' : 'text-amber-400'
                      }`}
                    >
                      {o.status}
                    </span>
                  </td>
                  <td
                    className="py-3 px-4 text-right font-sans"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {o.status === 'Desynced' ? (
                      <button
                        type="button"
                        onClick={() => onHealSingleOrphan(o.id)}
                        className="px-3 py-1 rounded bg-cyan-600 hover:bg-cyan-500 text-white font-semibold cursor-pointer"
                      >
                        Heal Ticket
                      </button>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-emerald-400 text-[11px]">
                        <Check className="w-3.5 h-3.5" />
                        Synced
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
};

export const HeartbeatMonitorView: React.FC<
  Pick<RiskReconcileProps, 'state' | 'onSelectSubView' | 'onInspect'>
> = ({ state, onSelectSubView, onInspect }) => (
  <>
    <ModuleHeader
      title="Daemon & Bridge Heartbeat Monitor"
      subtitle="Continuous 250ms ping telemetry across FIX gateways, ZMQ sockets & sub-account brokers"
      badgeText="All Alive"
      activeSubView={state.activeSubView}
      onSelectSubView={onSelectSubView}
      onInspect={onInspect}
    />
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      {state.fixSessions.map((s) => (
        <button
          key={s.id}
          type="button"
          onClick={() => onInspect({ type: 'fix-session', id: s.id })}
          className="text-left glass-card hover:border-cyan-500/40 rounded-xl p-4 space-y-2 font-mono-num transition-colors cursor-pointer"
        >
          <div className="flex justify-between items-center">
            <span className="text-xs font-bold text-white">{s.name}</span>
            <span
              className={`w-2.5 h-2.5 rounded-full ${
                s.status === 'Connected' ? 'bg-emerald-400 animate-pulse-dot' : 'bg-rose-500'
              }`}
            />
          </div>
          <div className="text-[11px] text-slate-400">Endpoint: {s.host}</div>
          <div
            className={`text-xs ${
              s.status === 'Connected' ? 'text-emerald-400' : 'text-rose-400'
            }`}
          >
            {s.status === 'Connected'
              ? `Last Heartbeat: 0.2s ago (${s.latencyMs}ms)`
              : 'Session Disconnected'}
          </div>
        </button>
      ))}
    </div>
  </>
);

export const LiveAuditToolView: React.FC<
  Pick<RiskReconcileProps, 'state' | 'onSelectSubView' | 'onExportAuditLogsCSV' | 'onInspect'>
> = ({ state, onSelectSubView, onExportAuditLogsCSV, onInspect }) => {
  const q = state.searchQuery.toLowerCase();
  const rows = state.auditLogs.filter(
    (l) =>
      !q ||
      l.module.toLowerCase().includes(q) ||
      l.actor.toLowerCase().includes(q) ||
      l.message.toLowerCase().includes(q) ||
      l.severity.toLowerCase().includes(q)
  );

  return (
    <>
      <ModuleHeader
        title="Immutable System & Execution Audit Trail"
        subtitle="Chronological append-only ledger of all operator actions, kill-switches, FIX events & heals"
        badgeText={`${rows.length} Events`}
        activeSubView={state.activeSubView}
        onSelectSubView={onSelectSubView}
        onInspect={onInspect}
        actions={
          <button
            type="button"
            onClick={onExportAuditLogsCSV}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#151f32] hover:bg-slate-800 border border-slate-700 text-slate-200 text-xs font-semibold cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            Export Audit CSV
          </button>
        }
      />

      <div className="glass-card rounded-xl p-4 space-y-2 font-mono-num text-xs">
        {rows.length === 0 ? (
          <div className="py-8 text-center font-sans text-slate-400">
            No audit events match active search.
          </div>
        ) : (
          rows.map((l, idx) => {
            const trueIdx = state.auditLogs.indexOf(l);
            return (
              <button
                key={`${l.ts}-${idx}`}
                type="button"
                onClick={() => onInspect({ type: 'audit-log', index: trueIdx >= 0 ? trueIdx : idx })}
                className="w-full text-left bg-[#0c1322] hover:bg-[#151f32] border border-[#1e293b] hover:border-cyan-500/40 rounded-lg px-3.5 py-2.5 flex flex-wrap items-center gap-3 transition-colors cursor-pointer"
              >
                <span className="text-slate-500">{l.ts}</span>
                <span
                  className={`text-[10.5px] font-bold ${
                    l.severity === 'ERROR'
                      ? 'text-rose-400'
                      : l.severity === 'WARN'
                        ? 'text-amber-400'
                        : 'text-cyan-400'
                  }`}
                >
                  {l.severity}
                </span>
                <span className="text-emerald-400 font-semibold">[{l.module}]</span>
                <span className="text-slate-300 font-sans">{l.message}</span>
              </button>
            );
          })
        )}
      </div>
    </>
  );
};
