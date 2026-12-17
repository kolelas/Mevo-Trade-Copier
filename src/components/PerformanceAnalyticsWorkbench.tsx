import React, { useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  Calendar as CalendarIcon,
  Check,
  ChevronDown,
  Clock,
  Download,
  FlaskConical,
  Grid3X3,
  HelpCircle,
  Layers,
  RotateCcw,
  ShieldCheck,
  SlidersHorizontal,
  Target,
  TrendingUp,
  Wallet,
  X,
} from 'lucide-react';
import type { AppState, ChartSymbol } from '../types/copier';
import type { InspectionTarget } from './InspectionDrawer';
import {
  ANALYTICS_TRADES,
  DEFAULT_SELECTED_MASTER_IDS,
  TIME_BLOCKS,
  WEEKDAYS,
  aggregateAnalytics,
  computeRangeDates,
  filterAnalyticsTrades,
  formatDisplayDate,
  formatSignedCurrency,
  type AnalyticsFilterState,
  type AnalyticsMetricMode,
  type AnalyticsQuickRange,
  type AnalyticsSession,
  type AnalyticsTimeBlock,
  type AnalyticsTrade,
  type AnalyticsWeekday,
  type CellStats,
} from '../data/performanceAnalytics';
import { triggerCsvDownload } from '../utils/storage';

type PrimaryTab = 'time' | 'risk' | 'discipline' | 'symbol-setup';
type TimeSubTab = 'timing-matrix' | 'calendar' | 'trends' | 'periods' | 'time-blocks';

interface PerformanceAnalyticsWorkbenchProps {
  state: AppState;
  onInspect: (target: InspectionTarget) => void;
}

const QUICK_RANGES: AnalyticsQuickRange[] = ['7D', '30D', '90D', 'YTD', '1Y', 'ALL'];
const SYMBOLS: ('All' | ChartSymbol)[] = ['All', 'XAUUSD', 'EURUSD', 'US100', 'BTCUSD'];

export const PerformanceAnalyticsWorkbench: React.FC<PerformanceAnalyticsWorkbenchProps> = ({
  state,
  onInspect,
}) => {
  const [filters, setFilters] = useState<AnalyticsFilterState>(() => {
    const initial = computeRangeDates('30D');
    return {
      quickRange: '30D',
      fromDate: initial.from,
      toDate: initial.to,
      symbol: 'All',
      selectedMasterIds: DEFAULT_SELECTED_MASTER_IDS,
      excludedCells: [],
      excludedWeekdays: [],
      excludedBlocks: [],
      excludedSymbols: [],
    };
  });

  const [primaryTab, setPrimaryTab] = useState<PrimaryTab>('time');
  const [timeSubTab, setTimeSubTab] = useState<TimeSubTab>('timing-matrix');
  const [metricMode, setMetricMode] = useState<AnalyticsMetricMode>('netPnl');
  const [selectedCellKey, setSelectedCellKey] = useState<string | null>('Thu|06-09');
  const [selectedCalendarDate, setSelectedCalendarDate] = useState<string | null>(null);
  const [accountDropdownOpen, setAccountDropdownOpen] = useState(false);
  const [simulatorOpen, setSimulatorOpen] = useState(false);

  const baselineTrades = useMemo(
    () => filterAnalyticsTrades(ANALYTICS_TRADES, filters, false),
    [filters]
  );

  const simulatedTrades = useMemo(
    () => filterAnalyticsTrades(ANALYTICS_TRADES, filters, true),
    [filters]
  );

  const baselineMetrics = useMemo(() => aggregateAnalytics(baselineTrades), [baselineTrades]);
  const activeMetrics = useMemo(() => aggregateAnalytics(simulatedTrades), [simulatedTrades]);

  const hasExclusions =
    filters.excludedCells.length > 0 ||
    filters.excludedWeekdays.length > 0 ||
    filters.excludedBlocks.length > 0 ||
    filters.excludedSymbols.length > 0;

  // Determine which cell the Analyst Memo inspects
  const focusedCell: CellStats | null = useMemo(() => {
    if (selectedCellKey) {
      const [wd, blk] = selectedCellKey.split('|') as [AnalyticsWeekday, AnalyticsTimeBlock];
      const cell = baselineMetrics.matrix[wd]?.[blk];
      if (cell && cell.count > 0) return cell;
    }
    return baselineMetrics.worstCell || baselineMetrics.bestCell;
  }, [selectedCellKey, baselineMetrics]);

  const toggleCellExclusion = (key: string) => {
    setFilters((prev) => {
      const exists = prev.excludedCells.includes(key);
      return {
        ...prev,
        excludedCells: exists
          ? prev.excludedCells.filter((k) => k !== key)
          : [...prev.excludedCells, key],
      };
    });
  };

  const toggleWeekdayExclusion = (wd: AnalyticsWeekday) => {
    setFilters((prev) => ({
      ...prev,
      excludedWeekdays: prev.excludedWeekdays.includes(wd)
        ? prev.excludedWeekdays.filter((w) => w !== wd)
        : [...prev.excludedWeekdays, wd],
    }));
  };

  const toggleBlockExclusion = (blk: AnalyticsTimeBlock) => {
    setFilters((prev) => ({
      ...prev,
      excludedBlocks: prev.excludedBlocks.includes(blk)
        ? prev.excludedBlocks.filter((b) => b !== blk)
        : [...prev.excludedBlocks, blk],
    }));
  };

  const toggleSymbolExclusion = (sym: ChartSymbol) => {
    setFilters((prev) => ({
      ...prev,
      excludedSymbols: prev.excludedSymbols.includes(sym)
        ? prev.excludedSymbols.filter((s) => s !== sym)
        : [...prev.excludedSymbols, sym],
    }));
  };

  const resetExclusions = () => {
    setFilters((prev) => ({
      ...prev,
      excludedCells: [],
      excludedWeekdays: [],
      excludedBlocks: [],
      excludedSymbols: [],
    }));
  };

  const handleSelectQuickRange = (range: AnalyticsQuickRange) => {
    const { from, to } = computeRangeDates(range);
    setFilters((prev) => ({
      ...prev,
      quickRange: range,
      fromDate: from,
      toDate: to,
    }));
  };

  const handleToggleMasterAccount = (masterId: string) => {
    setFilters((prev) => {
      const exists = prev.selectedMasterIds.includes(masterId);
      const next = exists
        ? prev.selectedMasterIds.filter((id) => id !== masterId)
        : [...prev.selectedMasterIds, masterId];
      return { ...prev, selectedMasterIds: next };
    });
  };

  const accountScopeLabel = useMemo(() => {
    const total = state.masterAccounts.length;
    const count = filters.selectedMasterIds.length;
    if (count === 0 || count === total) return `All ${total} accounts`;
    if (count === 1) {
      const match = state.masterAccounts.find((m) => m.id === filters.selectedMasterIds[0]);
      return match ? match.id : '1 account';
    }
    return `${count} accounts`;
  }, [filters.selectedMasterIds, state.masterAccounts]);

  const handleExportAnalyticsCsv = () => {
    const headers = [
      'Trade ID',
      'Master Pool',
      'Date',
      'Time (EST)',
      'Weekday',
      'Time Block',
      'Session',
      'Symbol',
      'Side',
      'Setup',
      'Lots',
      'Entry',
      'Exit',
      'Net PnL',
      'R-Multiple',
      'Slippage (bps)',
      'Latency (ms)',
      'Rule Compliant',
      'Review Tag',
    ];
    const rows = activeMetrics.trades.map((t) => [
      t.id,
      t.masterId,
      t.openDate,
      t.openTime,
      t.weekday,
      t.timeBlock,
      t.session,
      t.symbol,
      t.side,
      t.setup,
      t.lots,
      t.entryPrice,
      t.exitPrice,
      t.pnl.toFixed(2),
      t.rMultiple.toFixed(2),
      t.slippageBps.toFixed(2),
      t.latencyMs.toFixed(2),
      t.ruleFollowed ? 'Yes' : 'No',
      t.reviewTag,
    ]);
    const csv = [headers, ...rows].map((r) => r.join(',')).join('\n');
    triggerCsvDownload(`Mevo_Performance_Analytics_${filters.quickRange}.csv`, csv);
  };

  // Max absolute cell value for color intensity scaling
  const maxAbsCellMetric = useMemo(() => {
    let maxVal = 1;
    for (const c of activeMetrics.flatCells) {
      const val =
        metricMode === 'netPnl'
          ? Math.abs(c.netPnl)
          : metricMode === 'avgPnl'
            ? Math.abs(c.avgPnl)
            : c.winRate;
      if (val > maxVal) maxVal = val;
    }
    return maxVal;
  }, [activeMetrics.flatCells, metricMode]);

  // Derived breakdown groups for Periods / Time Blocks / Calendar / Symbol & Setup
  const calendarDays = useMemo(() => {
    const map = new Map<string, AnalyticsTrade[]>();
    for (const t of activeMetrics.trades) {
      const list = map.get(t.openDate) ?? [];
      list.push(t);
      map.set(t.openDate, list);
    }
    return Array.from(map.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, trades]) => {
        const net = trades.reduce((acc, t) => acc + t.pnl, 0);
        const wins = trades.filter((t) => t.pnl >= 0).length;
        return {
          date,
          weekday: trades[0]?.weekday ?? 'Mon',
          trades,
          count: trades.length,
          netPnl: +net.toFixed(2),
          winRate: +((wins / trades.length) * 100).toFixed(1),
        };
      });
  }, [activeMetrics.trades]);

  const sessionStats = useMemo(() => {
    const sessions: AnalyticsSession[] = ['Asia', 'London', 'NY Open', 'NY Overlap', 'After Hours'];
    return sessions
      .map((session) => {
        const list = activeMetrics.trades.filter((t) => t.session === session);
        const net = list.reduce((acc, t) => acc + t.pnl, 0);
        const wins = list.filter((t) => t.pnl >= 0).length;
        const avgSlip =
          list.length > 0 ? list.reduce((acc, t) => acc + t.slippageBps, 0) / list.length : 0;
        return {
          session,
          trades: list,
          count: list.length,
          netPnl: +net.toFixed(2),
          winRate: list.length > 0 ? +((wins / list.length) * 100).toFixed(1) : 0,
          avgPnl: list.length > 0 ? +(net / list.length).toFixed(2) : 0,
          avgSlippageBps: +avgSlip.toFixed(2),
        };
      })
      .filter((s) => s.count > 0);
  }, [activeMetrics.trades]);

  const timeBlockSummary = useMemo(() => {
    return TIME_BLOCKS.map((blk) => {
      const list = activeMetrics.trades.filter((t) => t.timeBlock === blk);
      const net = list.reduce((acc, t) => acc + t.pnl, 0);
      const wins = list.filter((t) => t.pnl >= 0).length;
      return {
        block: blk,
        trades: list,
        count: list.length,
        netPnl: +net.toFixed(2),
        avgPnl: list.length > 0 ? +(net / list.length).toFixed(2) : 0,
        winRate: list.length > 0 ? +((wins / list.length) * 100).toFixed(1) : 0,
      };
    }).filter((b) => b.count > 0);
  }, [activeMetrics.trades]);

  const symbolBreakdown = useMemo(() => {
    const syms: ChartSymbol[] = ['XAUUSD', 'EURUSD', 'US100', 'BTCUSD'];
    return syms
      .map((sym) => {
        const list = activeMetrics.trades.filter((t) => t.symbol === sym);
        const net = list.reduce((acc, t) => acc + t.pnl, 0);
        const wins = list.filter((t) => t.pnl >= 0).length;
        const avgSlip =
          list.length > 0 ? list.reduce((acc, t) => acc + t.slippageBps, 0) / list.length : 0;
        const avgR =
          list.length > 0 ? list.reduce((acc, t) => acc + t.rMultiple, 0) / list.length : 0;
        return {
          symbol: sym,
          trades: list,
          count: list.length,
          netPnl: +net.toFixed(2),
          winRate: list.length > 0 ? +((wins / list.length) * 100).toFixed(1) : 0,
          avgR: +avgR.toFixed(2),
          avgSlippageBps: +avgSlip.toFixed(2),
        };
      })
      .filter((s) => s.count > 0)
      .sort((a, b) => b.netPnl - a.netPnl);
  }, [activeMetrics.trades]);

  const setupBreakdown = useMemo(() => {
    const map = new Map<string, AnalyticsTrade[]>();
    for (const t of activeMetrics.trades) {
      const list = map.get(t.setup) ?? [];
      list.push(t);
      map.set(t.setup, list);
    }
    return Array.from(map.entries())
      .map(([setup, list]) => {
        const net = list.reduce((acc, t) => acc + t.pnl, 0);
        const wins = list.filter((t) => t.pnl >= 0).length;
        const avgR = list.reduce((acc, t) => acc + t.rMultiple, 0) / list.length;
        return {
          setup,
          trades: list,
          count: list.length,
          netPnl: +net.toFixed(2),
          winRate: +((wins / list.length) * 100).toFixed(1),
          avgR: +avgR.toFixed(2),
        };
      })
      .sort((a, b) => b.netPnl - a.netPnl);
  }, [activeMetrics.trades]);

  // Analyst Memo calculation
  const focusedIsExcluded = focusedCell ? filters.excludedCells.includes(focusedCell.key) : false;
  const focusedSharePct =
    focusedCell && baselineMetrics.tradeCount > 0
      ? ((focusedCell.count / baselineMetrics.tradeCount) * 100).toFixed(1)
      : '0.0';

  const getCellStyle = (cell: CellStats) => {
    const isSelected = focusedCell?.key === cell.key;
    const isExcluded = filters.excludedCells.includes(cell.key);
    if (isExcluded) {
      return 'bg-[#0b101b] border border-dashed border-amber-500/40 opacity-50';
    }
    if (cell.count === 0) {
      return 'bg-[#0c1220] border border-[#1a2234]';
    }
    if (isSelected) {
      return 'bg-[#5a3324]/70 border-2 border-amber-400 shadow-[0_0_0_1px_rgba(245,158,11,0.35)]';
    }

    const raw =
      metricMode === 'netPnl'
        ? cell.netPnl
        : metricMode === 'avgPnl'
          ? cell.avgPnl
          : cell.winRate - 50;
    const ratio = Math.min(1, Math.max(0.18, Math.abs(raw) / maxAbsCellMetric));

    if (metricMode === 'winRate') {
      return cell.winRate >= 50
        ? ratio > 0.55
          ? 'bg-emerald-700/45 border border-emerald-500/45 hover:border-emerald-400'
          : 'bg-emerald-900/35 border border-emerald-600/30 hover:border-emerald-400'
        : ratio > 0.55
          ? 'bg-rose-800/45 border border-rose-500/45 hover:border-rose-400'
          : 'bg-rose-950/55 border border-rose-700/30 hover:border-rose-400';
    }

    if (raw >= 0) {
      return ratio > 0.65
        ? 'bg-emerald-700/50 border border-emerald-500/50 hover:border-emerald-400'
        : ratio > 0.35
          ? 'bg-emerald-800/40 border border-emerald-600/35 hover:border-emerald-400'
          : 'bg-emerald-950/60 border border-emerald-700/30 hover:border-emerald-400';
    }
    return ratio > 0.65
      ? 'bg-rose-800/50 border border-rose-500/50 hover:border-rose-400'
      : ratio > 0.35
        ? 'bg-rose-900/40 border border-rose-600/35 hover:border-rose-400'
        : 'bg-rose-950/55 border border-rose-800/30 hover:border-rose-400';
  };

  return (
    <section
      aria-label="Analytics & Timing Matrix Workbench"
      className="rounded-xl bg-[#0a0f1a] border border-[#1e293b] p-4 sm:p-5 space-y-4"
    >
      {/* Top Analytics Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-lg bg-amber-500/10 border border-amber-500/30 flex items-center justify-center">
            <TrendingUp className="w-4 h-4 text-amber-400" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-bold text-white tracking-tight">Analytics</h2>
              {hasExclusions && (
                <span className="px-2 py-0.5 rounded bg-amber-500/15 border border-amber-500/40 text-[10px] font-mono-num font-semibold text-amber-300">
                  Simulator Active
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          {/* Account Scope Multi-Selector */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setAccountDropdownOpen((o) => !o)}
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#0f1625] hover:bg-[#151f32] border border-[#243045] text-xs text-slate-200 cursor-pointer"
            >
              <Wallet className="w-3.5 h-3.5 text-amber-400" />
              <span className="font-medium">{accountScopeLabel}</span>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
            </button>

            {accountDropdownOpen && (
              <div className="absolute right-0 mt-1.5 w-72 rounded-xl bg-[#0d1424] border border-slate-700 shadow-2xl z-30 p-3 space-y-2.5">
                <div className="flex items-center justify-between pb-1.5 border-b border-[#1e293b]">
                  <span className="text-[11px] font-semibold text-slate-300">
                    Master Strategy Pools
                  </span>
                  <div className="flex items-center gap-2 text-[10px]">
                    <button
                      type="button"
                      onClick={() =>
                        setFilters((prev) => ({
                          ...prev,
                          selectedMasterIds: DEFAULT_SELECTED_MASTER_IDS,
                        }))
                      }
                      className="text-amber-400 hover:underline cursor-pointer"
                    >
                      Default 2
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setFilters((prev) => ({
                          ...prev,
                          selectedMasterIds: state.masterAccounts.map((m) => m.id),
                        }))
                      }
                      className="text-cyan-400 hover:underline cursor-pointer"
                    >
                      All {state.masterAccounts.length}
                    </button>
                  </div>
                </div>
                <div className="space-y-1 max-h-56 overflow-y-auto">
                  {state.masterAccounts.map((m) => {
                    const checked = filters.selectedMasterIds.includes(m.id);
                    return (
                      <div
                        key={m.id}
                        className="flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg hover:bg-[#151f32]"
                      >
                        <button
                          type="button"
                          onClick={() => handleToggleMasterAccount(m.id)}
                          className="flex items-center gap-2 text-left flex-1 min-w-0 cursor-pointer"
                        >
                          <span
                            className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                              checked
                                ? 'bg-amber-500 border-amber-400 text-[#090e1a]'
                                : 'border-slate-600 bg-[#090e1a]'
                            }`}
                          >
                            {checked && <Check className="w-3 h-3 stroke-[3]" />}
                          </span>
                          <div className="min-w-0">
                            <div className="text-[11px] font-semibold text-white truncate">
                              {m.id} · {m.name}
                            </div>
                            <div className="text-[10px] text-slate-400 font-mono-num">
                              ${m.capitalNum.toFixed(1)}M · {m.region}
                            </div>
                          </div>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setAccountDropdownOpen(false);
                            onInspect({ type: 'master-account', id: m.id });
                          }}
                          title={`Inspect ${m.id}`}
                          className="p-1 text-slate-400 hover:text-cyan-400 cursor-pointer"
                        >
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    );
                  })}
                </div>
                <button
                  type="button"
                  onClick={() => setAccountDropdownOpen(false)}
                  className="w-full py-1.5 rounded-lg bg-[#151f32] hover:bg-slate-800 text-[11px] font-semibold text-slate-200 cursor-pointer"
                >
                  Apply Scope
                </button>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={handleExportAnalyticsCsv}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0f1625] hover:bg-[#151f32] border border-[#243045] text-xs font-medium text-slate-200 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-slate-400" />
            Export CSV
          </button>
        </div>
      </div>

      {/* Filter & Quick Range Bar */}
      <div className="rounded-xl bg-[#0e1422] border border-[#1d273b] p-3.5 space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-3">
          {/* Quick range segmented controls */}
          <div className="space-y-1.5">
            <div className="text-[10.5px] font-medium text-slate-400">Quick range</div>
            <div className="inline-flex items-center rounded-lg bg-[#090d16] border border-[#1e293b] p-0.5">
              {QUICK_RANGES.map((rng) => {
                const active = filters.quickRange === rng;
                return (
                  <button
                    key={rng}
                    type="button"
                    onClick={() => handleSelectQuickRange(rng)}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-mono-num font-semibold transition-colors cursor-pointer ${
                      active
                        ? 'bg-slate-100 text-[#090e1a] shadow-xs'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {rng}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right Date Inputs + Symbol + Simulator */}
          <div className="flex flex-wrap items-end gap-2.5">
            <div className="space-y-1.5">
              <label className="block text-[10.5px] font-medium text-slate-400">From</label>
              <input
                type="date"
                value={filters.fromDate}
                onChange={(e) =>
                  setFilters((prev) => ({ ...prev, fromDate: e.target.value }))
                }
                className="bg-[#090d16] border border-[#243045] rounded-lg px-2.5 py-1.5 text-xs font-mono-num text-slate-200 focus:outline-none focus:border-amber-400"
              />
            </div>
            <div className="space-y-1.5">
              <label className="block text-[10.5px] font-medium text-slate-400">To</label>
              <input
                type="date"
                value={filters.toDate}
                onChange={(e) => setFilters((prev) => ({ ...prev, toDate: e.target.value }))}
                className="bg-[#090d16] border border-[#243045] rounded-lg px-2.5 py-1.5 text-xs font-mono-num text-slate-200 focus:outline-none focus:border-amber-400"
              />
            </div>
            <div className="space-y-1.5">
              <label className="block text-[10.5px] font-medium text-slate-400">Symbol</label>
              <select
                value={filters.symbol}
                onChange={(e) =>
                  setFilters((prev) => ({
                    ...prev,
                    symbol: e.target.value as 'All' | ChartSymbol,
                  }))
                }
                className="bg-[#090d16] border border-[#243045] rounded-lg px-3 py-1.5 text-xs text-slate-200 cursor-pointer focus:outline-none focus:border-amber-400"
              >
                {SYMBOLS.map((sym) => (
                  <option key={sym} value={sym}>
                    {sym}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="button"
              onClick={() => setSimulatorOpen((o) => !o)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer transition-colors ${
                simulatorOpen || hasExclusions
                  ? 'bg-amber-500/20 border-amber-400 text-amber-300'
                  : 'bg-[#111827] hover:bg-amber-500/10 border-amber-500/45 text-amber-300'
              }`}
            >
              <FlaskConical className="w-3.5 h-3.5" />
              {simulatorOpen ? 'Hide Simulator' : 'Open Simulator'}
            </button>
          </div>
        </div>

        {/* Active Filters Summary Line */}
        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#1a2234] text-[11px] text-slate-400">
          <span>Active filters:</span>
          <span className="inline-flex items-center gap-1.5 text-slate-200 font-mono-num">
            <CalendarIcon className="w-3 h-3 text-amber-400" />
            {formatDisplayDate(filters.fromDate)} — {formatDisplayDate(filters.toDate)}
          </span>
          <span className="text-slate-600">·</span>
          <span className="text-slate-300 font-mono-num">
            {filters.selectedMasterIds.length > 0
              ? filters.selectedMasterIds.join(', ')
              : 'All Master Pools'}
          </span>
          {filters.symbol !== 'All' && (
            <>
              <span className="text-slate-600">·</span>
              <span className="text-cyan-300 font-mono-num">Symbol: {filters.symbol}</span>
            </>
          )}
          {filters.excludedCells.map((key) => {
            const [wd, blk] = key.split('|');
            return (
              <button
                key={key}
                type="button"
                onClick={() => toggleCellExclusion(key)}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-500/15 border border-amber-500/40 text-amber-300 font-mono-num text-[10px] hover:bg-amber-500/25 cursor-pointer"
              >
                Excluded: {wd} {blk}
                <X className="w-2.5 h-2.5" />
              </button>
            );
          })}
          {hasExclusions && (
            <button
              type="button"
              onClick={resetExclusions}
              className="inline-flex items-center gap-1 text-[10.5px] text-cyan-400 hover:underline ml-auto cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              Reset exclusions
            </button>
          )}
        </div>

        {/* Interactive What-If Edge Simulator Panel */}
        {simulatorOpen && (
          <div className="rounded-xl bg-[#090e1a] border border-amber-500/35 p-4 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="w-4 h-4 text-amber-400" />
                <div>
                  <h4 className="text-xs font-bold text-white">
                    What-If Execution &amp; Timing Exclusion Simulator
                  </h4>
                  <p className="text-[11px] text-slate-400">
                    Toggle time-blocks, weekdays, or symbols to evaluate out-of-sample expectancy uplift
                    against baseline.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={resetExclusions}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#151f32] hover:bg-slate-800 border border-slate-700 text-[11px] text-slate-300 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                Reset All
              </button>
            </div>

            {/* Baseline vs Simulated Telemetry Comparison */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 font-mono-num">
              <div className="bg-[#0e1526] border border-[#1e293b] rounded-lg p-2.5">
                <div className="text-[10px] font-sans text-slate-400">Net PnL Uplift</div>
                <div className="text-sm font-bold text-emerald-400 mt-0.5">
                  {formatSignedCurrency(activeMetrics.netPnl)}
                </div>
                <div className="text-[10px] text-slate-400">
                  vs {formatSignedCurrency(baselineMetrics.netPnl)} (
                  {formatSignedCurrency(activeMetrics.netPnl - baselineMetrics.netPnl)})
                </div>
              </div>
              <div className="bg-[#0e1526] border border-[#1e293b] rounded-lg p-2.5">
                <div className="text-[10px] font-sans text-slate-400">Simulated Max DD</div>
                <div className="text-sm font-bold text-rose-400 mt-0.5">
                  {formatSignedCurrency(activeMetrics.maxDrawdown, false)}
                </div>
                <div className="text-[10px] text-slate-400">
                  vs {formatSignedCurrency(baselineMetrics.maxDrawdown, false)}
                </div>
              </div>
              <div className="bg-[#0e1526] border border-[#1e293b] rounded-lg p-2.5">
                <div className="text-[10px] font-sans text-slate-400">Simulated Win Rate</div>
                <div className="text-sm font-bold text-white mt-0.5">{activeMetrics.winRate}%</div>
                <div className="text-[10px] text-slate-400">vs {baselineMetrics.winRate}%</div>
              </div>
              <div className="bg-[#0e1526] border border-[#1e293b] rounded-lg p-2.5">
                <div className="text-[10px] font-sans text-slate-400">Profit Factor</div>
                <div className="text-sm font-bold text-cyan-300 mt-0.5">
                  {activeMetrics.profitFactor.toFixed(2)}
                </div>
                <div className="text-[10px] text-slate-400">
                  vs {baselineMetrics.profitFactor.toFixed(2)}
                </div>
              </div>
              <div className="bg-[#0e1526] border border-[#1e293b] rounded-lg p-2.5">
                <div className="text-[10px] font-sans text-slate-400">Remaining Sample</div>
                <div className="text-sm font-bold text-white mt-0.5">
                  {activeMetrics.tradeCount} / {baselineMetrics.tradeCount}
                </div>
                <div className="text-[10px] text-slate-400">
                  Exp: {formatSignedCurrency(activeMetrics.expectancy, false)}
                </div>
              </div>
            </div>

            {/* Exclusion Controls */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-[11px]">
              <div className="space-y-1.5">
                <div className="text-slate-400 font-semibold">Exclude Weekdays</div>
                <div className="flex flex-wrap gap-1.5">
                  {WEEKDAYS.slice(0, 5).map((wd) => {
                    const ex = filters.excludedWeekdays.includes(wd);
                    return (
                      <button
                        key={wd}
                        type="button"
                        onClick={() => toggleWeekdayExclusion(wd)}
                        className={`px-2 py-1 rounded border font-mono-num cursor-pointer ${
                          ex
                            ? 'bg-rose-500/20 border-rose-500/50 text-rose-300 line-through'
                            : 'bg-[#121a2d] border-[#243045] text-slate-300 hover:border-slate-500'
                        }`}
                      >
                        {wd}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="text-slate-400 font-semibold">Exclude 3-Hour Windows</div>
                <div className="flex flex-wrap gap-1.5">
                  {TIME_BLOCKS.map((blk) => {
                    const ex = filters.excludedBlocks.includes(blk);
                    return (
                      <button
                        key={blk}
                        type="button"
                        onClick={() => toggleBlockExclusion(blk)}
                        className={`px-2 py-1 rounded border font-mono-num cursor-pointer ${
                          ex
                            ? 'bg-rose-500/20 border-rose-500/50 text-rose-300 line-through'
                            : 'bg-[#121a2d] border-[#243045] text-slate-300 hover:border-slate-500'
                        }`}
                      >
                        {blk}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="text-slate-400 font-semibold">Exclude Instruments</div>
                <div className="flex flex-wrap gap-1.5">
                  {(['XAUUSD', 'EURUSD', 'US100', 'BTCUSD'] as ChartSymbol[]).map((sym) => {
                    const ex = filters.excludedSymbols.includes(sym);
                    return (
                      <button
                        key={sym}
                        type="button"
                        onClick={() => toggleSymbolExclusion(sym)}
                        className={`px-2 py-1 rounded border font-mono-num cursor-pointer ${
                          ex
                            ? 'bg-rose-500/20 border-rose-500/50 text-rose-300 line-through'
                            : 'bg-[#121a2d] border-[#243045] text-slate-300 hover:border-slate-500'
                        }`}
                      >
                        {sym}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* 6-Card Live Analytics KPI Strip */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
        <button
          type="button"
          onClick={() =>
            onInspect({
              type: 'kpi',
              key: 'analytics-net-pnl',
              title: 'Filtered Net PnL Attribution',
              value: formatSignedCurrency(activeMetrics.netPnl),
              context: `Gross Profit ${formatSignedCurrency(activeMetrics.grossProfit, false)} minus Gross Loss ${formatSignedCurrency(activeMetrics.grossLoss, false)} across ${activeMetrics.tradeCount} filtered executions.`,
            })
          }
          className="text-left rounded-xl bg-[#0e1422] hover:bg-[#131b2e] border border-[#1d273b] hover:border-amber-500/40 p-3.5 transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between text-[11px] text-slate-400">
            <span className="inline-flex items-center gap-1">
              Net PnL <HelpCircle className="w-3 h-3 text-slate-600" />
            </span>
            <Wallet className="w-3.5 h-3.5 text-amber-400/80" />
          </div>
          <div
            className={`text-xl font-bold font-mono-num mt-2 ${
              activeMetrics.netPnl >= 0 ? 'text-emerald-400' : 'text-rose-400'
            }`}
          >
            {formatSignedCurrency(activeMetrics.netPnl, false)}
          </div>
          <div className="flex items-center justify-between text-[10px] text-slate-500 mt-2.5 pt-2 border-t border-[#1a2234] font-mono-num">
            <span className="font-sans">Gross result</span>
            <span className="text-slate-300">
              {activeMetrics.grossProfit.toLocaleString('en-US', {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}{' '}
              /{' '}
              {activeMetrics.grossLoss.toLocaleString('en-US', {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}
            </span>
          </div>
        </button>

        <button
          type="button"
          onClick={() =>
            onInspect({
              type: 'kpi',
              key: 'analytics-max-dd',
              title: 'Filtered Peak-to-Trough Max Drawdown',
              value: formatSignedCurrency(activeMetrics.maxDrawdown, false),
              context: `Maximum equity excursion peak-to-trough (${activeMetrics.maxDrawdownPct.toFixed(1)}% of sleeve reference allocation) across ${activeMetrics.tradingDays} active trading days.`,
            })
          }
          className="text-left rounded-xl bg-[#0e1422] hover:bg-[#131b2e] border border-[#1d273b] hover:border-amber-500/40 p-3.5 transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between text-[11px] text-slate-400">
            <span className="inline-flex items-center gap-1">
              Max drawdown <HelpCircle className="w-3 h-3 text-slate-600" />
            </span>
            <Activity className="w-3.5 h-3.5 text-amber-400/80" />
          </div>
          <div className="text-xl font-bold font-mono-num text-rose-500 mt-2">
            {activeMetrics.maxDrawdown.toLocaleString('en-US', {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })}
          </div>
          <div className="flex items-center justify-between text-[10px] text-slate-500 mt-2.5 pt-2 border-t border-[#1a2234] font-mono-num">
            <span className="font-sans">Peak to trough</span>
            <span className="text-slate-300">{activeMetrics.maxDrawdownPct.toFixed(1)}%</span>
          </div>
        </button>

        <button
          type="button"
          onClick={() =>
            onInspect({
              type: 'kpi',
              key: 'analytics-win-rate',
              title: 'Sample Win Rate',
              value: `${activeMetrics.winRate.toFixed(1)}%`,
              context: `Evaluated across ${activeMetrics.tradeCount} filtered trades (${Math.round((activeMetrics.winRate / 100) * activeMetrics.tradeCount)} winning executions).`,
            })
          }
          className="text-left rounded-xl bg-[#0e1422] hover:bg-[#131b2e] border border-[#1d273b] hover:border-amber-500/40 p-3.5 transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between text-[11px] text-slate-400">
            <span className="inline-flex items-center gap-1">
              Win rate <HelpCircle className="w-3 h-3 text-slate-600" />
            </span>
            <Target className="w-3.5 h-3.5 text-amber-400/80" />
          </div>
          <div className="text-xl font-bold font-mono-num text-white mt-2">
            {activeMetrics.winRate.toFixed(1)}%
          </div>
          <div className="flex items-center justify-between text-[10px] text-slate-500 mt-2.5 pt-2 border-t border-[#1a2234] font-mono-num">
            <span className="font-sans">Sample</span>
            <span className="text-slate-300">{activeMetrics.tradeCount} Trades</span>
          </div>
        </button>

        <button
          type="button"
          onClick={() =>
            onInspect({
              type: 'kpi',
              key: 'analytics-profit-factor',
              title: 'Filtered Profit Factor',
              value: activeMetrics.profitFactor.toFixed(2),
              context: `Ratio of Gross Profit (${activeMetrics.grossProfit.toFixed(2)}) to Gross Loss (${activeMetrics.grossLoss.toFixed(2)}) under current account & date filters.`,
            })
          }
          className="text-left rounded-xl bg-[#0e1422] hover:bg-[#131b2e] border border-[#1d273b] hover:border-amber-500/40 p-3.5 transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between text-[11px] text-slate-400">
            <span className="inline-flex items-center gap-1">
              Profit factor <HelpCircle className="w-3 h-3 text-slate-600" />
            </span>
            <SlidersHorizontal className="w-3.5 h-3.5 text-amber-400/80" />
          </div>
          <div className="text-xl font-bold font-mono-num text-white mt-2">
            {activeMetrics.profitFactor.toFixed(2)}
          </div>
          <div className="flex items-center justify-between text-[10px] text-slate-500 mt-2.5 pt-2 border-t border-[#1a2234] font-mono-num">
            <span className="font-sans">Gross profit / loss</span>
            <span
              className={
                activeMetrics.profitFactor >= 1 ? 'text-slate-300' : 'text-rose-400'
              }
            >
              {activeMetrics.profitFactor >= 1 ? 'Above breakeven' : 'Below breakeven'}
            </span>
          </div>
        </button>

        <button
          type="button"
          onClick={() =>
            onInspect({
              type: 'kpi',
              key: 'analytics-expectancy',
              title: 'Realized Expectancy per Trade',
              value: formatSignedCurrency(activeMetrics.expectancy, false),
              context: `Average net dollar expectancy per trade across ${activeMetrics.tradeCount} copied positions (Avg Latency: ${activeMetrics.avgLatencyMs}ms).`,
            })
          }
          className="text-left rounded-xl bg-[#0e1422] hover:bg-[#131b2e] border border-[#1d273b] hover:border-amber-500/40 p-3.5 transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between text-[11px] text-slate-400">
            <span className="inline-flex items-center gap-1">
              Expectancy / trade <HelpCircle className="w-3 h-3 text-slate-600" />
            </span>
            <TrendingUp className="w-3.5 h-3.5 text-amber-400/80" />
          </div>
          <div
            className={`text-xl font-bold font-mono-num mt-2 ${
              activeMetrics.expectancy >= 0 ? 'text-emerald-400' : 'text-rose-400'
            }`}
          >
            {activeMetrics.expectancy.toFixed(2)}
          </div>
          <div className="flex items-center justify-between text-[10px] text-slate-500 mt-2.5 pt-2 border-t border-[#1a2234] font-mono-num">
            <span className="font-sans">Net average</span>
            <span className="text-slate-300">per trade</span>
          </div>
        </button>

        <button
          type="button"
          onClick={() =>
            onInspect({
              type: 'analytics-symbol-setup',
              label: `Filtered Sample (${activeMetrics.tradeCount} Trades)`,
              category: 'Session',
              trades: activeMetrics.trades,
            })
          }
          className="text-left rounded-xl bg-[#0e1422] hover:bg-[#131b2e] border border-[#1d273b] hover:border-amber-500/40 p-3.5 transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between text-[11px] text-slate-400">
            <span className="inline-flex items-center gap-1">
              Trades <HelpCircle className="w-3 h-3 text-slate-600" />
            </span>
            <Layers className="w-3.5 h-3.5 text-amber-400/80" />
          </div>
          <div className="text-xl font-bold font-mono-num text-white mt-2">
            {activeMetrics.tradeCount}
          </div>
          <div className="flex items-center justify-between text-[10px] text-slate-500 mt-2.5 pt-2 border-t border-[#1a2234] font-mono-num">
            <span className="font-sans">Trading days</span>
            <span className="text-slate-300">{activeMetrics.tradingDays}</span>
          </div>
        </button>
      </div>

      {/* 4 Primary Domain Tabs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 border border-[#1d273b] rounded-xl overflow-hidden bg-[#0c111d]">
        {(
          [
            {
              id: 'time',
              title: 'Time',
              subtitle: 'Weekday, time-block and session patterns',
            },
            {
              id: 'risk',
              title: 'Risk',
              subtitle: 'Equity path, drawdown and exposure',
            },
            {
              id: 'discipline',
              title: 'Discipline',
              subtitle: 'Reviews, execution and behaviour',
            },
            {
              id: 'symbol-setup',
              title: 'Symbol & Setup',
              subtitle: 'Contribution by symbol and setup',
            },
          ] as { id: PrimaryTab; title: string; subtitle: string }[]
        ).map((tab, idx) => {
          const active = primaryTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setPrimaryTab(tab.id)}
              className={`text-left px-4 py-3 transition-colors cursor-pointer ${
                idx > 0 ? 'border-l border-[#1d273b]' : ''
              } ${
                active
                  ? 'bg-gradient-to-b from-amber-500/20 to-amber-500/5 border-t-2 border-t-amber-400'
                  : 'hover:bg-[#121a2b] border-t-2 border-t-transparent'
              }`}
            >
              <div className={`text-xs font-bold ${active ? 'text-amber-300' : 'text-white'}`}>
                {tab.title}
              </div>
              <div className="text-[11px] text-slate-400 mt-0.5 truncate">{tab.subtitle}</div>
            </button>
          );
        })}
      </div>

      {/* DOMAIN TAB 1: TIME */}
      {primaryTab === 'time' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-stretch">
          {/* Left Sub-Nav (Time breakdown) */}
          <div className="xl:col-span-2 rounded-xl bg-[#0d1321] border border-[#1d273b] p-3 space-y-1.5">
            <div className="px-2 py-1 text-[10.5px] font-medium text-slate-400">Time breakdown</div>
            {(
              [
                { id: 'timing-matrix', label: 'Timing matrix', icon: Grid3X3 },
                { id: 'calendar', label: 'Calendar', icon: CalendarIcon },
                { id: 'trends', label: 'Trends', icon: TrendingUp },
                { id: 'periods', label: 'Periods', icon: Clock },
                { id: 'time-blocks', label: 'Time blocks', icon: Layers },
              ] as { id: TimeSubTab; label: string; icon: React.ComponentType<{ className?: string }> }[]
            ).map((sub) => {
              const Icon = sub.icon;
              const active = timeSubTab === sub.id;
              return (
                <button
                  key={sub.id}
                  type="button"
                  onClick={() => setTimeSubTab(sub.id)}
                  className={`w-full flex items-center gap-2 px-2.5 py-2 rounded-lg text-xs font-medium text-left transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#1a1822] text-amber-300 border border-amber-500/35'
                      : 'text-slate-300 hover:bg-[#141c2e] border border-transparent'
                  }`}
                >
                  <Icon className={`w-3.5 h-3.5 ${active ? 'text-amber-400' : 'text-slate-500'}`} />
                  <span>{sub.label}</span>
                </button>
              );
            })}
          </div>

          {/* Center Interactive View */}
          <div className="xl:col-span-7 rounded-xl bg-[#0d1321] border border-[#1d273b] p-4 flex flex-col justify-between space-y-4">
            {timeSubTab === 'timing-matrix' && (
              <>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="text-[11px] font-semibold text-amber-400">Timing matrix</div>
                    <h3 className="text-sm font-bold text-white mt-0.5">
                      Performance by entry weekday and time block
                    </h3>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Each cell sums the net result of trades entered in that local weekday and time
                      block. Stronger colour means greater net impact.
                    </p>
                  </div>

                  {/* Metric Mode Toggle */}
                  <div className="inline-flex items-center rounded-lg bg-[#080c15] border border-[#1e293b] p-0.5 shrink-0">
                    {(
                      [
                        { id: 'netPnl', label: 'Net PnL' },
                        { id: 'avgPnl', label: 'Avg PnL/trade' },
                        { id: 'winRate', label: 'WR' },
                      ] as { id: AnalyticsMetricMode; label: string }[]
                    ).map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setMetricMode(m.id)}
                        className={`px-2.5 py-1 rounded-md text-[11px] font-semibold cursor-pointer transition-colors ${
                          metricMode === m.id
                            ? 'bg-amber-400 text-[#090e1a]'
                            : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* 7x8 Heatmap Matrix */}
                <div className="overflow-x-auto">
                  <div className="min-w-[640px] space-y-1.5">
                    <div className="grid grid-cols-[46px_repeat(8,minmax(0,1fr))] gap-1.5 text-[10.5px] font-mono-num text-slate-400 text-center pb-1">
                      <div />
                      {TIME_BLOCKS.map((blk) => (
                        <div key={blk}>{blk}</div>
                      ))}
                    </div>

                    {WEEKDAYS.map((wd) => (
                      <div
                        key={wd}
                        className="grid grid-cols-[46px_repeat(8,minmax(0,1fr))] gap-1.5 items-stretch"
                      >
                        <div className="flex items-center text-[11px] text-slate-400 font-medium">
                          {wd}
                        </div>
                        {TIME_BLOCKS.map((blk) => {
                          const cell = activeMetrics.matrix[wd][blk];
                          const baseCell = baselineMetrics.matrix[wd][blk];
                          const activeCell = cell.count > 0 ? cell : baseCell;
                          const isExcluded = filters.excludedCells.includes(cell.key);
                          const hasData = activeCell.count > 0;

                          const formattedMetric =
                            metricMode === 'netPnl'
                              ? formatSignedCurrency(activeCell.netPnl)
                              : metricMode === 'avgPnl'
                                ? formatSignedCurrency(activeCell.avgPnl)
                                : `${activeCell.winRate.toFixed(0)}%`;

                          const valColor =
                            metricMode === 'winRate'
                              ? activeCell.winRate >= 50
                                ? 'text-emerald-300'
                                : 'text-rose-300'
                              : (metricMode === 'netPnl'
                                    ? activeCell.netPnl
                                    : activeCell.avgPnl) >= 0
                                ? 'text-emerald-300'
                                : 'text-rose-300';

                          return (
                            <button
                              key={cell.key}
                              type="button"
                              disabled={!hasData}
                              onClick={() => {
                                if (!hasData) return;
                                setSelectedCellKey(cell.key);
                              }}
                              onDoubleClick={() => {
                                if (!hasData) return;
                                onInspect({
                                  type: 'analytics-cell',
                                  weekday: wd,
                                  timeBlock: blk,
                                  trades: activeCell.trades,
                                  isExcluded,
                                  onToggleExclude: toggleCellExclusion,
                                });
                              }}
                              title={
                                hasData
                                  ? `${wd} ${blk}: ${formatSignedCurrency(activeCell.netPnl)} (${activeCell.count} trades) — Click to analyze, double-click to inspect trades`
                                  : `${wd} ${blk}: No trades`
                              }
                              className={`h-11 rounded-md px-1 flex flex-col items-center justify-center font-mono-num transition-all ${
                                hasData ? 'cursor-pointer' : 'cursor-default'
                              } ${getCellStyle(activeCell)}`}
                            >
                              {hasData ? (
                                <>
                                  <span className={`text-[11px] font-bold leading-tight ${valColor}`}>
                                    {formattedMetric}
                                  </span>
                                  <span className="text-[9.5px] text-slate-300/80 leading-tight mt-0.5">
                                    {activeCell.count} {activeCell.count === 1 ? 'trade' : 'trades'}
                                  </span>
                                </>
                              ) : (
                                <span className="text-slate-600 text-xs">—</span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    ))}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-[10.5px] text-slate-500 pt-1">
                  <span>Local timezone: America/New_York</span>
                  <span>Click any populated cell to load memo · Double-click to inspect fills</span>
                </div>
              </>
            )}

            {timeSubTab === 'calendar' && (
              <div className="space-y-3">
                <div>
                  <div className="text-[11px] font-semibold text-amber-400">Daily P&amp;L Calendar</div>
                  <h3 className="text-sm font-bold text-white mt-0.5">
                    Realized Net Attribution by Trading Session Date
                  </h3>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Click any active trading day to inspect individual session tickets and slippage.
                  </p>
                </div>

                {calendarDays.length === 0 ? (
                  <div className="p-8 text-center text-xs text-slate-400 border border-[#1e293b] rounded-lg">
                    No trading sessions in the active filter window.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                    {calendarDays.map((day) => {
                      const isSel = selectedCalendarDate === day.date;
                      return (
                        <button
                          key={day.date}
                          type="button"
                          onClick={() => {
                            setSelectedCalendarDate(day.date);
                            onInspect({
                              type: 'analytics-symbol-setup',
                              label: `${day.weekday} · ${formatDisplayDate(day.date)}`,
                              category: 'Weekday',
                              trades: day.trades,
                            });
                          }}
                          className={`text-left rounded-lg p-3 border transition-colors cursor-pointer ${
                            isSel
                              ? 'border-amber-400 bg-amber-500/10'
                              : day.netPnl >= 0
                                ? 'bg-emerald-950/25 border-emerald-700/35 hover:border-emerald-400/60'
                                : 'bg-rose-950/25 border-rose-700/35 hover:border-rose-400/60'
                          }`}
                        >
                          <div className="flex items-center justify-between text-[11px]">
                            <span className="font-semibold text-white">
                              {day.weekday} · {formatDisplayDate(day.date)}
                            </span>
                            <span className="font-mono-num text-slate-400">{day.count} trades</span>
                          </div>
                          <div
                            className={`text-lg font-bold font-mono-num mt-1.5 ${
                              day.netPnl >= 0 ? 'text-emerald-400' : 'text-rose-400'
                            }`}
                          >
                            {formatSignedCurrency(day.netPnl)}
                          </div>
                          <div className="text-[10.5px] text-slate-400 mt-1 font-mono-num">
                            Win Rate: {day.winRate}% · Click to inspect →
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {timeSubTab === 'trends' && (
              <div className="space-y-3">
                <div>
                  <div className="text-[11px] font-semibold text-amber-400">Sequential Equity Trend</div>
                  <h3 className="text-sm font-bold text-white mt-0.5">
                    Cumulative Trade-by-Trade Equity Progression
                  </h3>
                </div>
                <div className="border border-[#1e293b] rounded-lg overflow-hidden max-h-80 overflow-y-auto">
                  <table className="w-full text-left text-xs font-mono-num">
                    <thead className="sticky top-0 bg-[#0a0f1c] border-b border-[#1e293b] text-slate-400">
                      <tr>
                        <th className="py-2 px-3">#</th>
                        <th className="py-2 px-2">Ticket</th>
                        <th className="py-2 px-2">Date/Time</th>
                        <th className="py-2 px-2">Symbol</th>
                        <th className="py-2 px-2 text-right">Trade PnL</th>
                        <th className="py-2 px-3 text-right">Cumulative</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#1e293b]/60">
                      {activeMetrics.equitySeries.map((pt, idx) => {
                        const tr = activeMetrics.trades[idx];
                        return (
                          <tr
                            key={pt.tradeId}
                            onClick={() => onInspect({ type: 'analytics-trade', tradeId: pt.tradeId })}
                            className="hover:bg-[#151f32] cursor-pointer"
                          >
                            <td className="py-2 px-3 text-slate-500">{pt.index}</td>
                            <td className="py-2 px-2 text-cyan-400 font-semibold">{pt.tradeId}</td>
                            <td className="py-2 px-2 text-slate-300">{pt.label}</td>
                            <td className="py-2 px-2 text-white font-bold">{tr?.symbol}</td>
                            <td
                              className={`py-2 px-2 text-right ${
                                (tr?.pnl ?? 0) >= 0 ? 'text-emerald-400' : 'text-rose-400'
                              }`}
                            >
                              {formatSignedCurrency(tr?.pnl ?? 0)}
                            </td>
                            <td
                              className={`py-2 px-3 text-right font-bold ${
                                pt.equity >= 0 ? 'text-emerald-300' : 'text-rose-300'
                              }`}
                            >
                              {formatSignedCurrency(pt.equity)}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {timeSubTab === 'periods' && (
              <div className="space-y-3">
                <div>
                  <div className="text-[11px] font-semibold text-amber-400">Market Sessions</div>
                  <h3 className="text-sm font-bold text-white mt-0.5">
                    Attribution by Institutional Liquidity Session
                  </h3>
                </div>
                <div className="border border-[#1e293b] rounded-lg overflow-hidden">
                  <table className="w-full text-left text-xs font-mono-num">
                    <thead className="bg-[#0a0f1c] border-b border-[#1e293b] text-slate-400">
                      <tr>
                        <th className="py-2.5 px-3 font-sans">Session</th>
                        <th className="py-2.5 px-2 text-right">Trades</th>
                        <th className="py-2.5 px-2 text-right">Win Rate</th>
                        <th className="py-2.5 px-2 text-right">Avg / Trade</th>
                        <th className="py-2.5 px-3 text-right">Net PnL</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#1e293b]/70">
                      {sessionStats.map((s) => (
                        <tr
                          key={s.session}
                          onClick={() =>
                            onInspect({
                              type: 'analytics-symbol-setup',
                              label: `${s.session} Liquidity Session`,
                              category: 'Session',
                              trades: s.trades,
                            })
                          }
                          className="hover:bg-[#151f32] cursor-pointer"
                        >
                          <td className="py-2.5 px-3 font-sans font-semibold text-white">
                            {s.session}
                          </td>
                          <td className="py-2.5 px-2 text-right text-slate-300">{s.count}</td>
                          <td className="py-2.5 px-2 text-right text-white">{s.winRate}%</td>
                          <td
                            className={`py-2.5 px-2 text-right ${
                              s.avgPnl >= 0 ? 'text-emerald-400' : 'text-rose-400'
                            }`}
                          >
                            {formatSignedCurrency(s.avgPnl)}
                          </td>
                          <td
                            className={`py-2.5 px-3 text-right font-bold ${
                              s.netPnl >= 0 ? 'text-emerald-400' : 'text-rose-400'
                            }`}
                          >
                            {formatSignedCurrency(s.netPnl)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {timeSubTab === 'time-blocks' && (
              <div className="space-y-3">
                <div>
                  <div className="text-[11px] font-semibold text-amber-400">Time Blocks</div>
                  <h3 className="text-sm font-bold text-white mt-0.5">
                    3-Hour Window Ranking (America/New_York)
                  </h3>
                </div>
                <div className="border border-[#1e293b] rounded-lg overflow-hidden">
                  <table className="w-full text-left text-xs font-mono-num">
                    <thead className="bg-[#0a0f1c] border-b border-[#1e293b] text-slate-400">
                      <tr>
                        <th className="py-2.5 px-3">Block (EST)</th>
                        <th className="py-2.5 px-2 text-right">Trades</th>
                        <th className="py-2.5 px-2 text-right">Win Rate</th>
                        <th className="py-2.5 px-2 text-right">Avg / Trade</th>
                        <th className="py-2.5 px-3 text-right">Net PnL</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#1e293b]/70">
                      {timeBlockSummary.map((b) => (
                        <tr
                          key={b.block}
                          onClick={() =>
                            onInspect({
                              type: 'analytics-symbol-setup',
                              label: `Time Block ${b.block} EST`,
                              category: 'Session',
                              trades: b.trades,
                            })
                          }
                          className="hover:bg-[#151f32] cursor-pointer"
                        >
                          <td className="py-2.5 px-3 font-semibold text-amber-300">{b.block}</td>
                          <td className="py-2.5 px-2 text-right text-slate-300">{b.count}</td>
                          <td className="py-2.5 px-2 text-right text-white">{b.winRate}%</td>
                          <td
                            className={`py-2.5 px-2 text-right ${
                              b.avgPnl >= 0 ? 'text-emerald-400' : 'text-rose-400'
                            }`}
                          >
                            {formatSignedCurrency(b.avgPnl)}
                          </td>
                          <td
                            className={`py-2.5 px-3 text-right font-bold ${
                              b.netPnl >= 0 ? 'text-emerald-400' : 'text-rose-400'
                            }`}
                          >
                            {formatSignedCurrency(b.netPnl)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>

          {/* Right-Hand Analyst Memo Card */}
          <div className="xl:col-span-3 rounded-xl bg-[#0d1321] border border-[#1d273b] p-4 flex flex-col justify-between space-y-4">
            {focusedCell ? (
              <>
                <div className="space-y-3">
                  <div>
                    <div className="text-[11px] font-semibold text-amber-400">Analyst memo</div>
                    <h3 className="text-sm font-bold text-white mt-1 leading-snug">
                      {focusedCell.weekday}, {focusedCell.timeBlock}:{' '}
                      {baselineMetrics.worstCell?.key === focusedCell.key && focusedCell.netPnl < 0
                        ? 'the largest observed timing drag'
                        : baselineMetrics.bestCell?.key === focusedCell.key && focusedCell.netPnl > 0
                          ? 'strongest observed positive window'
                          : focusedCell.netPnl >= 0
                            ? 'positive edge timing cell'
                            : 'negative timing variance cell'}
                    </h3>
                    <p className="text-[11px] text-slate-400 mt-1 leading-relaxed">
                      This is the net sum observed for one entry weekday and time block, specific
                      enough to test as one condition.
                    </p>
                  </div>

                  {/* Observed Impact Box */}
                  <div className="rounded-lg bg-[#090d16] border border-[#1e293b] p-3.5 space-y-1.5">
                    <div className="text-[10.5px] text-slate-400 font-medium">Observed Impact</div>
                    <div
                      className={`text-2xl font-bold font-mono-num ${
                        focusedCell.netPnl >= 0 ? 'text-emerald-400' : 'text-rose-500'
                      }`}
                    >
                      {formatSignedCurrency(focusedCell.netPnl)}
                    </div>
                    <div className="text-[11px] text-slate-400 font-mono-num leading-relaxed">
                      {focusedCell.count} {focusedCell.count === 1 ? 'trade' : 'trades'} in this
                      cell, {formatSignedCurrency(focusedCell.avgPnl)} average per trade and{' '}
                      {focusedCell.winRate.toFixed(1)}% WR.
                    </div>
                  </div>

                  {/* 3 Diagnostic Insights */}
                  <ul className="space-y-2 text-[11px] text-slate-300">
                    <li className="flex items-start gap-2">
                      <Check className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                      <span>
                        {baselineMetrics.negativeBlockCount} of the {baselineMetrics.activeBlockCount}{' '}
                        active time blocks are net negative in this period.
                      </span>
                    </li>
                    <li className="flex items-start gap-2">
                      <Check className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                      <span>
                        The impact is concentrated on {focusedCell.weekday} in the{' '}
                        {focusedCell.timeBlock} block ({focusedCell.avgSlippageBps > 0 ? '+' : ''}
                        {focusedCell.avgSlippageBps.toFixed(2)} bps avg slippage).
                      </span>
                    </li>
                    <li className="flex items-start gap-2">
                      <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                      <span>
                        Testing the exclusion would remove {focusedSharePct}% of trades from the
                        sample.
                      </span>
                    </li>
                  </ul>
                </div>

                <div className="space-y-2 pt-2">
                  <button
                    type="button"
                    onClick={() => toggleCellExclusion(focusedCell.key)}
                    className={`w-full inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-lg border text-xs font-semibold cursor-pointer transition-colors ${
                      focusedIsExcluded
                        ? 'bg-emerald-500/15 hover:bg-emerald-500/25 border-emerald-500/45 text-emerald-300'
                        : 'bg-amber-500/10 hover:bg-amber-500/20 border-amber-500/50 text-amber-300'
                    }`}
                  >
                    <FlaskConical className="w-3.5 h-3.5" />
                    {focusedIsExcluded
                      ? `Restore ${focusedCell.weekday} ${focusedCell.timeBlock} →`
                      : `Simulate exclude ${focusedCell.weekday} ${focusedCell.timeBlock} →`}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onInspect({
                        type: 'analytics-cell',
                        weekday: focusedCell.weekday,
                        timeBlock: focusedCell.timeBlock,
                        trades: focusedCell.trades,
                        isExcluded: focusedIsExcluded,
                        onToggleExclude: toggleCellExclusion,
                      })
                    }
                    className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-[#121a2d] hover:bg-[#19243d] border border-[#243045] text-[11px] font-medium text-slate-200 cursor-pointer"
                  >
                    Inspect {focusedCell.count}{' '}
                    {focusedCell.count === 1 ? 'trade' : 'trades'} in cell →
                  </button>
                </div>
              </>
            ) : (
              <div className="text-xs text-slate-400 p-4">
                No populated matrix cells match the active filters.
              </div>
            )}
          </div>
        </div>
      )}

      {/* DOMAIN TAB 2: RISK */}
      {primaryTab === 'risk' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-7 rounded-xl bg-[#0d1321] border border-[#1d273b] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-[11px] font-semibold text-amber-400">Equity &amp; Drawdown Path</div>
                <h3 className="text-sm font-bold text-white">
                  Peak-to-Trough Excursion Sequence ({activeMetrics.tradeCount} Executions)
                </h3>
              </div>
              <span className="font-mono-num text-xs font-bold text-rose-400">
                Max DD: {formatSignedCurrency(activeMetrics.maxDrawdown, false)} (
                {activeMetrics.maxDrawdownPct.toFixed(1)}%)
              </span>
            </div>

            <div className="border border-[#1e293b] rounded-lg overflow-hidden max-h-80 overflow-y-auto">
              <table className="w-full text-left text-xs font-mono-num">
                <thead className="bg-[#090d16] border-b border-[#1e293b] text-slate-400 sticky top-0">
                  <tr>
                    <th className="py-2 px-3">Trade</th>
                    <th className="py-2 px-2">Symbol</th>
                    <th className="py-2 px-2 text-right">R-Mult</th>
                    <th className="py-2 px-2 text-right">Equity</th>
                    <th className="py-2 px-3 text-right">Drawdown</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1e293b]/70">
                  {activeMetrics.equitySeries.map((pt, i) => {
                    const tr = activeMetrics.trades[i];
                    return (
                      <tr
                        key={pt.tradeId}
                        onClick={() => onInspect({ type: 'analytics-trade', tradeId: pt.tradeId })}
                        className="hover:bg-[#151f32] cursor-pointer"
                      >
                        <td className="py-2 px-3 text-cyan-400 font-semibold">{pt.tradeId}</td>
                        <td className="py-2 px-2 text-white">{tr?.symbol}</td>
                        <td
                          className={`py-2 px-2 text-right ${
                            (tr?.rMultiple ?? 0) >= 0 ? 'text-emerald-400' : 'text-rose-400'
                          }`}
                        >
                          {(tr?.rMultiple ?? 0) >= 0 ? '+' : ''}
                          {(tr?.rMultiple ?? 0).toFixed(2)}R
                        </td>
                        <td
                          className={`py-2 px-2 text-right ${
                            pt.equity >= 0 ? 'text-emerald-300' : 'text-rose-300'
                          }`}
                        >
                          {formatSignedCurrency(pt.equity)}
                        </td>
                        <td
                          className={`py-2 px-3 text-right font-bold ${
                            pt.drawdown < 0 ? 'text-rose-400' : 'text-slate-500'
                          }`}
                        >
                          {pt.drawdown < 0 ? formatSignedCurrency(pt.drawdown) : '0.00'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <div className="lg:col-span-5 rounded-xl bg-[#0d1321] border border-[#1d273b] p-4 space-y-3">
            <div className="text-[11px] font-semibold text-amber-400">Worst Drawdown Contributors</div>
            <h3 className="text-sm font-bold text-white">Largest Adverse Trade Excursions</h3>
            <div className="space-y-2">
              {[...activeMetrics.trades]
                .sort((a, b) => a.pnl - b.pnl)
                .slice(0, 5)
                .map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => onInspect({ type: 'analytics-trade', tradeId: t.id })}
                    className="w-full text-left rounded-lg bg-[#090d16] hover:bg-[#141c2e] border border-[#1e293b] p-3 flex items-center justify-between gap-2 cursor-pointer"
                  >
                    <div>
                      <div className="flex items-center gap-2 font-mono-num text-xs">
                        <span className="text-cyan-400 font-semibold">{t.id}</span>
                        <span className="text-white font-bold">{t.symbol}</span>
                        <span className="text-slate-400">
                          {t.weekday} {t.timeBlock}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-400 mt-0.5">{t.notes}</div>
                    </div>
                    <span className="font-mono-num text-xs font-bold text-rose-400 shrink-0">
                      {formatSignedCurrency(t.pnl)}
                    </span>
                  </button>
                ))}
            </div>
          </div>
        </div>
      )}

      {/* DOMAIN TAB 3: DISCIPLINE */}
      {primaryTab === 'discipline' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="rounded-xl bg-[#0d1321] border border-[#1d273b] p-4">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>Execution Rule Adherence</span>
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
              </div>
              <div className="text-2xl font-bold font-mono-num text-emerald-400 mt-1.5">
                {activeMetrics.ruleCompliancePct}%
              </div>
              <div className="text-[11px] text-slate-400 mt-1">
                Rule-compliant setups vs. early/over-sized deviations
              </div>
            </div>
            <div className="rounded-xl bg-[#0d1321] border border-[#1d273b] p-4">
              <div className="text-xs text-slate-400">Average Slippage Impact</div>
              <div
                className={`text-2xl font-bold font-mono-num mt-1.5 ${
                  activeMetrics.avgSlippageBps <= 0 ? 'text-emerald-400' : 'text-amber-400'
                }`}
              >
                {activeMetrics.avgSlippageBps > 0
                  ? `+${activeMetrics.avgSlippageBps.toFixed(2)}`
                  : activeMetrics.avgSlippageBps.toFixed(2)}{' '}
                bps
              </div>
              <div className="text-[11px] text-slate-400 mt-1">
                Negative bps reflects price-improved passive fills
              </div>
            </div>
            <div className="rounded-xl bg-[#0d1321] border border-[#1d273b] p-4">
              <div className="text-xs text-slate-400">Mean FIX Router Latency</div>
              <div className="text-2xl font-bold font-mono-num text-cyan-400 mt-1.5">
                {activeMetrics.avgLatencyMs.toFixed(2)} ms
              </div>
              <div className="text-[11px] text-slate-400 mt-1">
                Cross-connect mirror latency across filtered fills
              </div>
            </div>
          </div>

          <div className="rounded-xl bg-[#0d1321] border border-[#1d273b] overflow-hidden">
            <div className="px-4 py-3 border-b border-[#1e293b] flex items-center justify-between">
              <h3 className="text-xs font-bold text-white uppercase tracking-wider">
                Post-Trade Discipline &amp; Execution Audit Log
              </h3>
              <span className="text-[11px] text-slate-400">Click any row for execution trace</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs font-mono-num">
                <thead className="bg-[#090d16] border-b border-[#1e293b] text-slate-400">
                  <tr>
                    <th className="py-2.5 px-3">Ticket</th>
                    <th className="py-2 px-2">Window</th>
                    <th className="py-2 px-2">Symbol</th>
                    <th className="py-2 px-2 font-sans">Review Tag</th>
                    <th className="py-2 px-2">Compliance</th>
                    <th className="py-2 px-2 text-right">Slippage</th>
                    <th className="py-2 px-3 text-right">Net PnL</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1e293b]/70">
                  {activeMetrics.trades.map((t) => (
                    <tr
                      key={t.id}
                      onClick={() => onInspect({ type: 'analytics-trade', tradeId: t.id })}
                      className="hover:bg-[#151f32] cursor-pointer"
                    >
                      <td className="py-2.5 px-3 text-cyan-400 font-semibold">{t.id}</td>
                      <td className="py-2 px-2 text-slate-300">
                        {t.weekday} {t.timeBlock}
                      </td>
                      <td className="py-2 px-2 text-white font-bold">{t.symbol}</td>
                      <td className="py-2 px-2 font-sans text-slate-300">{t.reviewTag}</td>
                      <td className="py-2 px-2">
                        <span
                          className={`text-[10.5px] font-semibold ${
                            t.ruleFollowed ? 'text-emerald-400' : 'text-amber-400'
                          }`}
                        >
                          {t.ruleFollowed ? 'In-Policy' : 'Breach'}
                        </span>
                      </td>
                      <td
                        className={`py-2 px-2 text-right ${
                          t.slippageBps <= 0 ? 'text-emerald-400' : 'text-amber-400'
                        }`}
                      >
                        {t.slippageBps > 0 ? `+${t.slippageBps.toFixed(2)}` : t.slippageBps.toFixed(2)}{' '}
                        bps
                      </td>
                      <td
                        className={`py-2 px-3 text-right font-bold ${
                          t.pnl >= 0 ? 'text-emerald-400' : 'text-rose-400'
                        }`}
                      >
                        {formatSignedCurrency(t.pnl)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* DOMAIN TAB 4: SYMBOL & SETUP */}
      {primaryTab === 'symbol-setup' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="rounded-xl bg-[#0d1321] border border-[#1d273b] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-[11px] font-semibold text-amber-400">Instrument Attribution</div>
                <h3 className="text-sm font-bold text-white">Net Contribution by Symbol</h3>
              </div>
              <span className="text-[11px] text-slate-400">Click row to inspect fills</span>
            </div>
            <div className="border border-[#1e293b] rounded-lg overflow-hidden">
              <table className="w-full text-left text-xs font-mono-num">
                <thead className="bg-[#090d16] border-b border-[#1e293b] text-slate-400">
                  <tr>
                    <th className="py-2.5 px-3">Symbol</th>
                    <th className="py-2.5 px-2 text-right">Trades</th>
                    <th className="py-2.5 px-2 text-right">WR</th>
                    <th className="py-2.5 px-2 text-right">Avg R</th>
                    <th className="py-2.5 px-3 text-right">Net PnL</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1e293b]/70">
                  {symbolBreakdown.map((s) => (
                    <tr
                      key={s.symbol}
                      onClick={() =>
                        onInspect({
                          type: 'analytics-symbol-setup',
                          label: s.symbol,
                          category: 'Symbol',
                          trades: s.trades,
                        })
                      }
                      className="hover:bg-[#151f32] cursor-pointer"
                    >
                      <td className="py-2.5 px-3 font-bold text-white">{s.symbol}</td>
                      <td className="py-2.5 px-2 text-right text-slate-300">{s.count}</td>
                      <td className="py-2.5 px-2 text-right text-slate-200">{s.winRate}%</td>
                      <td
                        className={`py-2.5 px-2 text-right ${
                          s.avgR >= 0 ? 'text-emerald-400' : 'text-rose-400'
                        }`}
                      >
                        {s.avgR >= 0 ? '+' : ''}
                        {s.avgR.toFixed(2)}R
                      </td>
                      <td
                        className={`py-2.5 px-3 text-right font-bold ${
                          s.netPnl >= 0 ? 'text-emerald-400' : 'text-rose-400'
                        }`}
                      >
                        {formatSignedCurrency(s.netPnl)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="rounded-xl bg-[#0d1321] border border-[#1d273b] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-[11px] font-semibold text-amber-400">Strategy Setup Attribution</div>
                <h3 className="text-sm font-bold text-white">Performance by Playbook Tag</h3>
              </div>
              <span className="text-[11px] text-slate-400">Click row to inspect fills</span>
            </div>
            <div className="border border-[#1e293b] rounded-lg overflow-hidden">
              <table className="w-full text-left text-xs font-mono-num">
                <thead className="bg-[#090d16] border-b border-[#1e293b] text-slate-400">
                  <tr>
                    <th className="py-2.5 px-3 font-sans">Setup</th>
                    <th className="py-2.5 px-2 text-right">Trades</th>
                    <th className="py-2.5 px-2 text-right">WR</th>
                    <th className="py-2.5 px-2 text-right">Avg R</th>
                    <th className="py-2.5 px-3 text-right">Net PnL</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1e293b]/70">
                  {setupBreakdown.map((st) => (
                    <tr
                      key={st.setup}
                      onClick={() =>
                        onInspect({
                          type: 'analytics-symbol-setup',
                          label: st.setup,
                          category: 'Setup',
                          trades: st.trades,
                        })
                      }
                      className="hover:bg-[#151f32] cursor-pointer"
                    >
                      <td className="py-2.5 px-3 font-sans font-semibold text-white">
                        {st.setup}
                      </td>
                      <td className="py-2.5 px-2 text-right text-slate-300">{st.count}</td>
                      <td className="py-2.5 px-2 text-right text-slate-200">{st.winRate}%</td>
                      <td
                        className={`py-2.5 px-2 text-right ${
                          st.avgR >= 0 ? 'text-emerald-400' : 'text-rose-400'
                        }`}
                      >
                        {st.avgR >= 0 ? '+' : ''}
                        {st.avgR.toFixed(2)}R
                      </td>
                      <td
                        className={`py-2.5 px-3 text-right font-bold ${
                          st.netPnl >= 0 ? 'text-emerald-400' : 'text-rose-400'
                        }`}
                      >
                        {formatSignedCurrency(st.netPnl)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
