export type SectionId =
  | 'dashboard'
  | 'master-accounts'
  | 'sub-accounts'
  | 'execution-engine'
  | 'allocation-engine'
  | 'risk-compliance'
  | 'reconciliation'
  | 'reporting-analytics'
  | 'system-settings'
  | 'ai-agent-platform';

export type SubViewId =
  | 'live-overview'
  | 'performance-metrics'
  | 'live-execution-feed'
  | 'risk-analytics'
  | 'master-mass-pool'
  | 'fix-sessions'
  | 'signal-feeds'
  | 'client-onboarding'
  | 'allocation-node'
  | 'allocation-rules'
  | 'client-feeds'
  | 'sub-account-settings'
  | 'order-routing-matrix'
  | 'latency-monitor'
  | 'slippage-shorteners'
  | 'symbol-mapping'
  | 'allocation-settings'
  | 'drawdown-switches'
  | 'drop-copy-rules'
  | 'news-blackout'
  | 'limit-guards'
  | 'reconciliation-hub'
  | 'trade-healer'
  | 'heartbeat-monitor'
  | 'live-audit-tool'
  | 'slippage-analytics'
  | 'profit-attribution'
  | 'compliance-reports'
  | 'heartbeat-audit-logs'
  | 'api-fix-endpoints'
  | 'failover-redundancy'
  | 'user-roles'
  | 'global-kill-switch'
  | 'ai-dashboard'
  | 'ai-analysis'
  | 'ai-chat'
  | 'ai-orchestrator'
  | 'ai-control';

export type PoolStatus = 'Active' | 'Paused' | 'Halted';
export type ChartSymbol = 'XAUUSD' | 'BTCUSD' | 'US100' | 'EURUSD';
export type ChartTimeframe = '1M' | '5M' | '15M' | '1H' | '4H';

export interface NavItem {
  id: SubViewId;
  label: string;
}

export interface NavSection {
  id: SectionId;
  label: string;
  items: NavItem[];
}

export interface MasterRiskPolicy {
  maxDailyDdPct: number;
  maxTotalDdPct: number;
  maxOpenLots: number;
  maxExposureM: number;
  maxRiskPerTradePct: number;
  maxSubAccountRiskPct: number;
  symbolConcentrationPct: number;
  autoPauseOnBreach: boolean;
}

export interface MasterAccountConfig {
  brokerServer: string;
  fixVersion: 'FIX 4.4' | 'FIX 5.0 SP2';
  signalFeedId: string;
  defaultAllocationMode: string;
  allowSubOverrides: boolean;
  partialFillPolicy: 'Proportional Pro-Rata' | 'Fill-or-Kill Sweep' | 'Cancel Remaining';
  maxSlippagePips: number;
  copyPendingOrders: boolean;
  stealthSlTp: boolean;
  notifications: {
    email: boolean;
    platform: boolean;
    telegram: boolean;
  };
  authorizedUserIds: string[];
}

export interface MasterAccount {
  id: string;
  name: string;
  entity: string;
  linkedSubs: number;
  capitalNum: number;
  riskLimitNum: number;
  dailyVolNum: number;
  status: PoolStatus;
  region: string;
  riskTier: string;
  fixSession: string;
  lp: string;
  node: string;
  netLots: number;
  openPnl: number;
  // Expanded institutional telemetry (auto-hydrated from defaults when omitted)
  accountBalance?: number;
  accountEquity?: number;
  usedMargin?: number;
  realisedPnl?: number;
  copySuccessPct?: number;
  lastSyncTs?: string;
  connectionHealth?: 'Healthy' | 'Degraded' | 'Disconnected';
  riskPolicy?: MasterRiskPolicy;
  config?: MasterAccountConfig;
}

export interface SubAccount {
  id: string;
  masterId: string;
  client: string;
  broker: string;
  mode: string;
  multiplier: string;
  equity: number;
  balance: number;
  openLots: number;
  dailyDd: number;
  maxDd: number;
  status: PoolStatus;
  exposureLimitM?: number;
  riskLimitPct?: number;
}

export interface SubSettings {
  minLotFallback: string;
  stealthSlTp: boolean;
  copyPendingOrders: boolean;
  invertSignals: boolean;
  maxOpenLotsPerSub: number;
}

export interface FixSession {
  id: string;
  name: string;
  senderCompId: string;
  targetCompId: string;
  host: string;
  hbSec: number;
  latencyMs: number;
  status: 'Connected' | 'Disconnected';
}

export interface SignalFeed {
  id: string;
  name: string;
  protocol: string;
  throughput: string;
  latency: string;
  active: boolean;
}

export interface ComputeNode {
  id: string;
  region: string;
  role: string;
  cpu: number;
  ram: number;
  weight: number;
  status: 'Online' | 'Hot Standby';
}

export interface RoutingRule {
  id: string;
  masterId: string;
  lp: string;
  protocol: string;
  partialFillMode: string;
  retryMs: number;
  maxSlippagePips: number;
}

export interface DeadLetterOrder {
  id: string;
  time: string;
  subId: string;
  symbol: string;
  side: 'BUY' | 'SELL';
  lots: string;
  reason: string;
}

export interface SymbolMapping {
  id: number;
  masterSymbol: string;
  slaveBroker: string;
  slaveSymbol: string;
  contractMult: number;
  lotStep: number;
  maxSlippagePips: number;
  active: boolean;
}

export interface SlippageShorteners {
  icebergSlicing: boolean;
  sliceThresholdLots: number;
  passivePegOffsetTicks: number;
  spreadCircuitBreakerPips: number;
  antiToxicityJitterMs: number;
}

export interface RiskControls {
  dailyEquityDdCap: number;
  maxTrailingDdCap: number;
  autoFlattenOnBreach: boolean;
  propConsistencyGuard: boolean;
  maxSingleTradeProfitPct: number;
  randomJitterEnabled: boolean;
}

export interface NewsBlackout {
  id: string;
  event: string;
  currency: string;
  impact: 'High' | 'Medium';
  preMin: number;
  postMin: number;
  action: 'Pause Entries' | 'Flatten All';
}

export interface OrphanTrade {
  id: string;
  subAccount: string;
  masterId: string;
  symbol: string;
  side: 'BUY' | 'SELL';
  lots: string;
  deltaReason: string;
  status: 'Desynced' | 'Healed';
}

export interface LiveExecution {
  time: string;
  master: string;
  symbol: string;
  side: 'BUY' | 'SELL';
  masterLots: string;
  slavesFilled: string;
  latency: string;
  slippage: string;
}

export interface ReportItem {
  id: string;
  name: string;
  type: string;
  frequency: string;
  lastRun: string;
  status: string;
}

export interface AuditLog {
  ts: string;
  severity: 'INFO' | 'WARN' | 'ERROR';
  module: string;
  actor: string;
  message: string;
}

export interface ApiEndpoint {
  id: string;
  label: string;
  endpoint: string;
  key: string;
  scope: string;
}

export interface FailoverConfig {
  activePrimary: string;
  standbyNode: string;
  thresholdMs: number;
  autoFailback: boolean;
}

export interface DeskUser {
  id: string;
  name: string;
  email: string;
  role: string;
  twoFactor: string;
  lastActive: string;
}

export interface OnboardingDraft {
  entityName: string;
  poolName: string;
  region: string;
  capitalM: number;
  allocationMode: string;
  dailyDdLimit: number;
}

export interface CandleBar {
  time: string;
  axisLabel: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface ToastMessage {
  id: string;
  message: string;
  type: 'success' | 'error' | 'warning' | 'info';
}

export interface AppState {
  activeSection: SectionId;
  activeSubView: SubViewId;
  expandedGroups: Record<SectionId, boolean>;
  searchQuery: string;
  globalCopying: boolean;
  emergencyHalted: boolean;
  feedStreaming: boolean;
  latency: number;
  ram: number;
  cpu: number;
  chartSymbol: ChartSymbol;
  chartTimeframe: ChartTimeframe;
  filters: {
    status: string;
    region: string;
    riskTier: string;
  };
  onboardingStep: number;
  onboardingDraft: OnboardingDraft;
  masterAccounts: MasterAccount[];
  subAccounts: SubAccount[];
  subSettings: SubSettings;
  fixSessions: FixSession[];
  signalFeeds: SignalFeed[];
  nodes: ComputeNode[];
  routingMatrix: RoutingRule[];
  deadLetterQueue: DeadLetterOrder[];
  symbolMappings: SymbolMapping[];
  slippageShorteners: SlippageShorteners;
  riskControls: RiskControls;
  newsBlackouts: NewsBlackout[];
  orphanTrades: OrphanTrade[];
  liveExecutions: LiveExecution[];
  reports: ReportItem[];
  auditLogs: AuditLog[];
  apiEndpoints: ApiEndpoint[];
  failoverConfig: FailoverConfig;
  users: DeskUser[];
}
