import type { AppState, CandleBar, ChartSymbol, NavSection } from '../types/copier';

export const STORAGE_KEY = 'mevo_trade_copier_state_v1';

export const NAV_SECTIONS: NavSection[] = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    items: [
      { id: 'live-overview', label: 'Live Overview' },
      { id: 'performance-metrics', label: 'Performance Metrics' },
      { id: 'live-execution-feed', label: 'Live Execution Feed' },
      { id: 'risk-analytics', label: 'Risk Analytics' },
    ],
  },
  {
    id: 'master-accounts',
    label: 'Master Accounts',
    items: [
      { id: 'master-mass-pool', label: 'Master Mass Pool' },
      { id: 'fix-sessions', label: 'FIX Sessions' },
      { id: 'signal-feeds', label: 'Signal Feeds' },
      { id: 'client-onboarding', label: 'Client Onboarding' },
      { id: 'allocation-node', label: 'Allocation Node' },
    ],
  },
  {
    id: 'sub-accounts',
    label: 'Sub-Accounts',
    items: [
      { id: 'allocation-rules', label: 'Allocation Rules' },
      { id: 'client-feeds', label: 'Client Feeds' },
      { id: 'sub-account-settings', label: 'Sub-Account Settings' },
    ],
  },
  {
    id: 'execution-engine',
    label: 'Execution Engine',
    items: [{ id: 'order-routing-matrix', label: 'Order Routing Matrix' }],
  },
  {
    id: 'allocation-engine',
    label: 'Allocation Engine',
    items: [
      { id: 'latency-monitor', label: 'Latency Monitor' },
      { id: 'slippage-shorteners', label: 'Slippage Shorteners' },
      { id: 'symbol-mapping', label: 'Symbol Mapping Table' },
      { id: 'allocation-settings', label: 'Allocation Settings' },
    ],
  },
  {
    id: 'risk-compliance',
    label: 'Risk & Compliance',
    items: [
      { id: 'drawdown-switches', label: 'Drawdown Kill-Switches' },
      { id: 'drop-copy-rules', label: 'Drop Copy Rules' },
      { id: 'news-blackout', label: 'News Blackout Rules' },
      { id: 'limit-guards', label: 'Limit & Threshold Guards' },
    ],
  },
  {
    id: 'reconciliation',
    label: 'Reconciliation',
    items: [
      { id: 'reconciliation-hub', label: 'Reconciliation Hub' },
      { id: 'trade-healer', label: 'Trade Healer' },
      { id: 'heartbeat-monitor', label: 'Heartbeat Monitor' },
      { id: 'live-audit-tool', label: 'Live Audit Tool' },
    ],
  },
  {
    id: 'reporting-analytics',
    label: 'Reporting & Analytics',
    items: [
      { id: 'slippage-analytics', label: 'Slippage Analytics' },
      { id: 'profit-attribution', label: 'Profit/Loss Attribution' },
      { id: 'compliance-reports', label: 'Compliance Reports' },
      { id: 'heartbeat-audit-logs', label: 'Heartbeat Audit Logs' },
    ],
  },
  {
    id: 'system-settings',
    label: 'System Settings',
    items: [
      { id: 'api-fix-endpoints', label: 'API & FIX Endpoints' },
      { id: 'failover-redundancy', label: 'Failover & Redundancy' },
      { id: 'user-roles', label: 'User Roles & Permissions' },
      { id: 'global-kill-switch', label: 'Global Kill Switch' },
    ],
  },
  {
    id: 'ai-agent-platform',
    label: 'MEVO AI Platform',
    items: [
      { id: 'ai-dashboard', label: 'AI Intelligence Dashboard' },
      { id: 'ai-analysis', label: 'Multi-Agent Analysis' },
      { id: 'ai-chat', label: 'Agent Chat Workspace' },
      { id: 'ai-orchestrator', label: 'AI Orchestrator' },
      { id: 'ai-control', label: 'Agent Control Centre' },
    ],
  },
];

export interface SymbolConfig {
  start: number;
  target: number;
  step: number;
  digits: number;
  commaDecimal: boolean;
}

export const SYMBOL_CONFIGS: Record<ChartSymbol, SymbolConfig> = {
  XAUUSD: { start: 2185.0, target: 2410.0, step: 22.0, digits: 2, commaDecimal: true },
  BTCUSD: { start: 91400.0, target: 96850.0, step: 520.0, digits: 1, commaDecimal: false },
  US100: { start: 20920.0, target: 21540.0, step: 85.0, digits: 1, commaDecimal: false },
  EURUSD: { start: 1.0745, target: 1.0842, step: 0.0022, digits: 4, commaDecimal: false },
};

export function formatChartPrice(val: number, cfg: SymbolConfig): string {
  const fixed = val.toLocaleString('en-US', {
    minimumFractionDigits: cfg.digits,
    maximumFractionDigits: cfg.digits,
  });
  return cfg.commaDecimal ? fixed.replace('.', ',') : fixed;
}

export function generateCandleSeries(symbol: ChartSymbol): CandleBar[] {
  const cfg = SYMBOL_CONFIGS[symbol] || SYMBOL_CONFIGS.XAUUSD;
  const totalBars = 72;
  const timeAnchors: Record<number, string> = {
    2: '09:00',
    12: '09:00',
    22: '10:00',
    32: '11:00',
    42: '12:00',
    52: '12:00',
    62: '18:00',
  };

  let price = cfg.start;
  const bars = Array.from({ length: totalBars }, (_, i) => {
    const progress = i / (totalBars - 1);
    let waveBias = 0;
    if (progress < 0.22) waveBias = cfg.step * 0.28;
    else if (progress < 0.34) waveBias = -cfg.step * 0.32;
    else if (progress < 0.56) waveBias = cfg.step * 0.24;
    else if (progress < 0.66) waveBias = -cfg.step * 0.16;
    else waveBias = cfg.step * 0.25;

    const open = price;
    const jitter = (Math.random() - 0.48) * cfg.step * 0.95;
    let close = +(open + waveBias + jitter).toFixed(cfg.digits);
    if (i === totalBars - 1) close = cfg.target;

    const wickUp = Math.random() * cfg.step * 0.72;
    const wickDn = Math.random() * cfg.step * 0.72;
    const high = +(Math.max(open, close) + wickUp).toFixed(cfg.digits);
    const low = +(Math.min(open, close) - wickDn).toFixed(cfg.digits);

    const spike = i === 9 || i === 10 || i === 24 || i === 45 || i === 61 ? 85 : 0;
    const volume = Math.min(192, Math.floor(24 + Math.random() * 88 + spike));

    const minsTotal = 9 * 60 + i * 7.5;
    const hh = String(Math.floor(minsTotal / 60)).padStart(2, '0');
    const mm = String(Math.floor(minsTotal % 60)).padStart(2, '0');

    price = close;
    return {
      time: `${hh}:${mm}`,
      axisLabel: timeAnchors[i] || '',
      open,
      high,
      low,
      close,
      volume,
    };
  });

  const last = bars[bars.length - 1];
  last.close = cfg.target;
  last.high = Math.max(last.high, +(cfg.target + cfg.step * 0.18).toFixed(cfg.digits));
  return bars;
}

export const DEFAULT_STATE: AppState = {
  activeSection: 'dashboard',
  activeSubView: 'live-overview',
  expandedGroups: {
    dashboard: true,
    'master-accounts': false,
    'sub-accounts': false,
    'execution-engine': false,
    'allocation-engine': false,
    'risk-compliance': false,
    reconciliation: false,
    'reporting-analytics': false,
    'system-settings': false,
    'ai-agent-platform': false,
  },
  searchQuery: '',
  globalCopying: true,
  emergencyHalted: false,
  feedStreaming: true,
  latency: 0.38,
  ram: 16,
  cpu: 32,
  chartSymbol: 'XAUUSD',
  chartTimeframe: '15M',
  filters: {
    status: 'All',
    region: 'All',
    riskTier: 'All',
  },
  onboardingStep: 1,
  onboardingDraft: {
    entityName: 'Sovereign Macro Partners',
    poolName: 'Sovereign Alpha Master Pool',
    region: 'LD4',
    capitalM: 25.0,
    allocationMode: 'Proportional Equity',
    dailyDdLimit: 3.5,
  },
  masterAccounts: [
    {
      id: 'MA-77401',
      name: 'Apex Global Master Pool',
      entity: 'Apex Capital Mgmt',
      linkedSubs: 42,
      capitalNum: 28.4,
      riskLimitNum: 150,
      dailyVolNum: 21.1,
      status: 'Active',
      region: 'LD4',
      riskTier: 'Tier-1',
      fixSession: 'FIX44-LD4-APX01',
      lp: 'LMAX Prime',
      node: 'LD4-Node_01',
      netLots: 64.5,
      openPnl: 148200,
    },
    {
      id: 'MA-88219',
      name: 'Summit Alpha Fund',
      entity: 'Summit Capital LLC',
      linkedSubs: 36,
      capitalNum: 81.8,
      riskLimitNum: 100,
      dailyVolNum: 7.4,
      status: 'Active',
      region: 'NY4',
      riskTier: 'Tier-1',
      fixSession: 'FIX44-NY4-SUM02',
      lp: 'Currenex Prime',
      node: 'NVA-Node_01',
      netLots: 42.0,
      openPnl: 94150,
    },
    {
      id: 'MA-31045',
      name: 'Vanguard Institutional Prime',
      entity: 'Vanguard Int.',
      linkedSubs: 58,
      capitalNum: 11.3,
      riskLimitNum: 200,
      dailyVolNum: 9.8,
      status: 'Active',
      region: 'LD4',
      riskTier: 'Tier-1',
      fixSession: 'FIX44-LD4-VAN03',
      lp: 'EBS Institutional',
      node: 'LD4-Node_02',
      netLots: 88.0,
      openPnl: 212400,
    },
    {
      id: 'MA-45190',
      name: 'Blackwood Macro Pool',
      entity: 'Blackwood Partners',
      linkedSubs: 28,
      capitalNum: 12.5,
      riskLimitNum: 80,
      dailyVolNum: 2.2,
      status: 'Active',
      region: 'TY3',
      riskTier: 'Tier-2',
      fixSession: 'FIX44-TY3-BLK01',
      lp: '360T Prime',
      node: 'LD4-Node_03',
      netLots: 19.5,
      openPnl: 31800,
    },
    {
      id: 'MA-60211',
      name: 'Helios Tactical Fund',
      entity: 'Helios Asset Mgmt',
      linkedSubs: 19,
      capitalNum: 6.8,
      riskLimitNum: 50,
      dailyVolNum: 2.9,
      status: 'Active',
      region: 'NY4',
      riskTier: 'Tier-2',
      fixSession: 'FIX44-NY4-HEL04',
      lp: 'Cboe FX',
      node: 'NVA-Node_01',
      netLots: 14.0,
      openPnl: -8450,
    },
    {
      id: 'MA-11847',
      name: 'Criterion Multi-Strategy',
      entity: 'Criterion LLC',
      linkedSubs: 31,
      capitalNum: 3.1,
      riskLimitNum: 30,
      dailyVolNum: 1.5,
      status: 'Active',
      region: 'LD4',
      riskTier: 'Tier-2',
      fixSession: 'FIX44-LD4-CRT05',
      lp: 'LMAX Prime',
      node: 'LD4-Node_01',
      netLots: 11.2,
      openPnl: 19300,
    },
  ],
  subAccounts: [
    {
      id: 'SUB-9011',
      masterId: 'MA-77401',
      client: 'Apex Sleeve A (Zurich)',
      broker: 'IC Markets Prime',
      mode: 'Proportional Equity',
      multiplier: '1.00x',
      equity: 4250000,
      balance: 4200000,
      openLots: 12.4,
      dailyDd: 0.42,
      maxDd: 4.0,
      status: 'Active',
    },
    {
      id: 'SUB-9012',
      masterId: 'MA-77401',
      client: 'Apex Prop Desk #4',
      broker: 'Pepperstone Inst.',
      mode: 'Risk % Per Trade',
      multiplier: '0.75%',
      equity: 1850000,
      balance: 1840000,
      openLots: 5.2,
      dailyDd: 0.31,
      maxDd: 3.5,
      status: 'Active',
    },
    {
      id: 'SUB-9048',
      masterId: 'MA-88219',
      client: 'Summit Cayman Feeder',
      broker: 'LMAX Global',
      mode: 'Proportional Balance',
      multiplier: '1.25x',
      equity: 14800000,
      balance: 14650000,
      openLots: 28.0,
      dailyDd: 0.18,
      maxDd: 5.0,
      status: 'Active',
    },
    {
      id: 'SUB-9102',
      masterId: 'MA-31045',
      client: 'Vanguard EMEA Pension',
      broker: 'Saxo Prime',
      mode: 'MAM Cash Allocation',
      multiplier: '1.00x',
      equity: 6400000,
      balance: 6380000,
      openLots: 16.5,
      dailyDd: 0.25,
      maxDd: 3.0,
      status: 'Active',
    },
    {
      id: 'SUB-9139',
      masterId: 'MA-45190',
      client: 'Blackwood Asia Sleeve',
      broker: 'FP Markets Pro',
      mode: 'Fixed Lot',
      multiplier: '2.50 Lots',
      equity: 920000,
      balance: 925000,
      openLots: 2.5,
      dailyDd: 1.12,
      maxDd: 4.0,
      status: 'Paused',
    },
    {
      id: 'SUB-9184',
      masterId: 'MA-60211',
      client: 'Helios Quant Vault',
      broker: 'Interactive Brokers',
      mode: 'Proportional Equity',
      multiplier: '0.80x',
      equity: 2150000,
      balance: 2135000,
      openLots: 4.8,
      dailyDd: 0.55,
      maxDd: 4.5,
      status: 'Active',
    },
  ],
  subSettings: {
    minLotFallback: 'Round Up to Broker Min (0.01)',
    stealthSlTp: true,
    copyPendingOrders: true,
    invertSignals: false,
    maxOpenLotsPerSub: 50,
  },
  fixSessions: [
    {
      id: 'FIX-01',
      name: 'FIX44-LD4-APX01',
      senderCompId: 'MEVO_LD4_CORE',
      targetCompId: 'LMAX_PROD_LD4',
      host: '10.240.12.18:9801',
      hbSec: 30,
      latencyMs: 0.31,
      status: 'Connected',
    },
    {
      id: 'FIX-02',
      name: 'FIX44-NY4-SUM02',
      senderCompId: 'MEVO_NY4_CORE',
      targetCompId: 'CURRENEX_NY4',
      host: '10.242.88.14:9804',
      hbSec: 30,
      latencyMs: 0.41,
      status: 'Connected',
    },
    {
      id: 'FIX-03',
      name: 'FIX44-LD4-VAN03',
      senderCompId: 'MEVO_LD4_CORE',
      targetCompId: 'EBS_PRIME_LD4',
      host: '10.240.14.92:9810',
      hbSec: 15,
      latencyMs: 0.29,
      status: 'Connected',
    },
    {
      id: 'FIX-04',
      name: 'FIX44-TY3-BLK01',
      senderCompId: 'MEVO_TY3_EDGE',
      targetCompId: '360T_TY3_GW',
      host: '10.248.31.07:9802',
      hbSec: 30,
      latencyMs: 0.52,
      status: 'Connected',
    },
  ],
  signalFeeds: [
    {
      id: 'SIG-01',
      name: 'ZeroMQ Local IPC Socket',
      protocol: 'tcp://127.0.0.1:5555',
      throughput: '48,200 msg/s',
      latency: '0.04ms',
      active: true,
    },
    {
      id: 'SIG-02',
      name: 'MT5 C++ Native Memory Bridge',
      protocol: 'SharedMem::MevoV4',
      throughput: '62,000 msg/s',
      latency: '0.02ms',
      active: true,
    },
    {
      id: 'SIG-03',
      name: 'FIX 4.4 Drop-Copy Listener',
      protocol: 'TLS 1.3 / FIXT.1.1',
      throughput: '19,400 msg/s',
      latency: '0.28ms',
      active: true,
    },
    {
      id: 'SIG-04',
      name: 'Webhook JSON Ingress Gateway',
      protocol: 'HTTPS / mTLS',
      throughput: '1,850 msg/s',
      latency: '4.10ms',
      active: false,
    },
  ],
  nodes: [
    { id: 'LD4-Node_01', region: 'Equinix LD4 (London)', role: 'Primary Active', cpu: 31, ram: 18, weight: 45, status: 'Online' },
    { id: 'LD4-Node_02', region: 'Equinix LD4 (London)', role: 'Active Worker', cpu: 28, ram: 16, weight: 30, status: 'Online' },
    { id: 'LD4-Node_03', region: 'Equinix LD4 (London)', role: 'Hot Standby', cpu: 9, ram: 11, weight: 0, status: 'Hot Standby' },
    { id: 'NVA-Node_01', region: 'Equinix NY4 (Secaucus)', role: 'Active US Bridge', cpu: 34, ram: 21, weight: 25, status: 'Online' },
  ],
  routingMatrix: [
    {
      id: 'RT-01',
      masterId: 'MA-77401',
      lp: 'LMAX Prime LD4',
      protocol: 'FIX 4.4',
      partialFillMode: 'Proportional Pro-Rata',
      retryMs: 15,
      maxSlippagePips: 1.2,
    },
    {
      id: 'RT-02',
      masterId: 'MA-88219',
      lp: 'Currenex NY4',
      protocol: 'FIX 4.4',
      partialFillMode: 'Proportional Pro-Rata',
      retryMs: 20,
      maxSlippagePips: 1.5,
    },
    {
      id: 'RT-03',
      masterId: 'MA-31045',
      lp: 'EBS Institutional',
      protocol: 'FIX 5.0 SP2',
      partialFillMode: 'Fill-or-Kill Sweep',
      retryMs: 10,
      maxSlippagePips: 0.8,
    },
  ],
  deadLetterQueue: [
    {
      id: 'DLQ-8841',
      time: '14:18:09.412',
      subId: 'SUB-9139',
      symbol: 'XAUUSD',
      side: 'BUY',
      lots: '2.50',
      reason: 'Sub-Account Paused by Risk Desk',
    },
  ],
  symbolMappings: [
    { id: 1, masterSymbol: 'XAUUSD', slaveBroker: 'IC Markets Prime', slaveSymbol: 'GOLD.pro', contractMult: 1.0, lotStep: 0.01, maxSlippagePips: 1.5, active: true },
    { id: 2, masterSymbol: 'US100', slaveBroker: 'Pepperstone Inst.', slaveSymbol: 'USTEC.raw', contractMult: 1.0, lotStep: 0.01, maxSlippagePips: 2.0, active: true },
    { id: 3, masterSymbol: 'EURUSD', slaveBroker: 'LMAX Global', slaveSymbol: 'EUR/USD', contractMult: 1.0, lotStep: 0.01, maxSlippagePips: 0.5, active: true },
    { id: 4, masterSymbol: 'BTCUSD', slaveBroker: 'Saxo Prime', slaveSymbol: 'XBTUSD', contractMult: 1.0, lotStep: 0.01, maxSlippagePips: 5.0, active: true },
    { id: 5, masterSymbol: 'BOOM1000', slaveBroker: 'Deriv Prime', slaveSymbol: 'BOOM1000', contractMult: 1.0, lotStep: 0.2, maxSlippagePips: 3.0, active: true },
  ],
  slippageShorteners: {
    icebergSlicing: true,
    sliceThresholdLots: 25,
    passivePegOffsetTicks: 1,
    spreadCircuitBreakerPips: 2.8,
    antiToxicityJitterMs: 0,
  },
  riskControls: {
    dailyEquityDdCap: 3.5,
    maxTrailingDdCap: 6.0,
    autoFlattenOnBreach: true,
    propConsistencyGuard: true,
    maxSingleTradeProfitPct: 30,
    randomJitterEnabled: false,
  },
  newsBlackouts: [
    { id: 'NB-1', event: 'FOMC Federal Funds Rate & Press Conf', currency: 'USD', impact: 'High', preMin: 5, postMin: 10, action: 'Pause Entries' },
    { id: 'NB-2', event: 'US Non-Farm Payrolls (NFP)', currency: 'USD', impact: 'High', preMin: 3, postMin: 5, action: 'Flatten All' },
    { id: 'NB-3', event: 'ECB Monetary Policy Statement', currency: 'EUR', impact: 'High', preMin: 2, postMin: 5, action: 'Pause Entries' },
  ],
  orphanTrades: [
    { id: 'ORC-301', subAccount: 'SUB-9012', masterId: 'MA-77401', symbol: 'XAUUSD', side: 'BUY', lots: '0.40', deltaReason: 'Partial Fill Lag (12ms)', status: 'Desynced' },
    { id: 'ORC-302', subAccount: 'SUB-9184', masterId: 'MA-60211', symbol: 'EURUSD', side: 'SELL', lots: '1.20', deltaReason: 'Broker Requote Timeout', status: 'Desynced' },
  ],
  liveExecutions: [
    { time: '14:22:08.419', master: 'MA-77401', symbol: 'XAUUSD', side: 'BUY', masterLots: '25.00', slavesFilled: '42/42', latency: '0.36ms', slippage: '-0.11 bps' },
    { time: '14:21:54.102', master: 'MA-88219', symbol: 'EURUSD', side: 'SELL', masterLots: '40.00', slavesFilled: '36/36', latency: '0.39ms', slippage: '-0.08 bps' },
    { time: '14:21:31.884', master: 'MA-31045', symbol: 'US100', side: 'BUY', masterLots: '18.50', slavesFilled: '58/58', latency: '0.34ms', slippage: '+0.04 bps' },
    { time: '14:20:49.015', master: 'MA-45190', symbol: 'BTCUSD', side: 'BUY', masterLots: '6.00', slavesFilled: '28/28', latency: '0.42ms', slippage: '-0.14 bps' },
    { time: '14:19:12.660', master: 'MA-77401', symbol: 'XAUUSD', side: 'SELL', masterLots: '15.00', slavesFilled: '42/42', latency: '0.35ms', slippage: '-0.09 bps' },
  ],
  reports: [
    { id: 'RPT-1', name: 'EOD Profit & Loss Attribution', type: 'PnL', frequency: 'Daily', lastRun: '16:30', status: 'Completed' },
    { id: 'RPT-2', name: 'Slippage & Fill Analysis', type: 'Slippage', frequency: 'Daily', lastRun: '16:15', status: 'Completed' },
    { id: 'RPT-3', name: 'Regulatory & Compliance Audit', type: 'Compliance', frequency: 'Weekly', lastRun: '15:45', status: 'Completed' },
    { id: 'RPT-4', name: 'Execution Cost Summary', type: 'Cost', frequency: 'Weekly', lastRun: 'Dec 15', status: 'Completed' },
    { id: 'RPT-5', name: 'Historical Execution Deep Dive', type: 'Custom', frequency: 'Monthly', lastRun: 'Dec 14', status: 'Completed' },
  ],
  auditLogs: [
    {
      ts: '2026-12-16 14:22:08',
      severity: 'INFO',
      module: 'EXECUTION',
      actor: 'FIX44-LD4-APX01',
      message: 'Fan-out fill completed: BUY 25.00 XAUUSD -> 42/42 sub-accounts in 0.36ms.',
    },
    {
      ts: '2026-12-16 14:18:09',
      severity: 'WARN',
      module: 'RISK_GUARD',
      actor: 'SUB-9139',
      message: 'Order routed to DLQ-8841: Sub-Account paused by operator.',
    },
    {
      ts: '2026-12-16 13:55:00',
      severity: 'INFO',
      module: 'RECONCILE',
      actor: 'HEALER_DAEMON',
      message: 'Heartbeat parity check passed across 248 sub-accounts (0 orphan tickets).',
    },
    {
      ts: '2026-12-16 13:30:12',
      severity: 'INFO',
      module: 'SYSTEM',
      actor: 'ADMIN_DESK',
      message: 'Tier-1 Desk session authenticated via Hardware YubiKey.',
    },
  ],
  apiEndpoints: [
    {
      id: 'KEY-1',
      label: 'Primary FIX / REST Execution Key (Server-Custodied)',
      endpoint: 'wss://fix-ld4.mevotradecopier.io:9443/v4',
      key: '[SERVER_MANAGED_FIX_TOKEN_REF:LD4-EXEC-01]',
      scope: 'TRADE + ALLOCATE',
    },
    {
      id: 'KEY-2',
      label: 'Drop-Copy Telemetry Read-Only Key (Server-Custodied)',
      endpoint: 'https://api.mevotradecopier.io/v4/dropcopy',
      key: '[SERVER_MANAGED_DROPCOPY_TOKEN_REF:RO-02]',
      scope: 'READ_ONLY',
    },
  ],
  failoverConfig: {
    activePrimary: 'LD4-Node_01',
    standbyNode: 'LD4-Node_03',
    thresholdMs: 50,
    autoFailback: true,
  },
  users: [
    { id: 'USR-1', name: 'Marcus Vance', email: 'm.vance@mevotradecopier.io', role: 'Tier-1 Admin', twoFactor: 'Hardware YubiKey', lastActive: 'Online Now' },
    { id: 'USR-2', name: 'Elena Rostova', email: 'e.rostova@mevotradecopier.io', role: 'Risk Officer', twoFactor: 'Hardware YubiKey', lastActive: '4m ago' },
    { id: 'USR-3', name: 'Devon Sterling', email: 'd.sterling@mevotradecopier.io', role: 'Execution Trader', twoFactor: 'TOTP Authenticator', lastActive: '19m ago' },
    { id: 'USR-4', name: 'Claire Beaumont', email: 'c.beaumont@mevotradecopier.io', role: 'Read-Only Auditor', twoFactor: 'TOTP Authenticator', lastActive: '1h ago' },
  ],
};
