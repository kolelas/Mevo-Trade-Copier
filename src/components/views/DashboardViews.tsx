import React from 'react';
import {
  Clock,
  Database,
  Download,
  HeartPulse,
  Pause,
  Pencil,
  Play,
  Plus,
  Trash2,
  Zap,
} from 'lucide-react';
import { AttributionChart, EquityCurveChart } from '../AnalyticsCharts';
import { CandlestickChart } from '../CandlestickChart';
import type { InspectionTarget } from '../InspectionDrawer';
import { ModuleHeader } from '../ModuleHeader';
import { PerformanceAnalyticsWorkbench } from '../PerformanceAnalyticsWorkbench';
import type {
  AppState,
  CandleBar,
  ChartSymbol,
  ChartTimeframe,
  MasterAccount,
  SectionId,
  SubViewId,
} from '../../types/copier';

interface LiveOverviewProps {
  state: AppState;
  filteredMasters: MasterAccount[];
  candles: CandleBar[];
  onUpdateFilter: (key: 'status' | 'region' | 'riskTier', val: string) => void;
  onOpenMasterModal: (editId?: string) => void;
  onToggleMasterStatus: (id: string) => void;
  onDeleteMaster: (id: string) => void;
  onExportMasterCSV: () => void;
  onChangeChartSymbol: (sym: ChartSymbol) => void;
  onChangeChartTimeframe: (tf: ChartTimeframe) => void;
  onSelectSubView: (section: SectionId, subView: SubViewId) => void;
  onOpenCreateReportModal: () => void;
  onDownloadComplianceReport: (slug: string) => void;
  onInspect: (target: InspectionTarget) => void;
}

export const LiveOverviewView: React.FC<LiveOverviewProps> = ({
  state,
  filteredMasters,
  candles,
  onUpdateFilter,
  onOpenMasterModal,
  onToggleMasterStatus,
  onDeleteMaster,
  onExportMasterCSV,
  onChangeChartSymbol,
  onChangeChartTimeframe,
  onSelectSubView,
  onOpenCreateReportModal,
  onDownloadComplianceReport,
  onInspect,
}) => {
  const totalSubs = state.masterAccounts.reduce((acc, m) => acc + m.linkedSubs, 0);
  const totalAum = state.masterAccounts.reduce((acc, m) => acc + m.capitalNum, 0).toFixed(1);
  const activePoolsCount = state.masterAccounts.filter((m) => m.status === 'Active').length;
  const statusBadgeColor = state.emergencyHalted
    ? 'text-red-400'
    : state.globalCopying
      ? 'text-emerald-400'
      : 'text-amber-400';
  const statusHealthText = state.emergencyHalted
    ? 'Halted'
    : state.globalCopying
      ? 'Healthy'
      : 'Standby';

  return (
    <>
      {/* TOP TELEMETRY STRIP */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        <div className="xl:col-span-5 glass-card rounded-xl p-4 flex flex-col justify-center">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-base lg:text-lg font-bold tracking-wide text-white uppercase">
              Master Accounts Overview
            </h1>
            <button
              type="button"
              onClick={() =>
                onInspect({
                  type: 'module-status',
                  title: 'Master Accounts Overview',
                  badgeText: 'Live Telemetry',
                  subtitle:
                    'Institutional Master Pool Aggregation, FIX 4.4 Routing & Sub-Account Exposure',
                  subView: 'live-overview',
                })
              }
              className="text-xs font-mono-num text-cyan-400 hover:text-cyan-300 hover:underline cursor-pointer"
            >
              · Live Telemetry
            </button>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Institutional Master Pool Aggregation, FIX 4.4 Routing &amp; Sub-Account Exposure
          </p>
        </div>

        <div className="xl:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-4">
          <button
            type="button"
            onClick={() =>
              onInspect({
                type: 'kpi',
                key: 'avg-latency',
                title: 'Avg Execution Latency',
                value: `${state.latency.toFixed(2)}ms`,
                context:
                  'End-to-end Equinix LD4/NY4 ring-buffer fan-out latency from master fill detection to FIX 4.4 routing.',
              })
            }
            className="text-left glass-card hover:border-cyan-500/40 rounded-xl p-4 flex items-center gap-3.5 transition-colors cursor-pointer"
          >
            <div className="w-10 h-10 rounded-lg bg-cyan-500/10 border border-cyan-500/25 flex items-center justify-center text-cyan-400 shrink-0">
              <Clock className="w-5 h-5" />
            </div>
            <div>
              <div className="text-[11px] text-slate-400">Avg Execution Latency</div>
              <div className="text-lg font-bold font-mono-num text-white">
                {state.latency.toFixed(2)}ms
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() =>
              onInspect({
                type: 'kpi',
                key: 'total-aum',
                title: 'Total Aggregated AUM',
                value: `$${totalAum}M`,
                context: `Combined committed institutional liquidity across ${state.masterAccounts.length} master pools and ${totalSubs} connected sleeves.`,
              })
            }
            className="text-left glass-card hover:border-cyan-500/40 rounded-xl p-4 flex items-center gap-3.5 transition-colors cursor-pointer"
          >
            <div className="w-10 h-10 rounded-lg bg-cyan-500/10 border border-cyan-500/25 flex items-center justify-center text-cyan-400 shrink-0">
              <Database className="w-5 h-5" />
            </div>
            <div>
              <div className="text-[11px] text-slate-400">Total AUM</div>
              <div className="text-lg font-bold font-mono-num text-white">${totalAum}M</div>
            </div>
          </button>

          <button
            type="button"
            onClick={() =>
              onInspect({
                type: 'kpi',
                key: 'engine-heartbeat',
                title: 'Global Execution Heartbeat',
                value: statusHealthText,
                context: `250ms daemon health check across ${state.fixSessions.filter((f) => f.status === 'Connected').length}/${state.fixSessions.length} active FIX sessions.`,
              })
            }
            className="text-left glass-card hover:border-cyan-500/40 rounded-xl p-4 flex items-center gap-3.5 transition-colors cursor-pointer"
          >
            <div className="w-10 h-10 rounded-lg bg-emerald-500/10 border border-emerald-500/25 flex items-center justify-center text-emerald-400 shrink-0">
              <HeartPulse className="w-5 h-5" />
            </div>
            <div>
              <div className="text-[11px] text-slate-400">Heartbeat</div>
              <div className={`text-lg font-bold ${statusBadgeColor}`}>{statusHealthText}</div>
            </div>
          </button>
        </div>
      </div>

      {/* MASTER ACCOUNTS SECTION */}
      <div className="glass-card rounded-xl p-4 lg:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-sm font-bold text-white tracking-wide">Master Accounts</h2>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onOpenMasterModal()}
              className="inline-flex items-center gap-1.5 bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold px-3.5 py-2 rounded-lg shadow-sm transition-colors cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              Create Master Account
            </button>
            <button
              type="button"
              onClick={onExportMasterCSV}
              className="inline-flex items-center gap-1.5 bg-[#151f32] hover:bg-[#1c2942] border border-slate-700 text-slate-200 text-xs font-medium px-3 py-2 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              Export CSV
            </button>
            <select
              aria-label="Filter by status"
              value={state.filters.status}
              onChange={(e) => onUpdateFilter('status', e.target.value)}
              className="bg-[#151f32] border border-slate-700 text-slate-200 text-xs rounded-lg px-3 py-2 focus:outline-none focus:border-cyan-500 cursor-pointer"
            >
              <option value="All">Status: All</option>
              <option value="Active">Status: Active</option>
              <option value="Paused">Status: Paused</option>
              <option value="Halted">Status: Halted</option>
            </select>
            <select
              aria-label="Filter by region"
              value={state.filters.region}
              onChange={(e) => onUpdateFilter('region', e.target.value)}
              className="bg-[#151f32] border border-slate-700 text-slate-200 text-xs rounded-lg px-3 py-2 focus:outline-none focus:border-cyan-500 cursor-pointer"
            >
              <option value="All">Region: All</option>
              <option value="LD4">Region: LD4</option>
              <option value="NY4">Region: NY4</option>
              <option value="TY3">Region: TY3</option>
            </select>
            <select
              aria-label="Filter by risk tier"
              value={state.filters.riskTier}
              onChange={(e) => onUpdateFilter('riskTier', e.target.value)}
              className="bg-[#151f32] border border-slate-700 text-slate-200 text-xs rounded-lg px-3 py-2 focus:outline-none focus:border-cyan-500 cursor-pointer"
            >
              <option value="All">Risk Tier: All</option>
              <option value="Tier-1">Risk Tier: Tier-1</option>
              <option value="Tier-2">Risk Tier: Tier-2</option>
            </select>
          </div>
        </div>

        {/* 7-CARD KPI TELEMETRY GRID */}
        <div className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-7 gap-3">
          <button
            type="button"
            onClick={() =>
              onInspect({
                type: 'kpi',
                key: 'total-masters',
                title: 'Total Master Accounts',
                value: String(state.masterAccounts.length),
                context: 'Provisioned institutional liquidity pools across LD4, NY4, and TY3.',
              })
            }
            className="text-left bg-[#0c1322] hover:bg-[#131d33] border border-[#1e293b] hover:border-cyan-500/40 rounded-lg p-3.5 transition-colors cursor-pointer"
          >
            <div className="text-[11px] text-slate-400">Total Master Accounts</div>
            <div className="text-xl font-bold font-mono-num text-white mt-1">
              {state.masterAccounts.length}
            </div>
          </button>
          <button
            type="button"
            onClick={() =>
              onInspect({
                type: 'kpi',
                key: 'active-pools',
                title: 'Active Liquidity Pools',
                value: `${activePoolsCount} / ${state.masterAccounts.length}`,
                context: 'Master pools currently emitting real-time trade signals to slave books.',
              })
            }
            className="text-left bg-[#0c1322] hover:bg-[#131d33] border border-[#1e293b] hover:border-cyan-500/40 rounded-lg p-3.5 transition-colors cursor-pointer"
          >
            <div className="text-[11px] text-slate-400">Active Pools</div>
            <div className="text-xl font-bold font-mono-num text-emerald-400 mt-1">
              {activePoolsCount}
            </div>
          </button>
          <button
            type="button"
            onClick={() =>
              onInspect({
                type: 'kpi',
                key: 'master-assets',
                title: 'Total Master Assets',
                value: `$${totalAum}M`,
                context: 'Cumulative master strategy capital weighted across prime brokerage LPs.',
              })
            }
            className="text-left bg-[#0c1322] hover:bg-[#131d33] border border-[#1e293b] hover:border-cyan-500/40 rounded-lg p-3.5 transition-colors cursor-pointer"
          >
            <div className="text-[11px] text-slate-400">Total Master Assets</div>
            <div className="text-xl font-bold font-mono-num text-white mt-1">${totalAum}M</div>
          </button>
          <button
            type="button"
            onClick={() =>
              onInspect({
                type: 'kpi',
                key: 'linked-subs',
                title: 'Linked Sub-Accounts',
                value: `${totalSubs} active`,
                context: 'Client sleeves and prop evaluation accounts subscribed to master streams.',
              })
            }
            className="text-left bg-[#0c1322] hover:bg-[#131d33] border border-[#1e293b] hover:border-cyan-500/40 rounded-lg p-3.5 transition-colors cursor-pointer"
          >
            <div className="text-[11px] text-slate-400">Linked Sub-Accounts</div>
            <div className="text-xl font-bold font-mono-num text-white mt-1">
              {totalSubs} <span className="text-xs font-normal text-slate-400">active</span>
            </div>
          </button>
          <button
            type="button"
            onClick={() =>
              onInspect({
                type: 'kpi',
                key: 'queued-signals',
                title: 'Queued Signals',
                value: String(state.globalCopying && !state.emergencyHalted ? 3 : 19),
                context: 'Pending signals in ring-buffer awaiting pre-trade compliance or retry.',
              })
            }
            className="text-left bg-[#0c1322] hover:bg-[#131d33] border border-[#1e293b] hover:border-cyan-500/40 rounded-lg p-3.5 transition-colors cursor-pointer"
          >
            <div className="text-[11px] text-slate-400">Queued Signals</div>
            <div className="text-xl font-bold font-mono-num text-white mt-1">
              {state.globalCopying && !state.emergencyHalted ? 3 : 19}
            </div>
          </button>
          <button
            type="button"
            onClick={() =>
              onInspect({
                type: 'kpi',
                key: 'global-latency',
                title: 'Global Avg Latency',
                value: `${state.latency.toFixed(2)}ms`,
                context: 'Aggregate median execution hop time across all active FIX gateways.',
              })
            }
            className="text-left bg-[#0c1322] hover:bg-[#131d33] border border-[#1e293b] hover:border-cyan-500/40 rounded-lg p-3.5 transition-colors cursor-pointer"
          >
            <div className="text-[11px] text-slate-400">Global Avg Latency</div>
            <div className="text-xl font-bold font-mono-num text-white mt-1">
              {state.latency.toFixed(2)}ms
            </div>
            <div className="text-[10px] font-semibold text-emerald-400 mt-0.5">Optimized</div>
          </button>
          <button
            type="button"
            onClick={() =>
              onInspect({
                type: 'kpi',
                key: 'active-routes',
                title: 'Active Copier Routes',
                value: String(state.routingMatrix.length),
                context: `Smart Order Routing paths fanning out to ${totalSubs} connected sub-accounts.`,
              })
            }
            className="text-left bg-[#0c1322] hover:bg-[#131d33] border border-[#1e293b] hover:border-cyan-500/40 rounded-lg p-3.5 col-span-2 sm:col-span-1 transition-colors cursor-pointer"
          >
            <div className="text-[11px] text-slate-400">Active Copier Routes</div>
            <div className="text-xl font-bold font-mono-num text-white mt-1">
              {state.routingMatrix.length}
            </div>
            <div className="text-[10px] text-slate-400 mt-0.5">{totalSubs} accounts connected</div>
          </button>
        </div>

        {/* MAIN SPLIT GRID */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 pt-1">
          {/* LEFT 7 COLUMNS: DIRECTORY + CHART */}
          <div className="xl:col-span-7 space-y-5">
            <div className="glass-card-elevated rounded-xl overflow-hidden">
              <div className="px-4 py-3 border-b border-[#1e293b] flex flex-wrap items-center justify-between gap-2 bg-[#131d31]">
                <div className="flex items-center gap-2">
                  <h3 className="text-xs font-bold text-white tracking-wide">
                    Master Accounts Directory
                  </h3>
                  <span className="text-[11px] font-mono-num text-slate-400">
                    ({filteredMasters.length} pools)
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenMasterModal()}
                  className="bg-cyan-600 hover:bg-cyan-500 text-white text-[11px] font-semibold px-2.5 py-1.5 rounded-md cursor-pointer whitespace-nowrap"
                >
                  + Add Pool
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-[#1e293b] text-[10.5px] font-semibold text-slate-400 bg-[#0d1525]">
                      <th className="py-2.5 px-3">Account ID</th>
                      <th className="py-2.5 px-3">Master Account Name</th>
                      <th className="py-2.5 px-3 hidden sm:table-cell">Client Entity</th>
                      <th className="py-2.5 px-2 text-right">Subs</th>
                      <th className="py-2.5 px-3 text-right">Allocated</th>
                      <th className="py-2.5 px-3 text-right hidden md:table-cell">Risk Limit</th>
                      <th className="py-2.5 px-3">Status</th>
                      <th className="py-2.5 px-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#1e293b]/70">
                    {filteredMasters.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="py-8 text-center text-slate-400 text-xs space-y-2">
                          <div>No master accounts match active filters or search query.</div>
                          <button
                            type="button"
                            onClick={() => onOpenMasterModal()}
                            className="px-3 py-1.5 rounded-md bg-cyan-600 hover:bg-cyan-500 text-white font-semibold cursor-pointer"
                          >
                            + Create Master Account
                          </button>
                        </td>
                      </tr>
                    ) : (
                      filteredMasters.map((m) => {
                        const isAct = m.status === 'Active';
                        const isHalt = m.status === 'Halted';
                        const badgeStyle = isAct
                          ? 'text-emerald-400'
                          : isHalt
                            ? 'text-red-400'
                            : 'text-amber-400';
                        return (
                          <tr
                            key={m.id}
                            onClick={() => onInspect({ type: 'master-account', id: m.id })}
                            className="hover:bg-[#19253a] transition-colors cursor-pointer"
                          >
                            <td className="py-2.5 px-3 font-mono-num font-semibold text-cyan-400 whitespace-nowrap">
                              {m.id}
                            </td>
                            <td className="py-2.5 px-3 font-medium text-slate-100 whitespace-nowrap">
                              {m.name}
                            </td>
                            <td className="py-2.5 px-3 text-slate-400 hidden sm:table-cell whitespace-nowrap">
                              {m.entity}
                            </td>
                            <td className="py-2.5 px-2 font-mono-num text-right text-slate-200">
                              {m.linkedSubs}
                            </td>
                            <td className="py-2.5 px-3 font-mono-num text-right font-semibold text-white whitespace-nowrap">
                              ${m.capitalNum.toFixed(1)}M
                            </td>
                            <td className="py-2.5 px-3 font-mono-num text-right text-slate-300 hidden md:table-cell whitespace-nowrap">
                              ${m.riskLimitNum}M
                            </td>
                            <td
                              className="py-2.5 px-3 whitespace-nowrap"
                              onClick={(e) => {
                                e.stopPropagation();
                                onToggleMasterStatus(m.id);
                              }}
                            >
                              <button
                                type="button"
                                title="Click to toggle Active/Paused"
                                className={`text-[11px] font-semibold cursor-pointer hover:underline ${badgeStyle}`}
                              >
                                {m.status}
                              </button>
                            </td>
                            <td
                              className="py-2.5 px-3 text-right whitespace-nowrap"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <button
                                type="button"
                                onClick={() => onOpenMasterModal(m.id)}
                                title="Edit Pool"
                                aria-label={`Edit ${m.id}`}
                                className="p-1 text-slate-400 hover:text-cyan-400 cursor-pointer"
                              >
                                <Pencil className="w-3.5 h-3.5 inline" />
                              </button>
                              <button
                                type="button"
                                onClick={() => onDeleteMaster(m.id)}
                                title="Delete Pool"
                                aria-label={`Delete ${m.id}`}
                                className="p-1 text-slate-400 hover:text-red-400 cursor-pointer ml-1"
                              >
                                <Trash2 className="w-3.5 h-3.5 inline" />
                              </button>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <CandlestickChart
              symbol={state.chartSymbol}
              timeframe={state.chartTimeframe}
              candles={candles}
              onChangeSymbol={onChangeChartSymbol}
              onChangeTimeframe={onChangeChartTimeframe}
            />
          </div>

          {/* RIGHT 5 COLUMNS: TELEMETRY + REPORTING */}
          <div className="xl:col-span-5 space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div
                onClick={() =>
                  onInspect({
                    type: 'kpi',
                    key: 'sys-resources',
                    title: 'Cluster Compute Utilization',
                    value: `RAM ${state.ram}% · CPU ${state.cpu}%`,
                    context:
                      'Isolated NUMA execution cores with kernel-bypass NICs sustaining 1.2 GB/s FIX throughput.',
                  })
                }
                className="glass-card hover:border-cyan-500/40 rounded-xl p-4 space-y-2.5 transition-colors cursor-pointer"
              >
                <div className="text-xs font-bold text-white">System Memory &amp; CPU</div>
                <div className="space-y-2 text-[11px]">
                  <div>
                    <div className="flex justify-between font-mono-num mb-1">
                      <span className="text-slate-400">RAM</span>
                      <span className="text-cyan-400 font-semibold">{state.ram}%</span>
                    </div>
                    <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-cyan-400 rounded-full"
                        style={{ width: `${state.ram}%` }}
                      />
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between font-mono-num mb-1">
                      <span className="text-slate-400">CPU</span>
                      <span className="text-emerald-400 font-semibold">{state.cpu}%</span>
                    </div>
                    <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-emerald-400 rounded-full transition-all duration-500"
                        style={{ width: `${state.cpu}%` }}
                      />
                    </div>
                  </div>
                </div>
                <div className="flex justify-between text-[10.5px] pt-1 border-t border-[#1e293b] font-mono-num">
                  <span className="text-slate-400">FIX Throughput</span>
                  <span className="text-white font-semibold">1.2 GB/s</span>
                </div>
              </div>

              <div className="glass-card rounded-xl p-4 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-white">Active Nodes</span>
                  <button
                    type="button"
                    onClick={() => onSelectSubView('master-accounts', 'allocation-node')}
                    className="text-[11px] text-cyan-400 hover:underline cursor-pointer"
                  >
                    Configure →
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-2 pt-0.5 font-mono-num text-[10.5px]">
                  {state.nodes.map((n) => (
                    <button
                      key={n.id}
                      type="button"
                      onClick={() => onInspect({ type: 'compute-node', id: n.id })}
                      className="text-left bg-[#0c1322] hover:bg-[#151f32] border border-[#1e293b] hover:border-cyan-500/40 rounded-md px-2.5 py-2 flex items-center justify-between gap-1 cursor-pointer transition-colors"
                    >
                      <span className="text-slate-200 truncate">{n.id}</span>
                      <span
                        className={`text-[9px] font-semibold ${
                          n.status === 'Hot Standby' ? 'text-amber-400' : 'text-cyan-400'
                        }`}
                      >
                        {n.status === 'Hot Standby' ? 'STBY' : 'ON'}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Reporting & Analytics Widget */}
            <div className="glass-card rounded-xl p-4 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-xs font-bold text-white">Reporting &amp; Analytics</h3>
                <button
                  type="button"
                  onClick={() => onSelectSubView('reporting-analytics', 'compliance-reports')}
                  className="px-2.5 py-1 rounded bg-[#151f32] hover:bg-slate-800 border border-slate-700 text-[11px] text-cyan-400 cursor-pointer"
                >
                  Full Report Center →
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <button
                  type="button"
                  onClick={() =>
                    onInspect({
                      type: 'kpi',
                      key: 'scheduled-jobs',
                      title: 'Scheduled Compliance Jobs',
                      value: '24 active',
                      context: 'Automated EOD PnL, TCA slippage, and regulatory archival schedules.',
                    })
                  }
                  className="text-left bg-[#0c1322] hover:bg-[#151f32] border border-[#1e293b] hover:border-cyan-500/40 rounded-lg p-2.5 cursor-pointer transition-colors"
                >
                  <div className="text-[10px] text-slate-400">Scheduled Jobs</div>
                  <div className="text-sm font-bold font-mono-num text-white mt-0.5">24 active</div>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onInspect({
                      type: 'kpi',
                      key: 'fix-audit-sync',
                      title: 'FIX Audit Ledger Sync',
                      value: '100.0%',
                      context: 'Zero unacknowledged ExecutionReport (35=8) drop-copy messages.',
                    })
                  }
                  className="text-left bg-[#0c1322] hover:bg-[#151f32] border border-[#1e293b] hover:border-cyan-500/40 rounded-lg p-2.5 cursor-pointer transition-colors"
                >
                  <div className="text-[10px] text-slate-400">FIX Audit Sync</div>
                  <div className="text-sm font-bold font-mono-num text-white mt-0.5">100.0%</div>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onInspect({
                      type: 'kpi',
                      key: 'slippage-avg',
                      title: 'Net Slippage Average',
                      value: '-0.12 bps',
                      context: 'Positive price improvement captured via passive LMAX LD4 pegging.',
                    })
                  }
                  className="text-left bg-[#0c1322] hover:bg-[#151f32] border border-[#1e293b] hover:border-cyan-500/40 rounded-lg p-2.5 cursor-pointer transition-colors"
                >
                  <div className="text-[10px] text-slate-400">Slippage Avg</div>
                  <div className="text-sm font-bold font-mono-num text-emerald-400 mt-0.5">
                    -0.12 bps
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onInspect({
                      type: 'kpi',
                      key: 'win-loss-ratio',
                      title: 'Desk Win/Loss Ratio',
                      value: '64.2%',
                      context: 'Evaluated across 1,840 institutional master fills this quarter.',
                    })
                  }
                  className="text-left bg-[#0c1322] hover:bg-[#151f32] border border-[#1e293b] hover:border-cyan-500/40 rounded-lg p-2.5 cursor-pointer transition-colors"
                >
                  <div className="text-[10px] text-slate-400">Win/Loss Ratio</div>
                  <div className="text-sm font-bold font-mono-num text-white mt-0.5">64.2%</div>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center bg-[#0c1322] border border-[#1e293b] rounded-lg p-3">
                <div className="sm:col-span-7">
                  <div className="text-[11px] font-semibold text-white">
                    Account Profit Attribution Trend
                  </div>
                  <div className="text-[10px] text-slate-400">
                    Net PnL vs. Execution &amp; Transaction Costs
                  </div>
                  <div className="h-20 w-full mt-1">
                    <AttributionChart />
                  </div>
                  <div className="flex items-center gap-3 pt-1 text-[10px] text-slate-400">
                    <span className="flex items-center gap-1">
                      <span className="w-2.5 h-0.5 bg-emerald-400 inline-block" />
                      PnL
                    </span>
                    <span className="flex items-center gap-1">
                      <span className="w-2.5 h-0.5 bg-cyan-400 inline-block" />
                      Net Execution
                    </span>
                    <span className="flex items-center gap-1">
                      <span className="w-2.5 h-0.5 bg-rose-400 inline-block" />
                      Costs
                    </span>
                  </div>
                </div>
                <div className="sm:col-span-5 space-y-2">
                  <button
                    type="button"
                    onClick={onOpenCreateReportModal}
                    className="w-full text-left px-3 py-2 rounded-lg bg-[#151f32] hover:bg-[#1e2c44] border border-slate-700 text-[11px] text-slate-200 font-medium cursor-pointer"
                  >
                    + Create New Report
                  </button>
                  <button
                    type="button"
                    onClick={() => onDownloadComplianceReport('EOD_Attribution_Summary')}
                    className="w-full text-left px-3 py-2 rounded-lg bg-[#151f32] hover:bg-[#1e2c44] border border-slate-700 text-[11px] text-emerald-400 font-medium cursor-pointer inline-flex items-center gap-1.5"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Download EOD CSV
                  </button>
                </div>
              </div>

              <div className="overflow-x-auto border border-[#1e293b] rounded-lg">
                <table className="w-full text-left text-[11px]">
                  <thead>
                    <tr className="bg-[#0c1322] border-b border-[#1e293b] text-slate-400">
                      <th className="py-2 px-3">Report Name</th>
                      <th className="py-2 px-2">Type</th>
                      <th className="py-2 px-2">Last Run</th>
                      <th className="py-2 px-3 text-right">Export</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#1e293b]/70">
                    {state.reports.slice(0, 4).map((r) => (
                      <tr
                        key={r.id}
                        onClick={() => onInspect({ type: 'report', id: r.id })}
                        className="hover:bg-[#151f32] cursor-pointer"
                      >
                        <td className="py-2 px-3 font-medium text-slate-200">{r.name}</td>
                        <td className="py-2 px-2 text-slate-400">{r.type}</td>
                        <td className="py-2 px-2 font-mono-num text-slate-400">{r.lastRun}</td>
                        <td
                          className="py-2 px-3 text-right"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            type="button"
                            onClick={() =>
                              onDownloadComplianceReport(r.name.replace(/[^a-zA-Z0-9]/g, '_'))
                            }
                            className="px-2 py-0.5 rounded bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-400 border border-emerald-500/30 text-[10px] font-semibold cursor-pointer"
                          >
                            CSV
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export const PerformanceMetricsView: React.FC<{
  state: AppState;
  activeSubView: SubViewId;
  onSelectSubView: (s: SectionId, v: SubViewId) => void;
  onInspect: (target: InspectionTarget) => void;
}> = ({ state, activeSubView, onSelectSubView, onInspect }) => (
  <>
    <ModuleHeader
      title="Performance Metrics & Multi-Strategy Alpha"
      subtitle="Institutional risk-adjusted return telemetry, timing matrix analytics & monthly attribution breakdown"
      badgeText="Sharpe 2.84"
      activeSubView={activeSubView}
      onSelectSubView={onSelectSubView}
      onInspect={onInspect}
    />
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      <button
        type="button"
        onClick={() =>
          onInspect({
            type: 'kpi',
            key: 'sharpe-ratio',
            title: 'Annualized Sharpe Ratio',
            value: '2.84',
            context: 'Risk-adjusted alpha over 4.25% benchmark T-bill rate across active master pools.',
          })
        }
        className="text-left glass-card hover:border-cyan-500/40 rounded-xl p-4 transition-colors cursor-pointer"
      >
        <div className="text-xs text-slate-400">Annualized Sharpe Ratio</div>
        <div className="text-2xl font-bold font-mono-num text-emerald-400 mt-1">2.84</div>
        <div className="text-[11px] text-slate-500 mt-1">Risk-Free Benchmark: 4.25%</div>
      </button>
      <button
        type="button"
        onClick={() =>
          onInspect({
            type: 'kpi',
            key: 'sortino-ratio',
            title: 'Sortino Ratio (Downside)',
            value: '3.91',
            context: 'Downside-only volatility adjusted return ratio with 3.1% downside deviation.',
          })
        }
        className="text-left glass-card hover:border-cyan-500/40 rounded-xl p-4 transition-colors cursor-pointer"
      >
        <div className="text-xs text-slate-400">Sortino Ratio (Downside)</div>
        <div className="text-2xl font-bold font-mono-num text-cyan-400 mt-1">3.91</div>
        <div className="text-[11px] text-slate-500 mt-1">Downside Deviation: 3.1%</div>
      </button>
      <button
        type="button"
        onClick={() =>
          onInspect({
            type: 'kpi',
            key: 'max-drawdown',
            title: 'Max Peak-to-Trough Drawdown',
            value: '-2.42%',
            context: 'Maximum historical peak-to-trough portfolio dip, recovered in 4.2 trading days.',
          })
        }
        className="text-left glass-card hover:border-cyan-500/40 rounded-xl p-4 transition-colors cursor-pointer"
      >
        <div className="text-xs text-slate-400">Max Peak-to-Trough DD</div>
        <div className="text-2xl font-bold font-mono-num text-amber-400 mt-1">-2.42%</div>
        <div className="text-[11px] text-slate-500 mt-1">Recovery Window: 4.2 Days</div>
      </button>
      <button
        type="button"
        onClick={() =>
          onInspect({
            type: 'kpi',
            key: 'profit-factor',
            title: 'Net Profit Factor',
            value: '2.18',
            context: 'Gross profit divided by gross loss across 1,840 copied trades (64.2% win rate).',
          })
        }
        className="text-left glass-card hover:border-cyan-500/40 rounded-xl p-4 transition-colors cursor-pointer"
      >
        <div className="text-xs text-slate-400">Net Profit Factor</div>
        <div className="text-2xl font-bold font-mono-num text-white mt-1">2.18</div>
        <div className="text-[11px] text-emerald-400 mt-1">Win Rate: 64.2% (1,840 Trades)</div>
      </button>
    </div>

    <PerformanceAnalyticsWorkbench state={state} onInspect={onInspect} />

    <div className="glass-card rounded-xl p-5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-xs font-bold text-white uppercase tracking-wider">
          Cumulative Multi-Pool Equity Curve (YTD)
        </h3>
        <div className="flex items-center gap-4 text-xs">
          <span className="flex items-center gap-1.5 text-emerald-400">
            <span className="w-3 h-0.5 bg-emerald-400 inline-block" />
            Aggregated Master Equity ($142.5M)
          </span>
          <span className="flex items-center gap-1.5 text-cyan-400">
            <span className="w-3 h-0.5 border-t-2 border-dashed border-cyan-400 inline-block" />
            Sub-Account Mirrored Equity
          </span>
        </div>
      </div>
      <div className="h-64 w-full">
        <EquityCurveChart />
      </div>
    </div>

    <div className="glass-card rounded-xl p-5 space-y-3">
      <h3 className="text-xs font-bold text-white uppercase tracking-wider">
        Monthly Attribution Breakdown (%)
      </h3>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs font-mono-num">
          <thead>
            <tr className="border-b border-[#1e293b] text-slate-400 bg-[#0c1322]">
              <th className="py-2 px-3 font-sans">Pool Strategy</th>
              <th className="py-2 px-3 text-right">Jul</th>
              <th className="py-2 px-3 text-right">Aug</th>
              <th className="py-2 px-3 text-right">Sep</th>
              <th className="py-2 px-3 text-right">Oct</th>
              <th className="py-2 px-3 text-right">Nov</th>
              <th className="py-2 px-3 text-right">Dec (MTD)</th>
              <th className="py-2 px-3 text-right">YTD Net</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#1e293b]/70">
            <tr
              onClick={() => onInspect({ type: 'master-account', id: 'MA-77401' })}
              className="hover:bg-[#151f32] cursor-pointer"
            >
              <td className="py-2.5 px-3 font-sans font-semibold text-white">
                Apex Global Master Pool
              </td>
              <td className="py-2.5 px-3 text-right text-emerald-400">+2.4%</td>
              <td className="py-2.5 px-3 text-right text-emerald-400">+1.9%</td>
              <td className="py-2.5 px-3 text-right text-rose-400">-0.4%</td>
              <td className="py-2.5 px-3 text-right text-emerald-400">+3.1%</td>
              <td className="py-2.5 px-3 text-right text-emerald-400">+2.7%</td>
              <td className="py-2.5 px-3 text-right text-emerald-400">+1.8%</td>
              <td className="py-2.5 px-3 text-right font-bold text-emerald-400">+24.6%</td>
            </tr>
            <tr
              onClick={() => onInspect({ type: 'master-account', id: 'MA-88219' })}
              className="hover:bg-[#151f32] cursor-pointer"
            >
              <td className="py-2.5 px-3 font-sans font-semibold text-white">Summit Alpha Fund</td>
              <td className="py-2.5 px-3 text-right text-emerald-400">+1.8%</td>
              <td className="py-2.5 px-3 text-right text-emerald-400">+2.2%</td>
              <td className="py-2.5 px-3 text-right text-emerald-400">+1.5%</td>
              <td className="py-2.5 px-3 text-right text-emerald-400">+2.0%</td>
              <td className="py-2.5 px-3 text-right text-rose-400">-0.3%</td>
              <td className="py-2.5 px-3 text-right text-emerald-400">+1.4%</td>
              <td className="py-2.5 px-3 text-right font-bold text-emerald-400">+19.8%</td>
            </tr>
            <tr
              onClick={() => onInspect({ type: 'master-account', id: 'MA-31045' })}
              className="hover:bg-[#151f32] cursor-pointer"
            >
              <td className="py-2.5 px-3 font-sans font-semibold text-white">
                Vanguard Institutional Prime
              </td>
              <td className="py-2.5 px-3 text-right text-emerald-400">+3.2%</td>
              <td className="py-2.5 px-3 text-right text-rose-400">-0.8%</td>
              <td className="py-2.5 px-3 text-right text-emerald-400">+2.9%</td>
              <td className="py-2.5 px-3 text-right text-emerald-400">+3.5%</td>
              <td className="py-2.5 px-3 text-right text-emerald-400">+2.1%</td>
              <td className="py-2.5 px-3 text-right text-emerald-400">+2.3%</td>
              <td className="py-2.5 px-3 text-right font-bold text-emerald-400">+29.1%</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </>
);

export const LiveExecutionFeedView: React.FC<{
  state: AppState;
  onToggleStream: () => void;
  onInjectExecution: () => void;
  onSelectSubView: (s: SectionId, v: SubViewId) => void;
  onInspect: (target: InspectionTarget) => void;
}> = ({ state, onToggleStream, onInjectExecution, onSelectSubView, onInspect }) => {
  const q = state.searchQuery.toLowerCase();
  const rows = state.liveExecutions.filter(
    (ex) =>
      !q ||
      ex.master.toLowerCase().includes(q) ||
      ex.symbol.toLowerCase().includes(q) ||
      ex.side.toLowerCase().includes(q)
  );

  return (
    <>
      <ModuleHeader
        title="Live Execution Feed"
        subtitle="Real-time Master Fill → FIX Router → Sub-Account Fill stream with microsecond timestamps & slippage telemetry"
        badgeText={state.feedStreaming ? 'Streaming Live' : 'Stream Paused'}
        activeSubView={state.activeSubView}
        onSelectSubView={onSelectSubView}
        onInspect={onInspect}
        actions={
          <>
            <button
              type="button"
              onClick={onToggleStream}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-white text-xs font-semibold cursor-pointer whitespace-nowrap ${
                state.feedStreaming
                  ? 'bg-amber-600 hover:bg-amber-500'
                  : 'bg-emerald-600 hover:bg-emerald-500'
              }`}
            >
              {state.feedStreaming ? (
                <>
                  <Pause className="w-3.5 h-3.5" />
                  Pause Stream
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5" />
                  Resume Stream
                </>
              )}
            </button>
            <button
              type="button"
              onClick={onInjectExecution}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
            >
              <Zap className="w-3.5 h-3.5" />
              Simulate Master Fill
            </button>
          </>
        }
      />

      <div className="glass-card rounded-xl p-4">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#1e293b] text-slate-400 bg-[#0c1322]">
                <th className="py-2.5 px-3">Timestamp (UTC µs)</th>
                <th className="py-2.5 px-3">Master Pool</th>
                <th className="py-2.5 px-3">Instrument</th>
                <th className="py-2.5 px-3">Direction</th>
                <th className="py-2.5 px-3 text-right">Master Lots</th>
                <th className="py-2.5 px-3 text-right">Sub-Accounts Filled</th>
                <th className="py-2.5 px-3 text-right">Route Latency</th>
                <th className="py-2.5 px-3 text-right">Avg Slippage</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1e293b]/70 font-mono-num">
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center font-sans text-slate-400">
                    No execution events match &ldquo;{state.searchQuery}&rdquo;.
                  </td>
                </tr>
              ) : (
                rows.map((ex, i) => {
                  const trueIdx = state.liveExecutions.indexOf(ex);
                  return (
                    <tr
                      key={`${ex.time}-${ex.master}-${i}`}
                      onClick={() =>
                        onInspect({ type: 'execution-fill', index: trueIdx >= 0 ? trueIdx : i })
                      }
                      className="hover:bg-[#151f32] cursor-pointer"
                    >
                    <td className="py-2.5 px-3 text-slate-400">{ex.time}</td>
                    <td className="py-2.5 px-3 text-cyan-400 font-semibold">{ex.master}</td>
                    <td className="py-2.5 px-3 text-white font-bold">{ex.symbol}</td>
                    <td className="py-2.5 px-3">
                      <span
                        className={`text-[11px] font-bold ${
                          ex.side === 'BUY' ? 'text-emerald-400' : 'text-rose-400'
                        }`}
                      >
                        {ex.side}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-right text-white">{ex.masterLots}</td>
                    <td className="py-2.5 px-3 text-right text-emerald-400">{ex.slavesFilled}</td>
                    <td className="py-2.5 px-3 text-right text-cyan-300">{ex.latency}</td>
                    <td
                      className={`py-2.5 px-3 text-right ${
                        ex.slippage.startsWith('-') ? 'text-emerald-400' : 'text-amber-400'
                      }`}
                    >
                      {ex.slippage}
                    </td>
                  </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
};

export const RiskAnalyticsView: React.FC<{
  activeSubView: SubViewId;
  onSelectSubView: (s: SectionId, v: SubViewId) => void;
  onInspect: (target: InspectionTarget) => void;
}> = ({ activeSubView, onSelectSubView, onInspect }) => {
  const exposures = [
    { symbol: 'XAUUSD', netLots: '+184.50', notional: '$44.46M', var99: '$412,000', utilPct: 68 },
    { symbol: 'EURUSD', netLots: '-240.00', notional: '$26.02M', var99: '$185,400', utilPct: 44 },
    { symbol: 'US100', netLots: '+92.00', notional: '$19.81M', var99: '$298,100', utilPct: 57 },
    { symbol: 'BTCUSD', netLots: '+18.50', notional: '$1.79M', var99: '$94,200', utilPct: 29 },
  ];

  return (
    <>
      <ModuleHeader
        title="Portfolio Risk Analytics & VaR Heatmap"
        subtitle="Real-time Parametric Value-at-Risk (99% 1-Day), symbol concentration & margin utilization"
        badgeText="VaR 99%: $989.7K"
        activeSubView={activeSubView}
        onSelectSubView={onSelectSubView}
        onInspect={onInspect}
      />
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <button
          type="button"
          onClick={() =>
            onInspect({
              type: 'kpi',
              key: 'portfolio-var',
              title: 'Portfolio VaR (99% / 1-Day)',
              value: '$989,700',
              context: 'Parametric 99% confidence 1-day loss bound across aggregated FX, Gold & Index books.',
            })
          }
          className="text-left glass-card hover:border-cyan-500/40 rounded-xl p-4 transition-colors cursor-pointer"
        >
          <div className="text-xs text-slate-400">Portfolio VaR (99% / 1-Day)</div>
          <div className="text-2xl font-bold font-mono-num text-amber-400 mt-1">$989,700</div>
          <div className="text-[11px] text-slate-400 mt-1">0.69% of Total Institutional AUM</div>
        </button>
        <button
          type="button"
          onClick={() =>
            onInspect({
              type: 'kpi',
              key: 'margin-utilization',
              title: 'Aggregated Margin Utilization',
              value: '18.4%',
              context: 'Weighted prime brokerage margin usage leaving $116.2M free collateral buffer.',
            })
          }
          className="text-left glass-card hover:border-cyan-500/40 rounded-xl p-4 transition-colors cursor-pointer"
        >
          <div className="text-xs text-slate-400">Aggregated Margin Utilization</div>
          <div className="text-2xl font-bold font-mono-num text-cyan-400 mt-1">18.4%</div>
          <div className="text-[11px] text-emerald-400 mt-1">Free Margin Buffer: $116.2M</div>
        </button>
        <button
          type="button"
          onClick={() =>
            onInspect({
              type: 'exposure-symbol',
              symbol: 'XAUUSD',
              netLots: '+184.50',
              notional: '$44.46M',
              var99: '$412,000',
              utilPct: 68,
            })
          }
          className="text-left glass-card hover:border-cyan-500/40 rounded-xl p-4 transition-colors cursor-pointer"
        >
          <div className="text-xs text-slate-400">Highest Concentration Pair</div>
          <div className="text-2xl font-bold font-mono-num text-white mt-1">XAUUSD (48.2%)</div>
          <div className="text-[11px] text-slate-400 mt-1">Within 55.0% Risk Committee Cap</div>
        </button>
      </div>

      <div className="glass-card rounded-xl p-5 space-y-4">
        <h3 className="text-xs font-bold text-white uppercase tracking-wider">
          Net Symbol Exposure &amp; Margin Utilization Heatmap
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {exposures.map((e) => (
            <button
              key={e.symbol}
              type="button"
              onClick={() =>
                onInspect({
                  type: 'exposure-symbol',
                  symbol: e.symbol,
                  netLots: e.netLots,
                  notional: e.notional,
                  var99: e.var99,
                  utilPct: e.utilPct,
                })
              }
              className="text-left bg-[#0c1322] hover:bg-[#151f32] border border-[#1e293b] hover:border-cyan-500/40 rounded-lg p-4 space-y-2 transition-colors cursor-pointer"
            >
              <div className="flex justify-between items-center font-mono-num">
                <span className="text-sm font-bold text-white">{e.symbol}</span>
                <span
                  className={`text-xs font-bold ${
                    e.netLots.startsWith('+') ? 'text-emerald-400' : 'text-rose-400'
                  }`}
                >
                  {e.netLots} Lots ({e.notional})
                </span>
              </div>
              <div className="w-full h-2.5 bg-slate-800 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full ${
                    e.utilPct > 60 ? 'bg-amber-400' : 'bg-cyan-400'
                  }`}
                  style={{ width: `${e.utilPct}%` }}
                />
              </div>
              <div className="flex justify-between text-[11px] text-slate-400 font-mono-num">
                <span>
                  1-Day 99% VaR: <strong className="text-slate-200">{e.var99}</strong>
                </span>
                <span>
                  Cap Utilization: <strong className="text-white">{e.utilPct}%</strong>
                </span>
              </div>
            </button>
          ))}
        </div>
      </div>
    </>
  );
};
