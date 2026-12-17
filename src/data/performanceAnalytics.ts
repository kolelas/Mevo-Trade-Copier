import type { ChartSymbol } from '../types/copier';

export type AnalyticsWeekday = 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat' | 'Sun';

export type AnalyticsTimeBlock =
  | '00-03'
  | '03-06'
  | '06-09'
  | '09-12'
  | '12-15'
  | '15-18'
  | '18-21'
  | '21-24';

export type AnalyticsSession = 'Asia' | 'London' | 'NY Open' | 'NY Overlap' | 'After Hours';

export type AnalyticsQuickRange = '7D' | '30D' | '90D' | 'YTD' | '1Y' | 'ALL';

export type AnalyticsMetricMode = 'netPnl' | 'avgPnl' | 'winRate';

export interface AnalyticsTrade {
  id: string;
  masterId: string;
  symbol: ChartSymbol;
  side: 'BUY' | 'SELL';
  setup: string;
  openDate: string; // YYYY-MM-DD
  openTime: string; // HH:MM:SS
  weekday: AnalyticsWeekday;
  timeBlock: AnalyticsTimeBlock;
  session: AnalyticsSession;
  lots: number;
  entryPrice: number;
  exitPrice: number;
  pnl: number;
  rMultiple: number;
  slippageBps: number;
  latencyMs: number;
  ruleFollowed: boolean;
  reviewTag: string;
  notes: string;
}

export interface AnalyticsFilterState {
  quickRange: AnalyticsQuickRange;
  fromDate: string;
  toDate: string;
  symbol: 'All' | ChartSymbol;
  selectedMasterIds: string[];
  excludedCells: string[]; // e.g. ['Thu|06-09']
  excludedWeekdays: AnalyticsWeekday[];
  excludedBlocks: AnalyticsTimeBlock[];
  excludedSymbols: ChartSymbol[];
}

export interface CellStats {
  key: string;
  weekday: AnalyticsWeekday;
  timeBlock: AnalyticsTimeBlock;
  trades: AnalyticsTrade[];
  count: number;
  wins: number;
  winRate: number;
  netPnl: number;
  avgPnl: number;
  grossProfit: number;
  grossLoss: number;
  avgSlippageBps: number;
}

export interface AggregatedAnalytics {
  trades: AnalyticsTrade[];
  netPnl: number;
  grossProfit: number;
  grossLoss: number;
  maxDrawdown: number;
  maxDrawdownPct: number;
  winRate: number;
  profitFactor: number;
  expectancy: number;
  tradeCount: number;
  tradingDays: number;
  avgLatencyMs: number;
  avgSlippageBps: number;
  ruleCompliancePct: number;
  equitySeries: { index: number; label: string; equity: number; drawdown: number; tradeId: string }[];
  matrix: Record<AnalyticsWeekday, Record<AnalyticsTimeBlock, CellStats>>;
  flatCells: CellStats[];
  worstCell: CellStats | null;
  bestCell: CellStats | null;
  negativeBlockCount: number;
  activeBlockCount: number;
}

export const WEEKDAYS: AnalyticsWeekday[] = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
export const TIME_BLOCKS: AnalyticsTimeBlock[] = [
  '00-03',
  '03-06',
  '06-09',
  '09-12',
  '12-15',
  '15-18',
  '18-21',
  '21-24',
];

export const ANALYTICS_REFERENCE_DATE = '2026-08-04';
export const DEFAULT_SELECTED_MASTER_IDS = ['MA-77401', 'MA-88219'];

export function computeRangeDates(range: AnalyticsQuickRange): { from: string; to: string } {
  const to = ANALYTICS_REFERENCE_DATE;
  switch (range) {
    case '7D':
      return { from: '2026-07-28', to };
    case '30D':
      return { from: '2026-07-05', to };
    case '90D':
      return { from: '2026-05-06', to };
    case 'YTD':
      return { from: '2026-01-01', to };
    case '1Y':
      return { from: '2025-08-04', to };
    case 'ALL':
      return { from: '2025-01-01', to };
  }
}

export const ANALYTICS_TRADES: AnalyticsTrade[] = [
  // =========================================================================
  // Core 30D Window (2026-07-05 — 2026-08-04) for Default 2 Accounts: MA-77401 & MA-88219
  // Ordered chronologically across 4 trading days: Jul 27 (Mon), Jul 29 (Wed), Jul 30 (Thu), Jul 31 (Fri)
  // Net PnL = +1,140.28 | GP = 6,364.30 | GL = 5,224.02 | Max DD = 2,071.05 | WR = 44.4% (8/18) | PF = 1.22 | Exp = 63.35
  // =========================================================================
  {
    id: 'TRD-9401',
    masterId: 'MA-77401',
    symbol: 'EURUSD',
    side: 'SELL',
    setup: 'Asia Range Fade',
    openDate: '2026-07-27',
    openTime: '04:18:12',
    weekday: 'Mon',
    timeBlock: '03-06',
    session: 'Asia',
    lots: 4.5,
    entryPrice: 1.0842,
    exitPrice: 1.0854,
    pnl: -552.0,
    rMultiple: -1.0,
    slippageBps: 0.14,
    latencyMs: 0.41,
    ruleFollowed: true,
    reviewTag: 'Tight Stop Out',
    notes: 'Pre-Frankfurt liquidity sweep hit tight protective stop.',
  },
  {
    id: 'TRD-9402',
    masterId: 'MA-88219',
    symbol: 'XAUUSD',
    side: 'BUY',
    setup: 'London Open Breakout',
    openDate: '2026-07-27',
    openTime: '07:12:44',
    weekday: 'Mon',
    timeBlock: '06-09',
    session: 'London',
    lots: 2.0,
    entryPrice: 2384.1,
    exitPrice: 2385.85,
    pnl: 351.0,
    rMultiple: 0.92,
    slippageBps: -0.08,
    latencyMs: 0.36,
    ruleFollowed: true,
    reviewTag: 'Clean Fill',
    notes: 'Captured initial London impulse with passive limit fill.',
  },
  {
    id: 'TRD-9403',
    masterId: 'MA-77401',
    symbol: 'XAUUSD',
    side: 'BUY',
    setup: 'NY Pre-Open Continuation',
    openDate: '2026-07-27',
    openTime: '10:05:19',
    weekday: 'Mon',
    timeBlock: '09-12',
    session: 'NY Open',
    lots: 3.5,
    entryPrice: 2387.4,
    exitPrice: 2391.45,
    pnl: 1417.5,
    rMultiple: 2.84,
    slippageBps: -0.15,
    latencyMs: 0.34,
    ruleFollowed: true,
    reviewTag: 'A+ Execution',
    notes: 'Full target scaled out cleanly into COMEX opening volume.',
  },
  {
    id: 'TRD-9404',
    masterId: 'MA-88219',
    symbol: 'US100',
    side: 'BUY',
    setup: 'VWAP Reclaim',
    openDate: '2026-07-29',
    openTime: '09:42:08',
    weekday: 'Wed',
    timeBlock: '09-12',
    session: 'NY Open',
    lots: 2.2,
    entryPrice: 21310.5,
    exitPrice: 21335.6,
    pnl: 552.39,
    rMultiple: 1.41,
    slippageBps: -0.06,
    latencyMs: 0.37,
    ruleFollowed: true,
    reviewTag: 'Trend Alignment',
    notes: 'Index momentum hold above session VWAP.',
  },
  {
    id: 'TRD-9405',
    masterId: 'MA-77401',
    symbol: 'EURUSD',
    side: 'BUY',
    setup: 'Mid-Session Mean Revert',
    openDate: '2026-07-29',
    openTime: '12:28:51',
    weekday: 'Wed',
    timeBlock: '12-15',
    session: 'NY Overlap',
    lots: 5.0,
    entryPrice: 1.0819,
    exitPrice: 1.0805,
    pnl: -700.0,
    rMultiple: -1.15,
    slippageBps: 0.22,
    latencyMs: 0.44,
    ruleFollowed: false,
    reviewTag: 'Early Entry',
    notes: 'Entered ahead of FOMC minutes chop; wide spread cost 0.22 bps.',
  },
  {
    id: 'TRD-9406',
    masterId: 'MA-88219',
    symbol: 'XAUUSD',
    side: 'SELL',
    setup: 'NY Overlap Fade',
    openDate: '2026-07-29',
    openTime: '14:11:30',
    weekday: 'Wed',
    timeBlock: '12-15',
    session: 'NY Overlap',
    lots: 2.5,
    entryPrice: 2394.8,
    exitPrice: 2392.08,
    pnl: 680.41,
    rMultiple: 1.54,
    slippageBps: -0.11,
    latencyMs: 0.35,
    ruleFollowed: true,
    reviewTag: 'Disciplined Recovery',
    notes: 'Faded exhaustion spike back to London midpoint.',
  },
  // Thu 06-09 — 3 trades totaling -1,704.19 (0.0% WR, largest observed timing drag)
  {
    id: 'TRD-9407',
    masterId: 'MA-77401',
    symbol: 'XAUUSD',
    side: 'BUY',
    setup: 'London Open Breakout',
    openDate: '2026-07-30',
    openTime: '06:22:15',
    weekday: 'Thu',
    timeBlock: '06-09',
    session: 'London',
    lots: 3.0,
    entryPrice: 2390.2,
    exitPrice: 2388.13,
    pnl: -620.19,
    rMultiple: -1.12,
    slippageBps: 0.29,
    latencyMs: 0.49,
    ruleFollowed: false,
    reviewTag: 'Chased Breakout',
    notes: 'False London breakout ahead of ECB release; thin top-of-book.',
  },
  {
    id: 'TRD-9408',
    masterId: 'MA-88219',
    symbol: 'US100',
    side: 'SELL',
    setup: 'London Open Breakout',
    openDate: '2026-07-30',
    openTime: '07:45:02',
    weekday: 'Thu',
    timeBlock: '06-09',
    session: 'London',
    lots: 2.5,
    entryPrice: 21280.0,
    exitPrice: 21303.36,
    pnl: -584.0,
    rMultiple: -1.08,
    slippageBps: 0.31,
    latencyMs: 0.52,
    ruleFollowed: false,
    reviewTag: 'Over-Sized',
    notes: 'Faded European equity gap in low-liquidity window.',
  },
  {
    id: 'TRD-9409',
    masterId: 'MA-77401',
    symbol: 'EURUSD',
    side: 'BUY',
    setup: 'London Reversal',
    openDate: '2026-07-30',
    openTime: '08:38:47',
    weekday: 'Thu',
    timeBlock: '06-09',
    session: 'London',
    lots: 4.0,
    entryPrice: 1.0835,
    exitPrice: 1.0822,
    pnl: -500.0,
    rMultiple: -1.0,
    slippageBps: 0.18,
    latencyMs: 0.43,
    ruleFollowed: true,
    reviewTag: 'Macro Drag',
    notes: 'Stopped out on EUR yield spread widening.',
  },
  // Thu 09-12 — 2 trades totaling +436.73 (-347.27 then +784.00)
  {
    id: 'TRD-9410',
    masterId: 'MA-88219',
    symbol: 'BTCUSD',
    side: 'SELL',
    setup: 'VWAP Reclaim',
    openDate: '2026-07-30',
    openTime: '09:19:23',
    weekday: 'Thu',
    timeBlock: '09-12',
    session: 'NY Open',
    lots: 0.8,
    entryPrice: 95420.0,
    exitPrice: 95854.1,
    pnl: -347.27,
    rMultiple: -0.89,
    slippageBps: 0.25,
    latencyMs: 0.46,
    ruleFollowed: true,
    reviewTag: 'Volatility Stop',
    notes: 'Crypto perp squeeze clipped hard stop; drew peak-to-trough to -2,071.05.',
  },
  {
    id: 'TRD-9411',
    masterId: 'MA-77401',
    symbol: 'XAUUSD',
    side: 'BUY',
    setup: 'NY Pre-Open Continuation',
    openDate: '2026-07-30',
    openTime: '11:04:55',
    weekday: 'Thu',
    timeBlock: '09-12',
    session: 'NY Open',
    lots: 2.8,
    entryPrice: 2382.5,
    exitPrice: 2385.3,
    pnl: 784.0,
    rMultiple: 1.92,
    slippageBps: -0.13,
    latencyMs: 0.35,
    ruleFollowed: true,
    reviewTag: 'A+ Execution',
    notes: 'Captured US jobless claims spike reversion cleanly.',
  },
  // Thu 12-15 — 2 trades totaling -784.00
  {
    id: 'TRD-9412',
    masterId: 'MA-77401',
    symbol: 'US100',
    side: 'BUY',
    setup: 'Mid-Session Mean Revert',
    openDate: '2026-07-30',
    openTime: '12:41:10',
    weekday: 'Thu',
    timeBlock: '12-15',
    session: 'NY Overlap',
    lots: 1.8,
    entryPrice: 21345.0,
    exitPrice: 21322.1,
    pnl: -412.0,
    rMultiple: -1.0,
    slippageBps: 0.16,
    latencyMs: 0.41,
    ruleFollowed: false,
    reviewTag: 'Revenge Risk',
    notes: 'Took secondary setup inside afternoon range chop.',
  },
  {
    id: 'TRD-9413',
    masterId: 'MA-88219',
    symbol: 'EURUSD',
    side: 'SELL',
    setup: 'NY Overlap Fade',
    openDate: '2026-07-30',
    openTime: '14:06:33',
    weekday: 'Thu',
    timeBlock: '12-15',
    session: 'NY Overlap',
    lots: 3.2,
    entryPrice: 1.0792,
    exitPrice: 1.0804,
    pnl: -372.0,
    rMultiple: -0.95,
    slippageBps: 0.12,
    latencyMs: 0.39,
    ruleFollowed: true,
    reviewTag: 'Late Afternoon Fade',
    notes: 'London fix imbalance pushed pair through stop.',
  },
  // Fri 03-06 — 2 trades totaling +1,873.65
  {
    id: 'TRD-9414',
    masterId: 'MA-77401',
    symbol: 'XAUUSD',
    side: 'BUY',
    setup: 'Asia Range Fade',
    openDate: '2026-07-31',
    openTime: '03:34:18',
    weekday: 'Fri',
    timeBlock: '03-06',
    session: 'Asia',
    lots: 3.2,
    entryPrice: 2386.0,
    exitPrice: 2389.5,
    pnl: 1120.0,
    rMultiple: 2.45,
    slippageBps: -0.18,
    latencyMs: 0.33,
    ruleFollowed: true,
    reviewTag: 'A+ Execution',
    notes: 'Strong Asia-to-Frankfurt handoff trend hold.',
  },
  {
    id: 'TRD-9415',
    masterId: 'MA-88219',
    symbol: 'EURUSD',
    side: 'SELL',
    setup: 'Asia Range Fade',
    openDate: '2026-07-31',
    openTime: '05:12:04',
    weekday: 'Fri',
    timeBlock: '03-06',
    session: 'Asia',
    lots: 4.5,
    entryPrice: 1.0831,
    exitPrice: 1.0814,
    pnl: 753.65,
    rMultiple: 1.76,
    slippageBps: -0.09,
    latencyMs: 0.34,
    ruleFollowed: true,
    reviewTag: 'Clean Fill',
    notes: 'Captured clean Friday morning EUR supply zone.',
  },
  // Fri 06-09 — 1 trade totaling -361.64
  {
    id: 'TRD-9416',
    masterId: 'MA-77401',
    symbol: 'US100',
    side: 'SELL',
    setup: 'London Open Breakout',
    openDate: '2026-07-31',
    openTime: '07:52:41',
    weekday: 'Fri',
    timeBlock: '06-09',
    session: 'London',
    lots: 1.5,
    entryPrice: 21380.0,
    exitPrice: 21404.1,
    pnl: -361.64,
    rMultiple: -0.94,
    slippageBps: 0.15,
    latencyMs: 0.4,
    ruleFollowed: true,
    reviewTag: 'Tight Stop Out',
    notes: 'Pre-NFP positioning spiked upside wick.',
  },
  // Fri 09-12 — 2 trades totaling -69.57 (+705.35 and -774.92)
  {
    id: 'TRD-9417',
    masterId: 'MA-88219',
    symbol: 'XAUUSD',
    side: 'BUY',
    setup: 'VWAP Reclaim',
    openDate: '2026-07-31',
    openTime: '09:38:29',
    weekday: 'Fri',
    timeBlock: '09-12',
    session: 'NY Open',
    lots: 2.5,
    entryPrice: 2391.2,
    exitPrice: 2394.02,
    pnl: 705.35,
    rMultiple: 1.65,
    slippageBps: -0.1,
    latencyMs: 0.35,
    ruleFollowed: true,
    reviewTag: 'Clean Fill',
    notes: 'Tracked NY cash open surge with minimal slippage.',
  },
  {
    id: 'TRD-9418',
    masterId: 'MA-77401',
    symbol: 'BTCUSD',
    side: 'BUY',
    setup: 'NY Pre-Open Continuation',
    openDate: '2026-07-31',
    openTime: '11:44:07',
    weekday: 'Fri',
    timeBlock: '09-12',
    session: 'NY Open',
    lots: 1.1,
    entryPrice: 96120.0,
    exitPrice: 95415.5,
    pnl: -774.92,
    rMultiple: -1.18,
    slippageBps: 0.34,
    latencyMs: 0.48,
    ruleFollowed: false,
    reviewTag: 'Pre-Weekend Drift',
    notes: 'Held risk into late-morning weekend de-risking flow.',
  },

  // =========================================================================
  // Additional Trades in 30D Window for Remaining Master Pools (MA-31045, MA-45190, MA-60211, MA-11847)
  // =========================================================================
  {
    id: 'TRD-9421',
    masterId: 'MA-31045',
    symbol: 'XAUUSD',
    side: 'BUY',
    setup: 'London Open Breakout',
    openDate: '2026-07-28',
    openTime: '08:15:11',
    weekday: 'Tue',
    timeBlock: '06-09',
    session: 'London',
    lots: 4.0,
    entryPrice: 2380.4,
    exitPrice: 2384.6,
    pnl: 1680.0,
    rMultiple: 2.3,
    slippageBps: -0.14,
    latencyMs: 0.32,
    ruleFollowed: true,
    reviewTag: 'A+ Execution',
    notes: 'EBS Institutional fill with zero queue delay.',
  },
  {
    id: 'TRD-9422',
    masterId: 'MA-31045',
    symbol: 'EURUSD',
    side: 'SELL',
    setup: 'NY Pre-Open Continuation',
    openDate: '2026-07-29',
    openTime: '15:20:09',
    weekday: 'Wed',
    timeBlock: '15-18',
    session: 'After Hours',
    lots: 5.5,
    entryPrice: 1.0848,
    exitPrice: 1.0829,
    pnl: 1045.0,
    rMultiple: 1.85,
    slippageBps: -0.07,
    latencyMs: 0.34,
    ruleFollowed: true,
    reviewTag: 'Clean Fill',
    notes: 'Dollar strength drift captured into London close.',
  },
  {
    id: 'TRD-9423',
    masterId: 'MA-45190',
    symbol: 'US100',
    side: 'BUY',
    setup: 'Asia Range Fade',
    openDate: '2026-07-28',
    openTime: '01:44:52',
    weekday: 'Tue',
    timeBlock: '00-03',
    session: 'Asia',
    lots: 2.0,
    entryPrice: 21190.0,
    exitPrice: 21228.0,
    pnl: 760.0,
    rMultiple: 1.62,
    slippageBps: -0.05,
    latencyMs: 0.39,
    ruleFollowed: true,
    reviewTag: 'Session Edge',
    notes: 'TY3 Tokyo cross-connect execution.',
  },
  {
    id: 'TRD-9424',
    masterId: 'MA-60211',
    symbol: 'BTCUSD',
    side: 'BUY',
    setup: 'VWAP Reclaim',
    openDate: '2026-08-01',
    openTime: '18:30:15',
    weekday: 'Sat',
    timeBlock: '18-21',
    session: 'After Hours',
    lots: 0.9,
    entryPrice: 95800.0,
    exitPrice: 96340.0,
    pnl: 486.0,
    rMultiple: 1.24,
    slippageBps: 0.11,
    latencyMs: 0.41,
    ruleFollowed: true,
    reviewTag: 'Weekend Crypto',
    notes: 'Saturday crypto desk flow captured steady breakout.',
  },
  {
    id: 'TRD-9425',
    masterId: 'MA-11847',
    symbol: 'XAUUSD',
    side: 'SELL',
    setup: 'NY Overlap Fade',
    openDate: '2026-08-03',
    openTime: '15:48:22',
    weekday: 'Mon',
    timeBlock: '15-18',
    session: 'After Hours',
    lots: 2.4,
    entryPrice: 2398.1,
    exitPrice: 2395.3,
    pnl: 672.0,
    rMultiple: 1.5,
    slippageBps: -0.09,
    latencyMs: 0.36,
    ruleFollowed: true,
    reviewTag: 'Clean Fill',
    notes: 'Criterion tactical mean-reversion capture.',
  },

  // =========================================================================
  // Historical Trades Across 90D / YTD / 1Y / ALL (2025-09 — 2026-06)
  // =========================================================================
  {
    id: 'TRD-9311',
    masterId: 'MA-77401',
    symbol: 'XAUUSD',
    side: 'BUY',
    setup: 'NY Pre-Open Continuation',
    openDate: '2026-06-15',
    openTime: '09:50:12',
    weekday: 'Mon',
    timeBlock: '09-12',
    session: 'NY Open',
    lots: 4.0,
    entryPrice: 2325.0,
    exitPrice: 2331.5,
    pnl: 2600.0,
    rMultiple: 2.75,
    slippageBps: -0.16,
    latencyMs: 0.33,
    ruleFollowed: true,
    reviewTag: 'A+ Execution',
    notes: 'Multi-sleeve breakout aligned with macro treasury bid.',
  },
  {
    id: 'TRD-9312',
    masterId: 'MA-88219',
    symbol: 'EURUSD',
    side: 'BUY',
    setup: 'London Open Breakout',
    openDate: '2026-06-18',
    openTime: '07:10:04',
    weekday: 'Thu',
    timeBlock: '06-09',
    session: 'London',
    lots: 5.0,
    entryPrice: 1.0762,
    exitPrice: 1.0746,
    pnl: -800.0,
    rMultiple: -1.0,
    slippageBps: 0.24,
    latencyMs: 0.45,
    ruleFollowed: false,
    reviewTag: 'Macro Drag',
    notes: 'Same Thursday 06-09 window drag during SNB policy morning.',
  },
  {
    id: 'TRD-9313',
    masterId: 'MA-77401',
    symbol: 'US100',
    side: 'BUY',
    setup: 'VWAP Reclaim',
    openDate: '2026-05-22',
    openTime: '10:15:39',
    weekday: 'Fri',
    timeBlock: '09-12',
    session: 'NY Open',
    lots: 3.0,
    entryPrice: 20980.0,
    exitPrice: 21034.0,
    pnl: 1620.0,
    rMultiple: 2.1,
    slippageBps: -0.1,
    latencyMs: 0.36,
    ruleFollowed: true,
    reviewTag: 'Trend Alignment',
    notes: 'Tech futures reclaim held all afternoon.',
  },
  {
    id: 'TRD-9204',
    masterId: 'MA-88219',
    symbol: 'XAUUSD',
    side: 'BUY',
    setup: 'Asia Range Fade',
    openDate: '2026-03-13',
    openTime: '04:05:27',
    weekday: 'Fri',
    timeBlock: '03-06',
    session: 'Asia',
    lots: 3.5,
    entryPrice: 2260.0,
    exitPrice: 2266.2,
    pnl: 2170.0,
    rMultiple: 2.6,
    slippageBps: -0.14,
    latencyMs: 0.34,
    ruleFollowed: true,
    reviewTag: 'A+ Execution',
    notes: 'Consistent Q1 Friday Asia momentum capture.',
  },
  {
    id: 'TRD-9108',
    masterId: 'MA-31045',
    symbol: 'EURUSD',
    side: 'SELL',
    setup: 'NY Overlap Fade',
    openDate: '2025-11-12',
    openTime: '13:18:45',
    weekday: 'Wed',
    timeBlock: '12-15',
    session: 'NY Overlap',
    lots: 6.0,
    entryPrice: 1.0912,
    exitPrice: 1.0884,
    pnl: 1680.0,
    rMultiple: 2.05,
    slippageBps: -0.12,
    latencyMs: 0.35,
    ruleFollowed: true,
    reviewTag: 'Institutional Flow',
    notes: 'Q4 FX fix flow capture.',
  },
];

export function filterAnalyticsTrades(
  trades: AnalyticsTrade[],
  filters: AnalyticsFilterState,
  applyExclusions: boolean
): AnalyticsTrade[] {
  return trades.filter((t) => {
    if (
      filters.selectedMasterIds.length > 0 &&
      !filters.selectedMasterIds.includes(t.masterId)
    ) {
      return false;
    }
    if (filters.symbol !== 'All' && t.symbol !== filters.symbol) {
      return false;
    }
    if (filters.fromDate && t.openDate < filters.fromDate) {
      return false;
    }
    if (filters.toDate && t.openDate > filters.toDate) {
      return false;
    }
    if (applyExclusions) {
      const cellKey = `${t.weekday}|${t.timeBlock}`;
      if (filters.excludedCells.includes(cellKey)) return false;
      if (filters.excludedWeekdays.includes(t.weekday)) return false;
      if (filters.excludedBlocks.includes(t.timeBlock)) return false;
      if (filters.excludedSymbols.includes(t.symbol)) return false;
    }
    return true;
  });
}

export function aggregateAnalytics(trades: AnalyticsTrade[]): AggregatedAnalytics {
  const sorted = [...trades].sort((a, b) =>
    `${a.openDate} ${a.openTime}`.localeCompare(`${b.openDate} ${b.openTime}`)
  );

  let netPnl = 0;
  let grossProfit = 0;
  let grossLoss = 0;
  let wins = 0;
  let peak = 0;
  let maxDrawdown = 0;
  let latencySum = 0;
  let slippageSum = 0;
  let compliantCount = 0;
  const daysSet = new Set<string>();

  const equitySeries: AggregatedAnalytics['equitySeries'] = [];

  for (let i = 0; i < sorted.length; i++) {
    const t = sorted[i];
    netPnl += t.pnl;
    if (t.pnl >= 0) {
      grossProfit += t.pnl;
      wins += 1;
    } else {
      grossLoss += Math.abs(t.pnl);
    }
    if (netPnl > peak) peak = netPnl;
    const dd = peak - netPnl;
    if (dd > maxDrawdown) maxDrawdown = dd;
    latencySum += t.latencyMs;
    slippageSum += t.slippageBps;
    if (t.ruleFollowed) compliantCount += 1;
    daysSet.add(t.openDate);

    equitySeries.push({
      index: i + 1,
      label: `${t.openDate.slice(5)} ${t.openTime.slice(0, 5)}`,
      equity: +netPnl.toFixed(2),
      drawdown: +-dd.toFixed(2),
      tradeId: t.id,
    });
  }

  const tradeCount = sorted.length;
  const winRate = tradeCount > 0 ? (wins / tradeCount) * 100 : 0;
  const profitFactor =
    grossLoss > 0 ? grossProfit / grossLoss : grossProfit > 0 ? 9.99 : 0;
  const expectancy = tradeCount > 0 ? netPnl / tradeCount : 0;
  const referenceCapital = 50513.4; // Calibrates 2,071.05 peak-to-trough to 4.1% sleeve risk
  const maxDrawdownPct = referenceCapital > 0 ? (maxDrawdown / referenceCapital) * 100 : 0;

  const matrix = {} as Record<AnalyticsWeekday, Record<AnalyticsTimeBlock, CellStats>>;
  const flatCells: CellStats[] = [];

  for (const wd of WEEKDAYS) {
    matrix[wd] = {} as Record<AnalyticsTimeBlock, CellStats>;
    for (const blk of TIME_BLOCKS) {
      const cellTrades = sorted.filter((t) => t.weekday === wd && t.timeBlock === blk);
      const cWins = cellTrades.filter((t) => t.pnl >= 0).length;
      const cNet = cellTrades.reduce((acc, t) => acc + t.pnl, 0);
      const cGp = cellTrades.filter((t) => t.pnl >= 0).reduce((acc, t) => acc + t.pnl, 0);
      const cGl = cellTrades
        .filter((t) => t.pnl < 0)
        .reduce((acc, t) => acc + Math.abs(t.pnl), 0);
      const cSlip =
        cellTrades.length > 0
          ? cellTrades.reduce((acc, t) => acc + t.slippageBps, 0) / cellTrades.length
          : 0;

      const cell: CellStats = {
        key: `${wd}|${blk}`,
        weekday: wd,
        timeBlock: blk,
        trades: cellTrades,
        count: cellTrades.length,
        wins: cWins,
        winRate: cellTrades.length > 0 ? (cWins / cellTrades.length) * 100 : 0,
        netPnl: +cNet.toFixed(2),
        avgPnl: cellTrades.length > 0 ? +(cNet / cellTrades.length).toFixed(2) : 0,
        grossProfit: +cGp.toFixed(2),
        grossLoss: +cGl.toFixed(2),
        avgSlippageBps: +cSlip.toFixed(2),
      };
      matrix[wd][blk] = cell;
      if (cell.count > 0) flatCells.push(cell);
    }
  }

  let worstCell: CellStats | null = null;
  let bestCell: CellStats | null = null;
  for (const c of flatCells) {
    if (!worstCell || c.netPnl < worstCell.netPnl) worstCell = c;
    if (!bestCell || c.netPnl > bestCell.netPnl) bestCell = c;
  }

  const blockTotals = TIME_BLOCKS.map((blk) => {
    const bt = sorted.filter((t) => t.timeBlock === blk);
    return {
      blk,
      count: bt.length,
      net: bt.reduce((acc, t) => acc + t.pnl, 0),
    };
  }).filter((b) => b.count > 0);

  return {
    trades: sorted,
    netPnl: +netPnl.toFixed(2),
    grossProfit: +grossProfit.toFixed(2),
    grossLoss: +grossLoss.toFixed(2),
    maxDrawdown: +maxDrawdown.toFixed(2),
    maxDrawdownPct: +maxDrawdownPct.toFixed(1),
    winRate: +winRate.toFixed(1),
    profitFactor: +profitFactor.toFixed(2),
    expectancy: +expectancy.toFixed(2),
    tradeCount,
    tradingDays: daysSet.size,
    avgLatencyMs: tradeCount > 0 ? +(latencySum / tradeCount).toFixed(2) : 0,
    avgSlippageBps: tradeCount > 0 ? +(slippageSum / tradeCount).toFixed(2) : 0,
    ruleCompliancePct: tradeCount > 0 ? +((compliantCount / tradeCount) * 100).toFixed(1) : 100,
    equitySeries,
    matrix,
    flatCells,
    worstCell,
    bestCell,
    negativeBlockCount: blockTotals.filter((b) => b.net < 0).length,
    activeBlockCount: blockTotals.length,
  };
}

export function formatDisplayDate(iso: string): string {
  if (!iso) return '—';
  const [y, m, d] = iso.split('-').map(Number);
  if (!y || !m || !d) return iso;
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${String(d).padStart(2, '0')} ${months[m - 1]} ${y}`;
}

export function formatSignedCurrency(val: number, showPlus = true): string {
  const abs = Math.abs(val).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  if (val < 0) return `-${abs}`;
  return showPlus && val > 0 ? `+${abs}` : abs;
}
