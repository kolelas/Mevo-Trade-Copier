import React from 'react';
import { AlertTriangle, Check, Copy, Download, Plus, RefreshCw, Zap } from 'lucide-react';
import { AttributionChart } from '../AnalyticsCharts';
import type { InspectionTarget } from '../InspectionDrawer';
import { ModuleHeader } from '../ModuleHeader';
import { MEVO_BRIDGE_EA_MQ5 } from '../../data/mevoBridgeEa';
import type { AppState, SectionId, SubViewId } from '../../types/copier';

interface ReportingSettingsProps {
  state: AppState;
  onSelectSubView: (s: SectionId, v: SubViewId) => void;
  onOpenCreateReportModal: () => void;
  onDownloadComplianceReport: (slug: string) => void;
  onCopyKey: (key: string) => void;
  onRotateApiKey: (id: string) => void;
  onUpdateFailoverThreshold: (val: number) => void;
  onTriggerFailoverDrill: () => void;
  onUpdateUserRole: (id: string, role: string) => void;
  onOpenAddUserModal: () => void;
  onOpenEmergencyModal: () => void;
  onRearmSystem: () => void;
  onInspect: (target: InspectionTarget) => void;
}

export const SlippageAnalyticsView: React.FC<
  Pick<ReportingSettingsProps, 'state' | 'onSelectSubView' | 'onInspect'>
> = ({ state, onSelectSubView, onInspect }) => (
  <>
    <ModuleHeader
      title="Transaction Cost Analysis (TCA) & Slippage Analytics"
      subtitle="Price improvement vs. adverse slippage across Prime LPs (in basis points)"
      badgeText="Avg: -0.12 bps"
      activeSubView={state.activeSubView}
      onSelectSubView={onSelectSubView}
      onInspect={onInspect}
    />
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      <button
        type="button"
        onClick={() =>
          onInspect({
            type: 'kpi',
            key: 'tca-improvement',
            title: 'Net Price Improvement (TCA)',
            value: '-0.12 bps',
            context: 'Saved $18,420 MTD across 1,840 institutional parent/child executions.',
          })
        }
        className="text-left glass-card hover:border-cyan-500/40 rounded-xl p-4 transition-colors cursor-pointer"
      >
        <div className="text-xs text-slate-400">Net Price Improvement</div>
        <div className="text-2xl font-bold font-mono-num text-emerald-400 mt-1">-0.12 bps</div>
        <div className="text-[11px] text-slate-400 mt-1">
          Saved $18,420 in execution costs MTD
        </div>
      </button>
      <button
        type="button"
        onClick={() =>
          onInspect({
            type: 'kpi',
            key: 'zero-slippage-rate',
            title: 'Zero-Slippage Fill Rate',
            value: '88.4%',
            context: '1,626 of 1,840 fills matched or beat exact master execution price.',
          })
        }
        className="text-left glass-card hover:border-cyan-500/40 rounded-xl p-4 transition-colors cursor-pointer"
      >
        <div className="text-xs text-slate-400">Zero-Slippage Fill Rate</div>
        <div className="text-2xl font-bold font-mono-num text-cyan-400 mt-1">88.4%</div>
        <div className="text-[11px] text-slate-400 mt-1">
          1,626 of 1,840 fills at exact master price
        </div>
      </button>
      <button
        type="button"
        onClick={() =>
          onInspect({
            type: 'kpi',
            key: 'best-venue',
            title: 'Best Performing Liquidity Venue',
            value: 'LMAX Prime LD4',
            context: 'Delivered -0.16 bps positive price improvement with 0.31ms RTT.',
          })
        }
        className="text-left glass-card hover:border-cyan-500/40 rounded-xl p-4 transition-colors cursor-pointer"
      >
        <div className="text-xs text-slate-400">Best Performing Venue</div>
        <div className="text-2xl font-bold font-mono-num text-white mt-1">LMAX Prime LD4</div>
        <div className="text-[11px] text-emerald-400 mt-1">
          Avg -0.16 bps positive slippage
        </div>
      </button>
    </div>
  </>
);

export const ProfitAttributionView: React.FC<
  Pick<ReportingSettingsProps, 'state' | 'onSelectSubView' | 'onInspect'>
> = ({ state, onSelectSubView, onInspect }) => (
  <>
    <ModuleHeader
      title="Multi-Account Profit & Loss Attribution"
      subtitle="Gross alpha vs. net execution parity & commission drag across institutional sleeves"
      badgeText="Parity 99.94%"
      activeSubView={state.activeSubView}
      onSelectSubView={onSelectSubView}
      onInspect={onInspect}
    />
    <div className="glass-card rounded-xl p-5 space-y-3">
      <div className="text-xs font-bold text-white">Net PnL vs. Execution Cost Trajectory</div>
      <div className="h-44 w-full">
        <AttributionChart />
      </div>
    </div>
  </>
);

export const ComplianceReportsView: React.FC<
  Pick<
    ReportingSettingsProps,
    | 'state'
    | 'onSelectSubView'
    | 'onOpenCreateReportModal'
    | 'onDownloadComplianceReport'
    | 'onInspect'
  >
> = ({
  state,
  onSelectSubView,
  onOpenCreateReportModal,
  onDownloadComplianceReport,
  onInspect,
}) => (
  <>
    <ModuleHeader
      title="Regulatory & Client Compliance Report Center"
      subtitle="Generate and export scheduled EOD PnL, TCA slippage & MiFID II audit statements"
      badgeText={`${state.reports.length} Reports`}
      activeSubView={state.activeSubView}
      onSelectSubView={onSelectSubView}
      onInspect={onInspect}
      actions={
        <button
          type="button"
          onClick={onOpenCreateReportModal}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
        >
          <Plus className="w-3.5 h-3.5" />
          Create New Report
        </button>
      }
    />
    <div className="glass-card rounded-xl overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-[#1e293b] text-slate-400 bg-[#0c1322]">
              <th className="py-3 px-4">Report Name</th>
              <th className="py-3 px-4">Category</th>
              <th className="py-3 px-4">Frequency</th>
              <th className="py-3 px-4">Last Generated</th>
              <th className="py-3 px-4 text-right">Download</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#1e293b]/70">
            {state.reports.map((r) => (
              <tr
                key={r.id}
                onClick={() => onInspect({ type: 'report', id: r.id })}
                className="hover:bg-[#151f32] cursor-pointer"
              >
                <td className="py-3 px-4 font-semibold text-white">{r.name}</td>
                <td className="py-3 px-4 text-cyan-400">{r.type}</td>
                <td className="py-3 px-4 text-slate-300">{r.frequency}</td>
                <td className="py-3 px-4 font-mono-num text-slate-400">{r.lastRun}</td>
                <td className="py-3 px-4 text-right" onClick={(e) => e.stopPropagation()}>
                  <button
                    type="button"
                    onClick={() =>
                      onDownloadComplianceReport(r.name.replace(/[^a-zA-Z0-9]/g, '_'))
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white font-semibold cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Export CSV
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

export const ApiFixEndpointsView: React.FC<
  Pick<
    ReportingSettingsProps,
    'state' | 'onSelectSubView' | 'onCopyKey' | 'onRotateApiKey' | 'onInspect'
  >
> = ({ state, onSelectSubView, onCopyKey, onRotateApiKey, onInspect }) => {
  const [testLoading, setTestLoading] = React.useState(false);
  const [testResponse, setTestResponse] = React.useState<string | null>(null);
  const [eaStatus, setEaStatus] = React.useState<{
    terminals: Array<{
      accountId: string;
      broker: string;
      equity: number;
      balance: number;
      positions: number;
      lastSeen: string;
      online: boolean;
    }>;
    recentSignals: Array<{
      id: string;
      symbol: string;
      side: string;
      lots: number;
      source: string;
      createdAt: string;
      ackedBy: Record<string, { broker: string; status: string; mt5Ticket: string }>;
    }>;
  }>({ terminals: [], recentSignals: [] });

  const refreshEaStatus = React.useCallback(async () => {
    try {
      const res = await fetch('/api/ea/status');
      if (res.ok) {
        const data = await res.json();
        setEaStatus({
          terminals: Array.isArray(data.terminals) ? data.terminals : [],
          recentSignals: Array.isArray(data.recentSignals) ? data.recentSignals : [],
        });
      }
    } catch {
      // Ignore transient polling failures
    }
  }, []);

  React.useEffect(() => {
    refreshEaStatus();
    const timer = setInterval(refreshEaStatus, 4000);
    return () => clearInterval(timer);
  }, [refreshEaStatus]);

  const handleTestWebhook = async () => {
    setTestLoading(true);
    setTestResponse(null);
    try {
      const res = await fetch('/api/webhook/signal', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          symbol: 'XAUUSD',
          side: 'BUY',
          lots: 0.1,
          masterId: 'MA-77401',
          source: 'Vela Indicator Test',
        }),
      });
      const data = await res.json();
      setTestResponse(JSON.stringify(data, null, 2));
      refreshEaStatus();
    } catch (err: unknown) {
      setTestResponse(err instanceof Error ? err.message : 'Webhook test failed');
    } finally {
      setTestLoading(false);
    }
  };

  const baseOrigin = window.location.origin;
  const webhookUrl = `${baseOrigin}/api/webhook/signal`;
  const configuredEaCode = React.useMemo(
    () => MEVO_BRIDGE_EA_MQ5.replace('https://YOUR-CLOUD-RUN-URL', baseOrigin),
    [baseOrigin]
  );

  const handleDownloadEa = () => {
    const blob = new Blob([configuredEaCode], { type: 'text/plain;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'MevoBridgeEA.mq5';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <>
      <ModuleHeader
        title="API Keys, FIX Gateway & Hosted MT5 EA Bridge"
        subtitle="Connect your hosted Exness & XM Expert Advisors to receive Vela strategy signals and report fills"
        badgeText={`${eaStatus.terminals.filter((t) => t.online).length} EA Online`}
        activeSubView={state.activeSubView}
        onSelectSubView={onSelectSubView}
        onInspect={onInspect}
      />
      <div className="space-y-4">
        {/* Vela -> Copier -> Hosted MT5 EA Architecture Card */}
        <div className="glass-card rounded-xl p-5 space-y-4 text-xs border border-cyan-500/30 bg-cyan-950/10">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
              <h3 className="font-bold text-white text-sm">
                Vela Indicator &amp; Hosted MT5 EA Signal Bridge (Exness / XM)
              </h3>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleDownloadEa}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white font-semibold cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                Download MevoBridgeEA.mq5
              </button>
              <button
                type="button"
                onClick={() => onCopyKey(configuredEaCode)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#151f32] hover:bg-slate-800 border border-slate-700 text-slate-200 font-semibold cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" />
                Copy MQL5 Code
              </button>
            </div>
          </div>

          <p className="text-slate-300 leading-relaxed">
            Attach <strong className="text-white">MevoBridgeEA.mq5</strong> inside your hosted Exness
            and XM MetaTrader 5 terminals (on Exness/XM Free VPS or Windows VPS). In MT5, go to{' '}
            <span className="font-mono-num text-cyan-300">
              Tools → Options → Expert Advisors → Allow WebRequest for listed URL
            </span>{' '}
            and add <span className="font-mono-num text-white">{baseOrigin}</span>.
          </p>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 font-mono-num">
            <div className="bg-[#090e1a] border border-[#1e293b] rounded-lg p-3 space-y-1.5">
              <div className="text-[10.5px] font-sans text-slate-400">
                Inbound Signal Webhook (from Vela Master EA / Alerts)
              </div>
              <div className="flex items-center gap-2">
                <span className="text-cyan-300 truncate flex-1">{webhookUrl}</span>
                <button
                  type="button"
                  onClick={() => onCopyKey(webhookUrl)}
                  className="px-2.5 py-1 rounded bg-[#151f32] hover:bg-slate-800 border border-slate-700 text-slate-200 font-sans cursor-pointer shrink-0"
                >
                  Copy
                </button>
                <button
                  type="button"
                  disabled={testLoading}
                  onClick={handleTestWebhook}
                  className="px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white font-sans font-semibold cursor-pointer shrink-0 disabled:opacity-50"
                >
                  {testLoading ? 'Queuing...' : 'Queue Test Signal'}
                </button>
              </div>
            </div>

            <div className="bg-[#090e1a] border border-[#1e293b] rounded-lg p-3 space-y-1.5">
              <div className="text-[10.5px] font-sans text-slate-400">
                Slave EA Poll Endpoint (Exness / XM MT5 Terminals)
              </div>
              <div className="flex items-center gap-2">
                <span className="text-emerald-300 truncate flex-1">
                  {baseOrigin}/api/ea/poll
                </span>
                <button
                  type="button"
                  onClick={() => onCopyKey(`${baseOrigin}/api/ea/poll`)}
                  className="px-2.5 py-1 rounded bg-[#151f32] hover:bg-slate-800 border border-slate-700 text-slate-200 font-sans cursor-pointer shrink-0"
                >
                  Copy
                </button>
              </div>
            </div>
          </div>

          {testResponse && (
            <div className="rounded-lg bg-[#070b14] border border-[#1e293b] p-3 font-mono-num text-[11px] text-emerald-300 whitespace-pre-wrap">
              {testResponse}
            </div>
          )}

          {/* Live Connected EAs & Queued Signals */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 pt-1">
            <div className="rounded-lg bg-[#090e1a] border border-[#1e293b] p-3 space-y-2">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-bold text-white">Connected MT5 EA Terminals</span>
                <span className="font-mono-num text-slate-400">
                  {eaStatus.terminals.length} registered
                </span>
              </div>
              {eaStatus.terminals.length === 0 ? (
                <div className="text-[11px] text-slate-500 py-2">
                  Waiting for Exness / XM EA heartbeat on /api/ea/poll...
                </div>
              ) : (
                <div className="space-y-1.5 font-mono-num text-[11px]">
                  {eaStatus.terminals.map((t) => (
                    <div
                      key={t.accountId}
                      className="flex items-center justify-between bg-[#0d1424] border border-[#1e293b] rounded px-2.5 py-1.5"
                    >
                      <div>
                        <span className="text-white font-bold">{t.accountId}</span>{' '}
                        <span className="text-cyan-400">({t.broker})</span>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="text-slate-300">${t.equity.toFixed(2)}</span>
                        <span className={t.online ? 'text-emerald-400' : 'text-amber-400'}>
                          {t.online ? 'ONLINE' : 'STALE'}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="rounded-lg bg-[#090e1a] border border-[#1e293b] p-3 space-y-2">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-bold text-white">EA Signal Queue</span>
                <span className="font-mono-num text-slate-400">
                  {eaStatus.recentSignals.length} recent
                </span>
              </div>
              {eaStatus.recentSignals.length === 0 ? (
                <div className="text-[11px] text-slate-500 py-2">
                  No signals queued yet. Click "Queue Test Signal" or trigger Vela.
                </div>
              ) : (
                <div className="space-y-1.5 font-mono-num text-[11px] max-h-36 overflow-y-auto">
                  {eaStatus.recentSignals.map((sig) => {
                    const ackCount = Object.keys(sig.ackedBy || {}).length;
                    return (
                      <div
                        key={sig.id}
                        className="flex items-center justify-between bg-[#0d1424] border border-[#1e293b] rounded px-2.5 py-1.5"
                      >
                        <div>
                          <span className="text-white font-bold">{sig.symbol}</span>{' '}
                          <span
                            className={sig.side === 'BUY' ? 'text-emerald-400' : 'text-rose-400'}
                          >
                            {sig.side} {sig.lots}
                          </span>{' '}
                          <span className="text-slate-500 text-[10px]">· {sig.source}</span>
                        </div>
                        <span className={ackCount > 0 ? 'text-emerald-400' : 'text-amber-300'}>
                          {ackCount > 0 ? `${ackCount} EA Ack` : 'Pending Poll'}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>

        {state.apiEndpoints.map((k) => (
          <div
            key={k.id}
            onClick={() => onInspect({ type: 'api-endpoint', id: k.id })}
            className="glass-card hover:border-cyan-500/40 rounded-xl p-5 flex flex-wrap items-center justify-between gap-4 text-xs transition-colors cursor-pointer"
          >
            <div className="space-y-1">
              <div className="font-bold text-white text-sm flex flex-wrap items-center gap-2">
                <span>{k.label}</span>
                <span className="text-cyan-400 font-mono-num text-[11px]">· {k.scope}</span>
              </div>
              <div className="font-mono-num text-slate-400">
                Endpoint: <span className="text-slate-200">{k.endpoint}</span>
              </div>
              <div className="font-mono-num text-emerald-400 break-all">Secret Key: {k.key}</div>
            </div>
            <div className="flex gap-2" onClick={(e) => e.stopPropagation()}>
              <button
                type="button"
                onClick={() => onCopyKey(k.key)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#151f32] hover:bg-slate-800 border border-slate-700 text-slate-200 font-semibold cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" />
                Copy Key
              </button>
              <button
                type="button"
                onClick={() => onRotateApiKey(k.id)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-amber-600/20 hover:bg-amber-600/30 border border-amber-500/40 text-amber-300 font-semibold cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Rotate Secret
              </button>
            </div>
          </div>
        ))}
      </div>
    </>
  );
};

export const FailoverRedundancyView: React.FC<
  Pick<
    ReportingSettingsProps,
    | 'state'
    | 'onSelectSubView'
    | 'onUpdateFailoverThreshold'
    | 'onTriggerFailoverDrill'
    | 'onInspect'
  >
> = ({ state, onSelectSubView, onUpdateFailoverThreshold, onTriggerFailoverDrill, onInspect }) => {
  const fc = state.failoverConfig;
  return (
    <>
      <ModuleHeader
        title="Active-Passive Cluster Failover & Redundancy"
        subtitle="Automated leader election, heartbeat timeout thresholds & live failover drill orchestration"
        badgeText={`Leader: ${fc.activePrimary}`}
        activeSubView={state.activeSubView}
        onSelectSubView={onSelectSubView}
        onInspect={onInspect}
        actions={
          <button
            type="button"
            onClick={onTriggerFailoverDrill}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
          >
            <Zap className="w-3.5 h-3.5" />
            Run Live Failover Drill
          </button>
        }
      />
      <div className="glass-card rounded-xl p-5 max-w-3xl space-y-4 text-xs">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 font-mono-num">
          <button
            type="button"
            onClick={() => onInspect({ type: 'compute-node', id: fc.activePrimary })}
            className="text-left bg-[#0c1322] hover:bg-[#151f32] border border-emerald-500/30 hover:border-emerald-400 rounded-lg p-3.5 transition-colors cursor-pointer"
          >
            <div className="text-slate-400 font-sans">Active Primary Leader</div>
            <div className="text-base font-bold text-emerald-400 mt-1">{fc.activePrimary}</div>
          </button>
          <button
            type="button"
            onClick={() => onInspect({ type: 'compute-node', id: fc.standbyNode })}
            className="text-left bg-[#0c1322] hover:bg-[#151f32] border border-cyan-500/30 hover:border-cyan-400 rounded-lg p-3.5 transition-colors cursor-pointer"
          >
            <div className="text-slate-400 font-sans">Hot Standby Replica</div>
            <div className="text-base font-bold text-cyan-400 mt-1">{fc.standbyNode}</div>
          </button>
        </div>
        <div>
          <label className="block text-slate-400 mb-1">
            Heartbeat Failover Election Timeout:{' '}
            <strong className="font-mono-num text-white">{fc.thresholdMs}ms</strong>
          </label>
          <input
            type="range"
            min="10"
            max="250"
            step="5"
            value={fc.thresholdMs}
            onChange={(e) => onUpdateFailoverThreshold(parseInt(e.target.value, 10))}
            className="w-full accent-cyan-400 cursor-pointer"
          />
        </div>
      </div>
    </>
  );
};

export const UserRolesView: React.FC<
  Pick<
    ReportingSettingsProps,
    'state' | 'onSelectSubView' | 'onUpdateUserRole' | 'onOpenAddUserModal' | 'onInspect'
  >
> = ({ state, onSelectSubView, onUpdateUserRole, onOpenAddUserModal, onInspect }) => (
  <>
    <ModuleHeader
      title="Role-Based Access Control (RBAC) & Desk Operators"
      subtitle="Manage Tier-1 Admin, Risk Officer, Execution Trader & Auditor permissions"
      badgeText={`${state.users.length} Operators`}
      activeSubView={state.activeSubView}
      onSelectSubView={onSelectSubView}
      onInspect={onInspect}
      actions={
        <button
          type="button"
          onClick={onOpenAddUserModal}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
        >
          <Plus className="w-3.5 h-3.5" />
          Provision Operator
        </button>
      }
    />
    <div className="glass-card rounded-xl overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-[#1e293b] text-slate-400 bg-[#0c1322]">
              <th className="py-3 px-4">Operator</th>
              <th className="py-3 px-4">Email</th>
              <th className="py-3 px-4">RBAC Role</th>
              <th className="py-3 px-4">2FA Hardware</th>
              <th className="py-3 px-4 text-right">Session</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#1e293b]/70">
            {state.users.map((u) => (
              <tr
                key={u.id}
                onClick={() => onInspect({ type: 'user', id: u.id })}
                className="hover:bg-[#151f32] cursor-pointer"
              >
                <td className="py-3 px-4 font-bold text-white">{u.name}</td>
                <td className="py-3 px-4 font-mono-num text-slate-400">{u.email}</td>
                <td className="py-3 px-4" onClick={(e) => e.stopPropagation()}>
                  <select
                    aria-label={`Role for ${u.name}`}
                    value={u.role}
                    onChange={(e) => onUpdateUserRole(u.id, e.target.value)}
                    className="bg-[#0c1322] border border-slate-700 rounded px-2 py-1 text-xs text-cyan-300 cursor-pointer"
                  >
                    {['Tier-1 Admin', 'Risk Officer', 'Execution Trader', 'Read-Only Auditor'].map(
                      (r) => (
                        <option key={r} value={r}>
                          {r}
                        </option>
                      )
                    )}
                  </select>
                </td>
                <td className="py-3 px-4 text-emerald-400">{u.twoFactor}</td>
                <td className="py-3 px-4 text-right font-mono-num text-slate-300">
                  {u.lastActive}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  </>
);

export const GlobalKillSwitchView: React.FC<
  Pick<
    ReportingSettingsProps,
    'state' | 'onSelectSubView' | 'onOpenEmergencyModal' | 'onRearmSystem' | 'onInspect'
  >
> = ({ state, onSelectSubView, onOpenEmergencyModal, onRearmSystem, onInspect }) => (
  <>
    <ModuleHeader
      title="Master Kill-Switch & Emergency Circuit Controls"
      subtitle="Manual global execution halt, emergency liquidation & system re-arm console"
      badgeText={state.emergencyHalted ? 'Halted' : 'Armed & Ready'}
      activeSubView={state.activeSubView}
      onSelectSubView={onSelectSubView}
      onInspect={onInspect}
    />
    <div className="glass-card rounded-xl p-6 max-w-2xl space-y-4 text-xs">
      <p className="text-slate-300 leading-relaxed">
        Triggering the <strong className="text-rose-400">Global Emergency Flatten</strong>{' '}
        immediately closes all open positions across every linked sub-account and suspends outbound
        FIX 4.4 &amp; MT5 bridge routing until manually re-armed by a Tier-1 Admin.
      </p>
      <div className="flex flex-wrap gap-3 pt-2">
        <button
          type="button"
          onClick={onOpenEmergencyModal}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-red-600 hover:bg-red-500 text-white font-bold cursor-pointer"
        >
          <AlertTriangle className="w-4 h-4" />
          Trigger Global Emergency Flatten
        </button>
        {state.emergencyHalted && (
          <button
            type="button"
            onClick={onRearmSystem}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold cursor-pointer"
          >
            <Check className="w-4 h-4" />
            Re-Arm Execution Engine
          </button>
        )}
      </div>
    </div>
  </>
);
