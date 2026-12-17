import type {
  ChartSymbol,
  MasterAccount,
  MasterAccountConfig,
  MasterRiskPolicy,
  RiskControls,
  SubAccount,
  SymbolMapping,
} from '../types/copier';

export interface SlaveDistributionRecord {
  subId: string;
  client: string;
  broker: string;
  allocatedLots: number;
  filledLots: number;
  fillPrice: number;
  slippageBps: number;
  latencyMs: number;
  status: 'Filled' | 'Partial Fill' | 'Paused / Skipped' | 'Rejected';
}

export interface MasterPosition {
  ticket: string;
  masterId: string;
  symbol: ChartSymbol;
  side: 'BUY' | 'SELL';
  volume: number;
  entryPrice: number;
  currentPrice: number;
  sl: number;
  tp: number;
  floatingPnl: number;
  copiedCount: number;
  totalSubs: number;
  copiedStatus: 'Fully Copied' | 'Partial Sync' | 'Pending Sync';
  openTime: string;
  slaveDistributions: SlaveDistributionRecord[];
}

export interface MasterOrderRecord {
  orderId: string;
  masterId: string;
  symbol: string;
  desc?: string;
  customer?: string;
  side: 'Buy' | 'Sell';
  qty: number;
  filledQty: number;
  type: 'Limit' | 'Market' | 'Stop';
  price: number;
  avgPrice: number;
  tif: 'GTC' | 'IOC' | 'FOK';
  dest: string;
  status: 'New' | 'Filled' | 'Partially Filled' | 'Canceled' | 'Rejected';
  timestamp: string;
  isoDate?: string;
  ageDays?: number;
  username?: string;
  acct?: string;
  reason?: string;
}

export interface MasterCapitalEvent {
  id: string;
  masterId: string;
  date: string;
  type: 'Commitment Adjustment' | 'Sleeve Allocation' | 'Realized Settlement' | 'Margin Rebalance';
  deltaLabel: string;
  committedAfterM: number;
  allocatedAfterM: number;
  operator: string;
}

export interface MasterRiskEvent {
  id: string;
  masterId: string;
  timestamp: string;
  severity: 'INFO' | 'WARN' | 'CRITICAL';
  rule: string;
  detail: string;
  actionTaken: string;
}

export interface MasterConnectivityEvent {
  id: string;
  masterId: string;
  timestamp: string;
  event: string;
  latencyMs: number;
  status: 'Connected' | 'Reconnected' | 'Degraded';
}

export function hydrateMasterAccount(
  m: MasterAccount,
  globalRisk: RiskControls
): Required<
  Pick<
    MasterAccount,
    | 'accountBalance'
    | 'accountEquity'
    | 'usedMargin'
    | 'realisedPnl'
    | 'copySuccessPct'
    | 'lastSyncTs'
    | 'connectionHealth'
    | 'riskPolicy'
    | 'config'
  >
> {
  const committedUsd = m.capitalNum * 1_000_000;
  const accountBalance = m.accountBalance ?? Math.round(committedUsd * 0.96);
  const accountEquity = m.accountEquity ?? accountBalance + m.openPnl;
  const usedMargin = m.usedMargin ?? Math.round(Math.abs(m.netLots) * 28_500);
  const realisedPnl = m.realisedPnl ?? Math.round(committedUsd * 0.042);

  const defaultPolicy: MasterRiskPolicy = {
    maxDailyDdPct: Math.min(globalRisk.dailyEquityDdCap, m.riskTier === 'Tier-1' ? 2.5 : 3.2),
    maxTotalDdPct: Math.min(globalRisk.maxTrailingDdCap, m.riskTier === 'Tier-1' ? 5.0 : 6.0),
    maxOpenLots: Math.max(50, Math.round(m.capitalNum * 4.5)),
    maxExposureM: m.riskLimitNum,
    maxRiskPerTradePct: m.riskTier === 'Tier-1' ? 0.75 : 1.0,
    maxSubAccountRiskPct: 1.5,
    symbolConcentrationPct: 45,
    autoPauseOnBreach: globalRisk.autoFlattenOnBreach,
  };

  const policy: MasterRiskPolicy = {
    ...defaultPolicy,
    ...(m.riskPolicy ?? {}),
    // Strictly prevent master limits from ever exceeding global hard caps
    maxDailyDdPct: Math.min(
      globalRisk.dailyEquityDdCap,
      m.riskPolicy?.maxDailyDdPct ?? defaultPolicy.maxDailyDdPct
    ),
    maxTotalDdPct: Math.min(
      globalRisk.maxTrailingDdCap,
      m.riskPolicy?.maxTotalDdPct ?? defaultPolicy.maxTotalDdPct
    ),
  };

  const defaultConfig: MasterAccountConfig = {
    brokerServer: `${m.lp.replace(/\s+/g, '')}-${m.region}-PROD`,
    fixVersion: m.id === 'MA-31045' ? 'FIX 5.0 SP2' : 'FIX 4.4',
    signalFeedId: m.region === 'LD4' ? 'SIG-02' : 'SIG-03',
    defaultAllocationMode: 'Proportional Equity',
    allowSubOverrides: true,
    partialFillPolicy: m.id === 'MA-31045' ? 'Fill-or-Kill Sweep' : 'Proportional Pro-Rata',
    maxSlippagePips: m.riskTier === 'Tier-1' ? 1.2 : 1.8,
    copyPendingOrders: true,
    stealthSlTp: true,
    notifications: {
      email: true,
      platform: true,
      telegram: m.riskTier === 'Tier-1',
    },
    authorizedUserIds: ['USR-1', 'USR-2', 'USR-3'],
  };

  return {
    accountBalance,
    accountEquity,
    usedMargin,
    realisedPnl,
    copySuccessPct: m.copySuccessPct ?? (m.status === 'Active' ? 99.6 : 94.2),
    lastSyncTs: m.lastSyncTs ?? '2026-12-16 14:22:08 UTC',
    connectionHealth:
      m.connectionHealth ?? (m.status === 'Halted' ? 'Disconnected' : 'Healthy'),
    riskPolicy: policy,
    config: { ...defaultConfig, ...(m.config ?? {}) },
  };
}

export interface AllocationPreviewInput {
  masterEquityUsd: number;
  masterBalanceUsd: number;
  masterSignalLots: number;
  symbol: ChartSymbol;
  stopLossPips: number;
  subAccount: SubAccount;
  proposedMode: string;
  proposedMultiplierValue: number;
  symbolMapping?: SymbolMapping;
  maxOpenLotsCap: number;
}

export interface AllocationPreviewResult {
  originalLots: number;
  proposedRawLots: number;
  proposedRoundedLots: number;
  lotStep: number;
  contractMult: number;
  riskUsd: number;
  riskPctOfSubEquity: number;
  estimatedMarginUsd: number;
  remainingFreeMarginUsd: number;
  withinLotCap: boolean;
  withinMargin: boolean;
  withinDailyDdBuffer: boolean;
  formulaExplanation: string;
}

function parseNumericMultiplier(raw: string): number {
  const n = parseFloat(raw);
  return Number.isFinite(n) && n > 0 ? n : 1.0;
}

function computeLotsForMode(
  mode: string,
  mult: number,
  masterLots: number,
  masterEquity: number,
  masterBalance: number,
  subEquity: number,
  subBalance: number,
  stopLossPips: number,
  pipValuePerLot: number
): { lots: number; formula: string } {
  switch (mode) {
    case 'Proportional Equity': {
      const ratio = masterEquity > 0 ? subEquity / masterEquity : 0;
      const lots = masterLots * ratio * mult;
      return {
        lots,
        formula: `${masterLots.toFixed(2)} lots × ($${(subEquity / 1e6).toFixed(2)}M / $${(masterEquity / 1e6).toFixed(2)}M) × ${mult.toFixed(2)}x`,
      };
    }
    case 'Proportional Balance': {
      const ratio = masterBalance > 0 ? subBalance / masterBalance : 0;
      const lots = masterLots * ratio * mult;
      return {
        lots,
        formula: `${masterLots.toFixed(2)} lots × ($${(subBalance / 1e6).toFixed(2)}M / $${(masterBalance / 1e6).toFixed(2)}M) × ${mult.toFixed(2)}x`,
      };
    }
    case 'Risk % Per Trade': {
      const riskBudget = subEquity * (mult / 100);
      const denom = Math.max(1, stopLossPips * pipValuePerLot);
      const lots = riskBudget / denom;
      return {
        lots,
        formula: `($${(subEquity / 1e6).toFixed(2)}M × ${mult.toFixed(2)}%) / (${stopLossPips} SL pips × $${pipValuePerLot}/pip)`,
      };
    }
    case 'MAM Cash Allocation': {
      const ratio = masterEquity > 0 ? subEquity / masterEquity : 0;
      const lots = masterLots * ratio * mult;
      return {
        lots,
        formula: `MAM Cash Share (${(ratio * 100).toFixed(2)}% of pool) × ${masterLots.toFixed(2)} lots × ${mult.toFixed(2)}x`,
      };
    }
    case 'Fixed Lot':
    default:
      return {
        lots: mult,
        formula: `Fixed Lot override = ${mult.toFixed(2)} lots regardless of master volume`,
      };
  }
}

export function computeAllocationPreview(
  input: AllocationPreviewInput
): AllocationPreviewResult {
  const lotStep = input.symbolMapping?.lotStep ?? 0.01;
  const contractMult = input.symbolMapping?.contractMult ?? 1.0;
  const pipValuePerLot = input.symbol === 'XAUUSD' ? 10 : input.symbol === 'US100' ? 20 : 10;
  const marginPerLot =
    input.symbol === 'XAUUSD'
      ? 2400
      : input.symbol === 'BTCUSD'
        ? 4800
        : input.symbol === 'US100'
          ? 2100
          : 1100;

  const origMult = parseNumericMultiplier(input.subAccount.multiplier);
  const origCalc = computeLotsForMode(
    input.subAccount.mode,
    origMult,
    input.masterSignalLots,
    input.masterEquityUsd,
    input.masterBalanceUsd,
    input.subAccount.equity,
    input.subAccount.balance,
    input.stopLossPips,
    pipValuePerLot
  );

  const propCalc = computeLotsForMode(
    input.proposedMode,
    input.proposedMultiplierValue,
    input.masterSignalLots,
    input.masterEquityUsd,
    input.masterBalanceUsd,
    input.subAccount.equity,
    input.subAccount.balance,
    input.stopLossPips,
    pipValuePerLot
  );

  const rawAdjusted = propCalc.lots * contractMult;
  const rounded = Math.max(lotStep, Math.round(rawAdjusted / lotStep) * lotStep);
  const roundedOrig = Math.max(
    lotStep,
    Math.round((origCalc.lots * contractMult) / lotStep) * lotStep
  );

  const riskUsd = rounded * input.stopLossPips * pipValuePerLot;
  const riskPctOfSubEquity =
    input.subAccount.equity > 0 ? (riskUsd / input.subAccount.equity) * 100 : 0;
  const estimatedMarginUsd = rounded * marginPerLot;
  const existingUsedMargin = input.subAccount.openLots * marginPerLot;
  const remainingFreeMarginUsd = Math.max(
    0,
    input.subAccount.equity - existingUsedMargin - estimatedMarginUsd
  );

  return {
    originalLots: +roundedOrig.toFixed(2),
    proposedRawLots: +rawAdjusted.toFixed(4),
    proposedRoundedLots: +rounded.toFixed(2),
    lotStep,
    contractMult,
    riskUsd: +riskUsd.toFixed(2),
    riskPctOfSubEquity: +riskPctOfSubEquity.toFixed(2),
    estimatedMarginUsd: +estimatedMarginUsd.toFixed(2),
    remainingFreeMarginUsd: +remainingFreeMarginUsd.toFixed(2),
    withinLotCap: rounded + input.subAccount.openLots <= input.maxOpenLotsCap,
    withinMargin: estimatedMarginUsd + existingUsedMargin < input.subAccount.equity * 0.85,
    withinDailyDdBuffer: input.subAccount.dailyDd + riskPctOfSubEquity < input.subAccount.maxDd,
    formulaExplanation: propCalc.formula,
  };
}

export const MASTER_POSITIONS: MasterPosition[] = [
  {
    ticket: 'POS-77401-A',
    masterId: 'MA-77401',
    symbol: 'XAUUSD',
    side: 'BUY',
    volume: 38.5,
    entryPrice: 2386.4,
    currentPrice: 2389.5,
    sl: 2378.0,
    tp: 2404.0,
    floatingPnl: 119350,
    copiedCount: 42,
    totalSubs: 42,
    copiedStatus: 'Fully Copied',
    openTime: '2026-12-16 11:14:22',
    slaveDistributions: [
      {
        subId: 'SUB-9011',
        client: 'Apex Sleeve A (Zurich)',
        broker: 'IC Markets Prime',
        allocatedLots: 5.75,
        filledLots: 5.75,
        fillPrice: 2386.38,
        slippageBps: -0.08,
        latencyMs: 0.34,
        status: 'Filled',
      },
      {
        subId: 'SUB-9012',
        client: 'Apex Prop Desk #4',
        broker: 'Pepperstone Inst.',
        allocatedLots: 2.5,
        filledLots: 2.1,
        fillPrice: 2386.46,
        slippageBps: 0.25,
        latencyMs: 0.48,
        status: 'Partial Fill',
      },
    ],
  },
  {
    ticket: 'POS-77401-B',
    masterId: 'MA-77401',
    symbol: 'EURUSD',
    side: 'SELL',
    volume: 26.0,
    entryPrice: 1.0842,
    currentPrice: 1.0831,
    sl: 1.0875,
    tp: 1.078,
    floatingPnl: 28850,
    copiedCount: 41,
    totalSubs: 42,
    copiedStatus: 'Partial Sync',
    openTime: '2026-12-16 12:40:09',
    slaveDistributions: [
      {
        subId: 'SUB-9011',
        client: 'Apex Sleeve A (Zurich)',
        broker: 'IC Markets Prime',
        allocatedLots: 3.9,
        filledLots: 3.9,
        fillPrice: 1.0842,
        slippageBps: 0.0,
        latencyMs: 0.31,
        status: 'Filled',
      },
      {
        subId: 'SUB-9012',
        client: 'Apex Prop Desk #4',
        broker: 'Pepperstone Inst.',
        allocatedLots: 1.68,
        filledLots: 1.68,
        fillPrice: 1.0841,
        slippageBps: -0.09,
        latencyMs: 0.39,
        status: 'Filled',
      },
    ],
  },
  {
    ticket: 'POS-88219-A',
    masterId: 'MA-88219',
    symbol: 'EURUSD',
    side: 'SELL',
    volume: 42.0,
    entryPrice: 1.0851,
    currentPrice: 1.0829,
    sl: 1.0885,
    tp: 1.079,
    floatingPnl: 94150,
    copiedCount: 36,
    totalSubs: 36,
    copiedStatus: 'Fully Copied',
    openTime: '2026-12-16 10:05:44',
    slaveDistributions: [
      {
        subId: 'SUB-9048',
        client: 'Summit Cayman Feeder',
        broker: 'LMAX Global',
        allocatedLots: 9.5,
        filledLots: 9.5,
        fillPrice: 1.0851,
        slippageBps: -0.04,
        latencyMs: 0.37,
        status: 'Filled',
      },
    ],
  },
  {
    ticket: 'POS-31045-A',
    masterId: 'MA-31045',
    symbol: 'US100',
    side: 'BUY',
    volume: 88.0,
    entryPrice: 21310.0,
    currentPrice: 21430.5,
    sl: 21180.0,
    tp: 21600.0,
    floatingPnl: 212400,
    copiedCount: 58,
    totalSubs: 58,
    copiedStatus: 'Fully Copied',
    openTime: '2026-12-16 09:32:18',
    slaveDistributions: [
      {
        subId: 'SUB-9102',
        client: 'Vanguard EMEA Pension',
        broker: 'Saxo Prime',
        allocatedLots: 16.5,
        filledLots: 16.5,
        fillPrice: 21310.2,
        slippageBps: 0.04,
        latencyMs: 0.34,
        status: 'Filled',
      },
    ],
  },
  {
    ticket: 'POS-45190-A',
    masterId: 'MA-45190',
    symbol: 'BTCUSD',
    side: 'BUY',
    volume: 19.5,
    entryPrice: 95480.0,
    currentPrice: 96110.0,
    sl: 94200.0,
    tp: 97500.0,
    floatingPnl: 31800,
    copiedCount: 27,
    totalSubs: 28,
    copiedStatus: 'Partial Sync',
    openTime: '2026-12-16 08:15:30',
    slaveDistributions: [
      {
        subId: 'SUB-9139',
        client: 'Blackwood Asia Sleeve',
        broker: 'FP Markets Pro',
        allocatedLots: 2.5,
        filledLots: 0,
        fillPrice: 0,
        slippageBps: 0,
        latencyMs: 0,
        status: 'Paused / Skipped',
      },
    ],
  },
  {
    ticket: 'POS-60211-A',
    masterId: 'MA-60211',
    symbol: 'EURUSD',
    side: 'SELL',
    volume: 14.0,
    entryPrice: 1.0818,
    currentPrice: 1.0824,
    sl: 1.085,
    tp: 1.076,
    floatingPnl: -8450,
    copiedCount: 18,
    totalSubs: 19,
    copiedStatus: 'Partial Sync',
    openTime: '2026-12-16 13:12:04',
    slaveDistributions: [
      {
        subId: 'SUB-9184',
        client: 'Helios Quant Vault',
        broker: 'Interactive Brokers',
        allocatedLots: 4.8,
        filledLots: 3.6,
        fillPrice: 1.0817,
        slippageBps: 0.31,
        latencyMs: 0.52,
        status: 'Partial Fill',
      },
    ],
  },
  {
    ticket: 'POS-11847-A',
    masterId: 'MA-11847',
    symbol: 'XAUUSD',
    side: 'BUY',
    volume: 11.2,
    entryPrice: 2381.0,
    currentPrice: 2384.4,
    sl: 2372.0,
    tp: 2398.0,
    floatingPnl: 19300,
    copiedCount: 31,
    totalSubs: 31,
    copiedStatus: 'Fully Copied',
    openTime: '2026-12-16 10:49:11',
    slaveDistributions: [],
  },
];

export const MASTER_ORDERS: MasterOrderRecord[] = [
  {
    orderId: '300100000013348',
    masterId: 'MA-77401',
    symbol: 'XAUUSD',
    side: 'Buy',
    qty: 12.5,
    filledQty: 0,
    type: 'Limit',
    price: 2382.5,
    avgPrice: 0,
    tif: 'GTC',
    dest: 'LMAX LD4',
    status: 'New',
    timestamp: 'Dec 16, 26 04:27:47 PM',
  },
  {
    orderId: '300100000013344',
    masterId: 'MA-77401',
    symbol: 'EURUSD',
    side: 'Sell',
    qty: 15.0,
    filledQty: 0,
    type: 'Limit',
    price: 1.0865,
    avgPrice: 0,
    tif: 'GTC',
    dest: 'LMAX LD4',
    status: 'Canceled',
    timestamp: 'Dec 16, 26 04:22:18 PM',
    reason: 'Cancelled ahead of ECB window',
  },
  {
    orderId: '300100000013341',
    masterId: 'MA-77401',
    symbol: 'XAUUSD',
    side: 'Buy',
    qty: 38.5,
    filledQty: 38.5,
    type: 'Market',
    price: 2386.4,
    avgPrice: 2386.4,
    tif: 'IOC',
    dest: 'LMAX LD4',
    status: 'Filled',
    timestamp: 'Dec 16, 26 11:14:22 AM',
  },
  {
    orderId: '300100000013338',
    masterId: 'MA-77401',
    symbol: 'US100',
    side: 'Buy',
    qty: 10.0,
    filledQty: 6.5,
    type: 'Limit',
    price: 21390.0,
    avgPrice: 21389.5,
    tif: 'GTC',
    dest: 'LMAX LD4',
    status: 'Partially Filled',
    timestamp: 'Dec 16, 26 10:42:05 AM',
    reason: 'Top-of-book liquidity swept; 3.5 lots resting',
  },
  {
    orderId: '300100000013331',
    masterId: 'MA-77401',
    symbol: 'BTCUSD',
    side: 'Buy',
    qty: 8.0,
    filledQty: 0,
    type: 'Market',
    price: 96400.0,
    avgPrice: 0,
    tif: 'FOK',
    dest: 'SAXO PRIME',
    status: 'Rejected',
    timestamp: 'Dec 16, 26 09:18:40 AM',
    reason: 'Spread exceeded 2.8 pip slippage circuit breaker',
  },
  {
    orderId: '300100000013244',
    masterId: 'MA-88219',
    symbol: 'EURUSD',
    side: 'Sell',
    qty: 42.0,
    filledQty: 42.0,
    type: 'Market',
    price: 1.0851,
    avgPrice: 1.0851,
    tif: 'IOC',
    dest: 'CURRENEX NY4',
    status: 'Filled',
    timestamp: 'Dec 16, 26 10:05:44 AM',
  },
  {
    orderId: '300100000013243',
    masterId: 'MA-88219',
    symbol: 'XAUUSD',
    side: 'Buy',
    qty: 18.0,
    filledQty: 0,
    type: 'Limit',
    price: 2378.0,
    avgPrice: 0,
    tif: 'GTC',
    dest: 'CURRENEX NY4',
    status: 'New',
    timestamp: 'Dec 16, 26 03:45:12 PM',
  },
  {
    orderId: '300100000013236',
    masterId: 'MA-31045',
    symbol: 'US100',
    side: 'Buy',
    qty: 88.0,
    filledQty: 88.0,
    type: 'Market',
    price: 21310.0,
    avgPrice: 21310.0,
    tif: 'FOK',
    dest: 'EBS LD4',
    status: 'Filled',
    timestamp: 'Dec 16, 26 09:32:18 AM',
  },
  {
    orderId: '300100000013230',
    masterId: 'MA-60211',
    symbol: 'EURUSD',
    side: 'Sell',
    qty: 14.0,
    filledQty: 10.5,
    type: 'Limit',
    price: 1.0818,
    avgPrice: 1.0818,
    tif: 'IOC',
    dest: 'CBOE FX',
    status: 'Partially Filled',
    timestamp: 'Dec 16, 26 01:12:04 PM',
    reason: 'Remaining 3.5 lots queued for reconciliation',
  },
];

export const MASTER_CAPITAL_EVENTS: MasterCapitalEvent[] = [
  {
    id: 'CAP-101',
    masterId: 'MA-77401',
    date: '2026-12-01',
    type: 'Commitment Adjustment',
    deltaLabel: '+$3.40M',
    committedAfterM: 28.4,
    allocatedAfterM: 6.1,
    operator: 'Marcus Vance',
  },
  {
    id: 'CAP-102',
    masterId: 'MA-77401',
    date: '2026-12-08',
    type: 'Sleeve Allocation',
    deltaLabel: '+$1.85M -> SUB-9012',
    committedAfterM: 28.4,
    allocatedAfterM: 6.1,
    operator: 'Elena Rostova',
  },
  {
    id: 'CAP-103',
    masterId: 'MA-77401',
    date: '2026-12-15',
    type: 'Realized Settlement',
    deltaLabel: '+$214.2K PnL',
    committedAfterM: 28.4,
    allocatedAfterM: 6.1,
    operator: 'SETTLEMENT_DAEMON',
  },
  {
    id: 'CAP-201',
    masterId: 'MA-88219',
    date: '2026-12-04',
    type: 'Commitment Adjustment',
    deltaLabel: '+$11.80M',
    committedAfterM: 81.8,
    allocatedAfterM: 14.8,
    operator: 'Marcus Vance',
  },
  {
    id: 'CAP-301',
    masterId: 'MA-31045',
    date: '2026-12-10',
    type: 'Margin Rebalance',
    deltaLabel: '+$1.20M Free Buffer',
    committedAfterM: 11.3,
    allocatedAfterM: 6.4,
    operator: 'Elena Rostova',
  },
];

export const MASTER_RISK_EVENTS: MasterRiskEvent[] = [
  {
    id: 'RSK-901',
    masterId: 'MA-77401',
    timestamp: '2026-12-16 12:14:02',
    severity: 'WARN',
    rule: 'Sub-Account Partial Fill Lag',
    detail: 'SUB-9012 experienced 12ms partial fill delta (0.40 Lots XAUUSD).',
    actionTaken: 'Queued ORC-301 for Trade Healer inspection',
  },
  {
    id: 'RSK-902',
    masterId: 'MA-77401',
    timestamp: '2026-12-15 14:00:00',
    severity: 'INFO',
    rule: 'Pre-News Blackout Guard',
    detail: 'US CPI release guard paused new entries for 5m pre / 10m post.',
    actionTaken: 'Automatically resumed without breach',
  },
  {
    id: 'RSK-903',
    masterId: 'MA-45190',
    timestamp: '2026-12-16 14:18:09',
    severity: 'WARN',
    rule: 'Sub-Account Paused',
    detail: 'SUB-9139 paused at 1.12% Daily DD; order DLQ-8841 routed to dead-letter.',
    actionTaken: 'Operator confirmation required to resume',
  },
  {
    id: 'RSK-904',
    masterId: 'MA-60211',
    timestamp: '2026-12-16 13:12:08',
    severity: 'WARN',
    rule: 'Broker Requote Timeout',
    detail: 'SUB-9184 missed 1.20 EURUSD lots on Interactive Brokers bridge.',
    actionTaken: 'Flagged ORC-302 in Reconciliation Hub',
  },
];

export const MASTER_CONNECTIVITY_LOGS: MasterConnectivityEvent[] = [
  {
    id: 'CON-1',
    masterId: 'MA-77401',
    timestamp: '2026-12-16 06:00:01',
    event: 'FIX 4.4 Logon Acknowledged (35=A) via LD4-Node_01',
    latencyMs: 0.31,
    status: 'Connected',
  },
  {
    id: 'CON-2',
    masterId: 'MA-77401',
    timestamp: '2026-12-16 11:30:00',
    event: 'Heartbeat TestRequest (35=1) verified with LMAX_PROD_LD4',
    latencyMs: 0.33,
    status: 'Connected',
  },
  {
    id: 'CON-3',
    masterId: 'MA-88219',
    timestamp: '2026-12-16 07:00:02',
    event: 'FIX 4.4 Logon Acknowledged (35=A) via NVA-Node_01',
    latencyMs: 0.41,
    status: 'Connected',
  },
  {
    id: 'CON-4',
    masterId: 'MA-31045',
    timestamp: '2026-12-16 05:58:44',
    event: 'FIX 5.0 SP2 EBS Prime Cross-Connect Verified',
    latencyMs: 0.29,
    status: 'Connected',
  },
];

export interface TerminalQuoteItem {
  id: string;
  symbol: string;
  baseSymbol: ChartSymbol | 'ETHUSD' | 'SOLUSDC' | 'XRPUSDC' | 'AAVEUSDC';
  venue: 'Binance' | 'Deribit' | 'OKX' | 'Bybit' | 'Gate' | 'LMAX Prime' | 'Currenex';
  instrumentType: 'Perpetual' | 'Spot' | 'Future' | 'FX';
  quoteCcy: 'USD' | 'USDC' | 'USDT' | 'USDUM' | 'BTC' | 'ETH';
  last: number;
  bid: number;
  ask: number;
  changePct: number;
  digits: number;
}

export const TERMINAL_QUOTES: TerminalQuoteItem[] = [
  {
    id: 'Q-XAU-LMAX',
    symbol: 'XAU/USD Spot',
    baseSymbol: 'XAUUSD',
    venue: 'LMAX Prime',
    instrumentType: 'Spot',
    quoteCcy: 'USD',
    last: 2389.5,
    bid: 2389.3,
    ask: 2389.7,
    changePct: 0.42,
    digits: 2,
  },
  {
    id: 'Q-EUR-LMAX',
    symbol: 'EUR/USD FX',
    baseSymbol: 'EURUSD',
    venue: 'LMAX Prime',
    instrumentType: 'FX',
    quoteCcy: 'USD',
    last: 1.0831,
    bid: 1.083,
    ask: 1.0832,
    changePct: -0.18,
    digits: 4,
  },
  {
    id: 'Q-US100-CUR',
    symbol: 'US100/USD Future',
    baseSymbol: 'US100',
    venue: 'Currenex',
    instrumentType: 'Future',
    quoteCcy: 'USD',
    last: 21430.5,
    bid: 21429.75,
    ask: 21431.25,
    changePct: 0.85,
    digits: 2,
  },
  {
    id: 'Q-BTC-BIN',
    symbol: 'BTC_USDT-Perpetual',
    baseSymbol: 'BTCUSD',
    venue: 'Binance',
    instrumentType: 'Perpetual',
    quoteCcy: 'USDT',
    last: 96110.0,
    bid: 96108.5,
    ask: 96111.5,
    changePct: 1.64,
    digits: 1,
  },
  {
    id: 'Q-BTC-DER',
    symbol: 'BTC/USDC',
    baseSymbol: 'BTCUSD',
    venue: 'Deribit',
    instrumentType: 'Spot',
    quoteCcy: 'USDC',
    last: 96114.0,
    bid: 96110.0,
    ask: 96118.0,
    changePct: 1.61,
    digits: 1,
  },
  {
    id: 'Q-ETH-BIN',
    symbol: 'ETH/USD Perpetual',
    baseSymbol: 'ETHUSD',
    venue: 'Binance',
    instrumentType: 'Perpetual',
    quoteCcy: 'USD',
    last: 2733.09,
    bid: 2732.69,
    ask: 2733.09,
    changePct: -1.38,
    digits: 2,
  },
  {
    id: 'Q-SOL-DER',
    symbol: 'SOL/USDC',
    baseSymbol: 'SOLUSDC',
    venue: 'Deribit',
    instrumentType: 'Spot',
    quoteCcy: 'USDC',
    last: 111.63,
    bid: 103.5,
    ask: 121.36,
    changePct: 0.0,
    digits: 2,
  },
  {
    id: 'Q-XRP-DER',
    symbol: 'XRP/USDC',
    baseSymbol: 'XRPUSDC',
    venue: 'Deribit',
    instrumentType: 'Spot',
    quoteCcy: 'USDC',
    last: 1.8711,
    bid: 1.813,
    ask: 1.8711,
    changePct: 0.0,
    digits: 4,
  },
  {
    id: 'Q-AAVE-BIN',
    symbol: 'AAVE/USDC',
    baseSymbol: 'AAVEUSDC',
    venue: 'Binance',
    instrumentType: 'Spot',
    quoteCcy: 'USDC',
    last: 146.5,
    bid: 140.24,
    ask: 140.28,
    changePct: -0.45,
    digits: 2,
  },
  {
    id: 'Q-BTC-OKX',
    symbol: 'BTC_USD-Perpetual',
    baseSymbol: 'BTCUSD',
    venue: 'OKX',
    instrumentType: 'Perpetual',
    quoteCcy: 'USDUM',
    last: 96105.0,
    bid: 96102.0,
    ask: 96108.0,
    changePct: 1.58,
    digits: 1,
  },
  {
    id: 'Q-XAU-BYB',
    symbol: 'XAU/USDT Perpetual',
    baseSymbol: 'XAUUSD',
    venue: 'Bybit',
    instrumentType: 'Perpetual',
    quoteCcy: 'USDT',
    last: 2389.8,
    bid: 2389.4,
    ask: 2390.1,
    changePct: 0.44,
    digits: 2,
  },
  {
    id: 'Q-ETH-GATE',
    symbol: 'ETH/USDC',
    baseSymbol: 'ETHUSD',
    venue: 'Gate',
    instrumentType: 'Spot',
    quoteCcy: 'ETH',
    last: 2733.4,
    bid: 2732.9,
    ask: 2733.9,
    changePct: -1.12,
    digits: 2,
  },
];

export const TERMINAL_EXPIRIES = [
  '2026-12-18',
  '2026-12-26',
  '2026-12-31',
  '2027-01-15',
  '2027-01-29',
  '2027-02-27',
  '2027-03-26',
  '2027-06-25',
];

export interface OptionChainRow {
  strike: number;
  call: {
    oi: number;
    rho: number;
    vega: number;
    theta: number;
    bidIv: number;
    bidSz: number;
    bid: number;
    ask: number;
    askSz: number;
    askIv: number;
    delta: number;
  };
  put: {
    delta: number;
    bidIv: number;
    bidSz: number;
    bid: number;
    ask: number;
    askSz: number;
    askIv: number;
    theta: number;
    vega: number;
    rho: number;
    oi: number;
  };
}

export function getTerminalOptionChain(
  symbol: string,
  expiry: string
): { underlyingSpot: number; timeToExpiry: string; rows: OptionChainRow[] } {
  const sym = symbol.toUpperCase();
  const baseSpot = sym.includes('BTC')
    ? 96110
    : sym.includes('XAU')
      ? 2390
      : sym.includes('US100')
        ? 21430
        : sym.includes('ETH')
          ? 2733
          : sym.includes('EUR')
            ? 1.083
            : sym.includes('SOL')
              ? 112
              : 146;

  const step = sym.includes('BTC')
    ? 1000
    : sym.includes('US100')
      ? 100
      : sym.includes('XAU')
        ? 25
        : sym.includes('ETH')
          ? 50
          : sym.includes('EUR')
            ? 0.005
            : 5;

  const decimals = sym.includes('EUR') ? 5 : 4;
  const expiryIdx = Math.max(0, TERMINAL_EXPIRIES.indexOf(expiry));
  const timeToExpiry =
    expiryIdx === 0
      ? '1d 14h'
      : expiryIdx === 1
        ? '9d 14h'
        : `${(expiryIdx + 1) * 14}d 06h`;

  const center = Math.round(baseSpot / step) * step;
  const rows: OptionChainRow[] = [];

  for (let i = -5; i <= 5; i++) {
    const strike = +(center + i * step).toFixed(sym.includes('EUR') ? 4 : 2);
    const moneyness = (baseSpot - strike) / Math.max(baseSpot * 0.04, 1e-6);
    const callDelta = Math.min(0.99, Math.max(0.02, +(0.5 + moneyness * 0.34).toFixed(4)));
    const putDelta = +(callDelta - 1).toFixed(4);
    const vega = +Math.max(0.04, (1 - Math.abs(i) * 0.14) * (6.4 + expiryIdx * 0.8)).toFixed(4);
    const theta = +-Math.max(1.2, (1 - Math.abs(i) * 0.12) * (185 / (expiryIdx + 1))).toFixed(3);
    const callMid = Math.max(0.0005, Math.max(0, (baseSpot - strike) / baseSpot) + vega * 0.003);
    const putMid = Math.max(0.0005, Math.max(0, (strike - baseSpot) / baseSpot) + vega * 0.003);

    rows.push({
      strike,
      call: {
        oi: Math.round(35 + (5 - Math.abs(i)) * 42 + ((Math.abs(i) * 17) % 90)),
        rho: +(Math.max(0.001, callDelta * 1.4)).toFixed(5),
        vega,
        theta,
        bidIv: +(42 + Math.abs(i) * 1.8).toFixed(1),
        bidSz: Math.round(5 + ((i + 7) % 19)),
        bid: +Math.max(0.0001, callMid * 0.96).toFixed(decimals),
        ask: +(callMid * 1.04).toFixed(decimals),
        askSz: Math.round(8 + ((i + 11) % 24)),
        askIv: +(44 + Math.abs(i) * 1.9).toFixed(1),
        delta: callDelta,
      },
      put: {
        delta: putDelta,
        bidIv: +(43 + Math.abs(i) * 2.1).toFixed(1),
        bidSz: Math.round(6 + ((i + 9) % 18)),
        bid: +Math.max(0.0001, putMid * 0.95).toFixed(decimals),
        ask: +(putMid * 1.05).toFixed(decimals),
        askSz: Math.round(4 + ((i + 13) % 22)),
        askIv: +(45 + Math.abs(i) * 2.2).toFixed(1),
        theta: +(theta * 0.94).toFixed(3),
        vega,
        rho: +(-Math.max(0.001, Math.abs(putDelta) * 1.2)).toFixed(5),
        oi: Math.round(28 + (5 - Math.abs(i)) * 38 + ((Math.abs(i) * 23) % 85)),
      },
    });
  }

  return { underlyingSpot: baseSpot, timeToExpiry, rows };
}

