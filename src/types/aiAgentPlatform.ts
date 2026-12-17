export type AgentId =
  | 'fundamental'
  | 'sentiment'
  | 'technical'
  | 'risk-manager'
  | 'execution';

export type AgentStatus = 'active' | 'idle' | 'analyzing' | 'paused';

export type AutonomyLevel = 1 | 2 | 3 | 4;

export type RecommendationSeverity = 'SEV-0' | 'SEV-1' | 'SEV-2' | 'SEV-3' | 'INFO';

export type ConsensusClassification =
  | 'Strong Corroboration'
  | 'Corroborated'
  | 'Specialist Finding'
  | 'Contested'
  | 'Insufficient Evidence'
  | 'No Corroboration';

export type AgentVerdict =
  | 'Supports'
  | 'Partially supports'
  | 'Contradicts'
  | 'Inconclusive'
  | 'No finding'
  | 'Not applicable';

export type EvidenceCoverageRating = 'High' | 'Good' | 'Limited' | 'Insufficient';

export type WorkflowState =
  | 'New'
  | 'Under Investigation'
  | 'Consensus Reached'
  | 'Awaiting Approval'
  | 'Approved'
  | 'Executed'
  | 'Dismissed';

export interface AgentConfig {
  id: AgentId;
  name: string;
  role: string;
  icon: string;
  avatarBg: string;
  borderColor: string;
  textColor: string;
  enabled: boolean;
  status: AgentStatus;
  model: 'gemini-flash-lite-latest' | 'gemini-3.5-flash-lite' | 'gemini-3.5-pro';
  autonomyLevel: AutonomyLevel;
  instructions: string;
  permittedTools: string[];
  monitoringScope: string;
  analysisFrequency: string;
  alertThreshold: string;
  budgetUsedUsd: number;
  budgetCapUsd: number;
  tokenUsage: number;
  completedAnalyses: number;
  failedAnalyses: number;
  avgResponseTimeMs: number;
  verifiedAccuracyPct: number;
  lastAnalysisTimestamp: string;
  capabilities: string[];
  version: string;
  falsePositiveRatePct: number;
  acceptanceRatePct: number;
}

export interface EvidenceItem {
  sourceId: string;
  sourceType:
    | 'Account Data'
    | 'Financial Data'
    | 'Execution Records'
    | 'Allocation Matrix'
    | 'Risk Guard'
    | 'FIX Telemetry'
    | 'Economic Calendar'
    | 'News Sentiment'
    | 'Price Stream';
  ref: string;
  timestamp: string;
  status: 'Verified' | 'Stale' | 'Incomplete' | 'Unavailable' | 'Conflicting';
  freshness: string;
  findingRef: string;
}

export interface Recommendation {
  id: string; // e.g. REC-8492
  title: string;
  category:
    | 'Account Health'
    | 'Allocation'
    | 'Execution Quality'
    | 'Copying Integrity'
    | 'Risk and Compliance'
    | 'Broker Connectivity'
    | 'Reconciliation'
    | 'Infrastructure'
    | 'Performance'
    | 'Market Intelligence'
    | 'Operational Optimisation';
  severity: RecommendationSeverity;
  urgency: 'Immediate' | 'High' | 'Medium' | 'Low';
  consensus: ConsensusClassification;
  consensusBreakdown: Record<AgentId, AgentVerdict>;
  evidenceCoveragePct: number;
  evidenceCoverageRating: EvidenceCoverageRating;
  evidenceLedger: EvidenceItem[];
  calibratedConfidence: number; // 0-100% empirical calibration
  affectedMasterId?: string;
  affectedSubIds: string[];
  affectedBroker?: string;
  affectedInstrument?: string;
  problemDescription: string;
  agentFindings: Array<{
    agentId: AgentId;
    agentName: string;
    verdict: AgentVerdict;
    summary: string;
    keyMetrics?: Record<string, string | number>;
  }>;
  contradictions: string[];
  rootCauseHypotheses: string[];
  recommendedNextStep: string;
  proposedActionParams?: {
    actionType: string;
    targetId: string;
    description: string;
    impact: string;
    riskLevel: 'Low' | 'Medium' | 'High';
  };
  workflowState: WorkflowState;
  assignedReviewer: string;
  createdAt: string;
  updatedAt: string;
}

export interface AnalysisRun {
  id: string;
  area:
    | 'Market Analysis'
    | 'Master Account Analysis'
    | 'Sub-Account Analysis'
    | 'Allocation Analysis'
    | 'Risk Analysis'
    | 'Execution Analysis'
    | 'Broker Analysis'
    | 'Reconciliation Analysis'
    | 'Performance Analysis'
    | 'Comprehensive Multi-Agent Analysis';
  scope: string;
  depth: 'Quick Assessment' | 'Standard Investigation' | 'Deep Investigation';
  participatingAgents: AgentId[];
  timestamp: string;
  executiveSummary: string;
  consensus: ConsensusClassification;
  severity: RecommendationSeverity;
  findings: Array<{
    agentId: AgentId;
    agentName: string;
    verdict: AgentVerdict;
    summary: string;
    evidence: string[];
  }>;
  evidenceLimitations: string[];
  contradictions: string[];
  rootCauses: string[];
  recommendations: string[];
  followUpActions: string[];
}

export interface OrchestratorPipeline {
  id: string;
  name: string;
  description: string;
  trigger: string;
  frequency: string;
  status: 'Idle' | 'Running' | 'Completed' | 'Alert';
  lastRun: string;
  runCount: number;
  steps: Array<{
    agentId: AgentId;
    role: string;
    status: 'Completed' | 'Running' | 'Pending' | 'Skipped';
    outputSummary?: string;
  }>;
}

export interface CopierRealtimeMetrics {
  // Trading P&L
  realisedPnlUsd: number;
  floatingPnlUsd: number;
  dailyPnlUsd: number;
  masterVsSlaveParityPct: number;
  totalCopiedVolumeLots: number;
  closedTradesCount: number;
  winRatePct: number;

  // Copier Operational Quality
  copySuccessRatePct: number;
  totalOrdersReceived: number;
  successfulDistributions: number;
  rejectedOrders: number;
  partialFills: number;
  averageLatencyMs: number;
  slippageBps: number;
  reconciliationAccuracyPct: number;
}
