import React, { useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  BarChart3,
  Bot,
  CheckCircle2,
  ChevronRight,
  Clock,
  Cpu,
  Database,
  ExternalLink,
  Layers,
  Radio,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  TrendingUp,
  Users,
  Zap,
} from 'lucide-react';
import type {
  AgentConfig,
  AgentId,
  CopierRealtimeMetrics,
  Recommendation,
} from '../../types/aiAgentPlatform';
import type { AppState, SectionId, SubViewId } from '../../types/copier';
import { RecommendationEvidenceModal } from './RecommendationEvidenceModal';

interface AiDashboardViewProps {
  state: AppState;
  agents: AgentConfig[];
  recommendations: Recommendation[];
  metrics: CopierRealtimeMetrics;
  onSelectSubView: (s: SectionId, v: SubViewId) => void;
  onSelectAgent: (agentId: AgentId) => void;
  onApproveRecommendation: (rec: Recommendation) => void;
  onOpenGlobalAiChat: () => void;
}

type PerformanceTab = 'accuracy' | 'comparison' | 'capabilities' | 'rankings';

export const AiDashboardView: React.FC<AiDashboardViewProps> = ({
  state,
  agents,
  recommendations,
  metrics,
  onSelectSubView,
  onSelectAgent,
  onApproveRecommendation,
  onOpenGlobalAiChat,
}) => {
  const [perfTab, setPerfTab] = useState<PerformanceTab>('accuracy');
  const [inspectingRec, setInspectingRec] = useState<Recommendation | null>(null);

  const topRec = recommendations[0] || null;

  const totalTokens = agents.reduce((acc, a) => acc + a.tokenUsage, 0);
  const totalCost = agents.reduce((acc, a) => acc + a.budgetUsedUsd, 0);
  const totalBudgetCap = agents.reduce((acc, a) => acc + a.budgetCapUsd, 0);

  const AGENT_ICON_MAP: Record<AgentId, React.ReactNode> = {
    fundamental: <TrendingUp className="w-4 h-4 text-blue-400" />,
    sentiment: <Radio className="w-4 h-4 text-purple-400" />,
    technical: <Activity className="w-4 h-4 text-cyan-400" />,
    'risk-manager': <ShieldAlert className="w-4 h-4 text-rose-400" />,
    execution: <Zap className="w-4 h-4 text-emerald-400" />,
  };

  return (
    <div className="space-y-5">
      {/* Global AI Status Ribbon */}
      <div className="glass-card rounded-xl p-4 bg-[#0a101d] border border-[#1e293b] flex flex-wrap items-center justify-between gap-4 text-xs">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
            <span className="font-bold text-white tracking-wide">
              MEVO AI PLATFORM ONLINE
            </span>
          </div>
          <span className="text-slate-400">·</span>
          <span className="text-slate-300 font-mono-num">
            Provider: <strong className="text-cyan-300">Google Gemini (Multi-Agent Swarm)</strong>
          </span>
          <span className="text-slate-400">·</span>
          <span className="text-slate-300 font-mono-num">
            Active Agents:{' '}
            <strong className="text-emerald-400">
              {agents.filter((a) => a.enabled).length}/{agents.length} Online
            </strong>
          </span>
          <span className="text-slate-400">·</span>
          <span className="text-slate-300 font-mono-num">
            Monitored: <strong className="text-white">{state.masterAccounts.length} Masters</strong>{' '}
            / <strong className="text-white">{state.subAccounts.length} Sub-Accounts</strong>
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-3 font-mono-num text-[11px]">
          <span className="bg-[#111827] px-2.5 py-1 rounded-md border border-[#1e293b] text-slate-300">
            Tokens: <strong className="text-white">{totalTokens.toLocaleString()}</strong>
          </span>
          <span className="bg-[#111827] px-2.5 py-1 rounded-md border border-[#1e293b] text-slate-300">
            Cost:{' '}
            <strong className="text-emerald-400">
              ${totalCost.toFixed(2)} / ${totalBudgetCap.toFixed(2)}
            </strong>
          </span>
          <button
            type="button"
            onClick={onOpenGlobalAiChat}
            className="px-3 py-1 rounded-md bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-300 font-semibold cursor-pointer transition-colors flex items-center gap-1.5"
          >
            <Sparkles className="w-3.5 h-3.5" />
            Open Side Chat
          </button>
        </div>
      </div>

      {/* 5 Specialised Agent Status Cards Grid */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs font-bold text-slate-300 px-1">
          <span className="flex items-center gap-2">
            <Bot className="w-4 h-4 text-cyan-400" />
            Five Specialised AI Agents
          </span>
          <span className="text-[11px] font-mono-num text-slate-400 font-normal">
            Click any agent to configure rules or inspect analysis
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {agents.map((agent) => (
            <button
              key={agent.id}
              type="button"
              onClick={() => {
                onSelectAgent(agent.id);
                onSelectSubView('ai-agent-platform', 'ai-control');
              }}
              className="glass-card hover:border-cyan-500/50 rounded-xl p-3.5 text-left space-y-2 transition-all cursor-pointer group bg-[#090e1a]"
            >
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-2">
                  <div
                    className={`w-7 h-7 rounded-lg ${agent.avatarBg} border ${agent.borderColor} flex items-center justify-center shrink-0`}
                  >
                    {AGENT_ICON_MAP[agent.id]}
                  </div>
                  <div>
                    <div className="text-xs font-bold text-white leading-tight group-hover:text-cyan-300 transition-colors">
                      {agent.name}
                    </div>
                    <div className="text-[10px] text-slate-400 truncate max-w-[130px]">
                      {agent.role}
                    </div>
                  </div>
                </div>
                <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0" />
              </div>

              <div className="space-y-1 pt-1 font-mono-num text-[11px] text-slate-400 border-t border-[#1e293b]/60">
                <div className="flex justify-between">
                  <span>Accuracy:</span>
                  <span className="text-emerald-400 font-bold">
                    {agent.verifiedAccuracyPct}%
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Latency:</span>
                  <span className="text-slate-200">{agent.avgResponseTimeMs}ms</span>
                </div>
                <div className="flex justify-between">
                  <span>Usage:</span>
                  <span className="text-slate-300">
                    ${agent.budgetUsedUsd.toFixed(2)} / ${agent.budgetCapUsd.toFixed(0)}
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-between pt-1 text-[10px] text-slate-500 font-mono-num">
                <span>{agent.lastAnalysisTimestamp}</span>
                <span className="text-cyan-400 group-hover:underline flex items-center gap-0.5">
                  Configure <ChevronRight className="w-3 h-3" />
                </span>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Priority AI Recommendation Panel */}
      {topRec && (
        <div className="glass-card rounded-xl p-5 border border-amber-500/30 bg-gradient-to-r from-[#0d1424] via-[#0b101c] to-[#070b14] space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400 shrink-0">
                <ShieldAlert className="w-4 h-4" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-amber-300 uppercase tracking-wider font-mono-num">
                    Priority AI Recommendation ({topRec.id})
                  </span>
                  <span className="px-1.5 py-0.2 rounded bg-rose-500/20 border border-rose-500/40 text-[10px] font-mono-num font-bold text-rose-300">
                    {topRec.severity}
                  </span>
                  <span className="px-1.5 py-0.2 rounded bg-cyan-500/15 border border-cyan-500/30 text-[10px] font-mono-num text-cyan-300">
                    {topRec.category}
                  </span>
                </div>
                <h3 className="text-sm font-bold text-white mt-0.5">{topRec.title}</h3>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setInspectingRec(topRec)}
                className="px-3 py-1.5 rounded-lg bg-[#141d31] hover:bg-[#1a2640] border border-cyan-500/30 text-cyan-300 text-xs font-semibold cursor-pointer transition-colors flex items-center gap-1.5"
              >
                <Database className="w-3.5 h-3.5" />
                Inspect Evidence Ledger
              </button>
              {topRec.workflowState !== 'Executed' && (
                <button
                  type="button"
                  onClick={() => onApproveRecommendation(topRec)}
                  className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer transition-colors shadow-md shadow-emerald-950/50"
                >
                  Approve Proposed Action
                </button>
              )}
            </div>
          </div>

          <p className="text-xs text-slate-300 leading-relaxed max-w-4xl">
            {topRec.problemDescription}
          </p>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#1e293b] text-xs font-mono-num">
            <div className="flex flex-wrap items-center gap-3 text-slate-400">
              <span>
                Consensus: <strong className="text-emerald-400">{topRec.consensus}</strong>
              </span>
              <span>•</span>
              <span>
                Evidence Coverage:{' '}
                <strong className="text-cyan-300">
                  {topRec.evidenceCoveragePct}% ({topRec.evidenceCoverageRating})
                </strong>
              </span>
              <span>•</span>
              <span>
                Calibrated Confidence:{' '}
                <strong className="text-emerald-400">{topRec.calibratedConfidence}%</strong>
              </span>
            </div>

            <div className="text-amber-300 text-[11px] font-sans font-medium">
              Next Step: {topRec.recommendedNextStep}
            </div>
          </div>
        </div>
      )}

      {/* Dual Real-Time Performance Section (Trading P&L vs Copier Operational Quality) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Group A: Trading Performance */}
        <div className="glass-card rounded-xl p-5 space-y-4 bg-[#090e1a]">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-cyan-400" />
              <span className="text-xs font-bold text-white">
                Master &amp; Sleeve Trading P&amp;L Performance
              </span>
            </div>
            <span className="text-[11px] font-mono-num text-emerald-400 font-bold">
              Parity: {metrics.masterVsSlaveParityPct}%
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 font-mono-num">
            <div className="bg-[#0c1220] p-3 rounded-lg border border-[#1e293b]">
              <div className="text-[10.5px] font-sans text-slate-400">Realised P&amp;L</div>
              <div className="text-base font-bold text-emerald-400 mt-1">
                +${metrics.realisedPnlUsd.toLocaleString()}
              </div>
            </div>
            <div className="bg-[#0c1220] p-3 rounded-lg border border-[#1e293b]">
              <div className="text-[10.5px] font-sans text-slate-400">Floating P&amp;L</div>
              <div className="text-base font-bold text-cyan-400 mt-1">
                +${metrics.floatingPnlUsd.toLocaleString()}
              </div>
            </div>
            <div className="bg-[#0c1220] p-3 rounded-lg border border-[#1e293b]">
              <div className="text-[10.5px] font-sans text-slate-400">Daily P&amp;L</div>
              <div className="text-base font-bold text-emerald-400 mt-1">
                +${metrics.dailyPnlUsd.toLocaleString()}
              </div>
            </div>
            <div className="bg-[#0c1220] p-3 rounded-lg border border-[#1e293b]">
              <div className="text-[10.5px] font-sans text-slate-400">Copied Volume</div>
              <div className="text-base font-bold text-white mt-1">
                {metrics.totalCopiedVolumeLots} Lots
              </div>
            </div>
            <div className="bg-[#0c1220] p-3 rounded-lg border border-[#1e293b]">
              <div className="text-[10.5px] font-sans text-slate-400">Closed Trades</div>
              <div className="text-base font-bold text-white mt-1">
                {metrics.closedTradesCount}
              </div>
            </div>
            <div className="bg-[#0c1220] p-3 rounded-lg border border-[#1e293b]">
              <div className="text-[10.5px] font-sans text-slate-400">Win Rate</div>
              <div className="text-base font-bold text-emerald-400 mt-1">
                {metrics.winRatePct}%
              </div>
            </div>
          </div>
        </div>

        {/* Group B: Copier Operational Quality */}
        <div className="glass-card rounded-xl p-5 space-y-4 bg-[#090e1a]">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Zap className="w-4 h-4 text-emerald-400" />
              <span className="text-xs font-bold text-white">
                Copier Execution &amp; Distribution Quality
              </span>
            </div>
            <span className="text-[11px] font-mono-num text-cyan-400 font-bold">
              Success: {metrics.copySuccessRatePct}%
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 font-mono-num">
            <div className="bg-[#0c1220] p-3 rounded-lg border border-[#1e293b]">
              <div className="text-[10.5px] font-sans text-slate-400">Orders Received</div>
              <div className="text-base font-bold text-white mt-1">
                {metrics.totalOrdersReceived}
              </div>
            </div>
            <div className="bg-[#0c1220] p-3 rounded-lg border border-[#1e293b]">
              <div className="text-[10.5px] font-sans text-slate-400">Distributed Fills</div>
              <div className="text-base font-bold text-emerald-400 mt-1">
                {metrics.successfulDistributions}
              </div>
            </div>
            <div className="bg-[#0c1220] p-3 rounded-lg border border-[#1e293b]">
              <div className="text-[10.5px] font-sans text-slate-400">Rejected Tickets</div>
              <div
                className={`text-base font-bold mt-1 ${
                  metrics.rejectedOrders > 0 ? 'text-amber-400' : 'text-slate-400'
                }`}
              >
                {metrics.rejectedOrders}
              </div>
            </div>
            <div className="bg-[#0c1220] p-3 rounded-lg border border-[#1e293b]">
              <div className="text-[10.5px] font-sans text-slate-400">Average Latency</div>
              <div className="text-base font-bold text-cyan-300 mt-1">
                {metrics.averageLatencyMs}ms
              </div>
            </div>
            <div className="bg-[#0c1220] p-3 rounded-lg border border-[#1e293b]">
              <div className="text-[10.5px] font-sans text-slate-400">TCA Slippage</div>
              <div className="text-base font-bold text-emerald-400 mt-1">
                {metrics.slippageBps} bps
              </div>
            </div>
            <div className="bg-[#0c1220] p-3 rounded-lg border border-[#1e293b]">
              <div className="text-[10.5px] font-sans text-slate-400">Recon Accuracy</div>
              <div className="text-base font-bold text-emerald-400 mt-1">
                {metrics.reconciliationAccuracyPct}%
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Agent Performance Panel (4 Tabs: Accuracy, Comparison, Capabilities, Rankings) */}
      <div className="glass-card rounded-xl p-5 space-y-4 bg-[#090e1a]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1e293b] pb-3">
          <div className="text-xs font-bold text-white flex items-center gap-2">
            <Activity className="w-4 h-4 text-cyan-400" />
            Agent Performance &amp; Evaluation Centre
          </div>

          <div className="flex items-center gap-1 bg-[#0c1322] p-1 rounded-lg border border-[#1e293b] text-xs">
            <button
              type="button"
              onClick={() => setPerfTab('accuracy')}
              className={`px-3 py-1 rounded-md font-semibold transition-colors cursor-pointer ${
                perfTab === 'accuracy'
                  ? 'bg-cyan-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Accuracy Trends
            </button>
            <button
              type="button"
              onClick={() => setPerfTab('comparison')}
              className={`px-3 py-1 rounded-md font-semibold transition-colors cursor-pointer ${
                perfTab === 'comparison'
                  ? 'bg-cyan-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Agent Comparison
            </button>
            <button
              type="button"
              onClick={() => setPerfTab('capabilities')}
              className={`px-3 py-1 rounded-md font-semibold transition-colors cursor-pointer ${
                perfTab === 'capabilities'
                  ? 'bg-cyan-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Capabilities
            </button>
            <button
              type="button"
              onClick={() => setPerfTab('rankings')}
              className={`px-3 py-1 rounded-md font-semibold transition-colors cursor-pointer ${
                perfTab === 'rankings'
                  ? 'bg-cyan-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Rankings
            </button>
          </div>
        </div>

        {/* Tab 1: Accuracy Trends */}
        {perfTab === 'accuracy' && (
          <div className="space-y-3">
            <p className="text-xs text-slate-400">
              Verified finding accuracy, false-positive rate, and empirical recommendation acceptance across live market events.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
              {agents.map((ag) => (
                <div
                  key={ag.id}
                  className="p-3 rounded-lg bg-[#070b14] border border-[#1e293b] space-y-2 text-xs"
                >
                  <div className="font-bold text-white flex items-center justify-between">
                    <span>{ag.name}</span>
                    <span className="text-[10px] text-emerald-400 font-mono-num">
                      {ag.verifiedAccuracyPct}%
                    </span>
                  </div>
                  <div className="w-full bg-slate-800 rounded-full h-1.5 overflow-hidden">
                    <div
                      className="bg-emerald-400 h-full rounded-full"
                      style={{ width: `${ag.verifiedAccuracyPct}%` }}
                    />
                  </div>
                  <div className="text-[10.5px] text-slate-400 font-mono-num space-y-0.5 pt-1">
                    <div className="flex justify-between">
                      <span>False Positive:</span>
                      <span className="text-slate-300">{ag.falsePositiveRatePct}%</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Acceptance:</span>
                      <span className="text-emerald-400">{ag.acceptanceRatePct}%</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Analyses:</span>
                      <span className="text-white">{ag.completedAnalyses}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Tab 2: Agent Comparison */}
        {perfTab === 'comparison' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs font-mono-num">
              <thead>
                <tr className="border-b border-[#1e293b] text-slate-400 text-[11px] font-sans">
                  <th className="py-2.5 px-3">Agent</th>
                  <th className="py-2.5 px-3">Gemini Model</th>
                  <th className="py-2.5 px-3">Autonomy</th>
                  <th className="py-2.5 px-3">Verified Accuracy</th>
                  <th className="py-2.5 px-3">Avg Latency</th>
                  <th className="py-2.5 px-3">Completed Runs</th>
                  <th className="py-2.5 px-3">Budget Used</th>
                  <th className="py-2.5 px-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1e293b]">
                {agents.map((ag) => (
                  <tr key={ag.id} className="hover:bg-[#0c1322]">
                    <td className="py-2.5 px-3 font-bold font-sans text-white">
                      {ag.name}
                    </td>
                    <td className="py-2.5 px-3 text-cyan-300">{ag.model}</td>
                    <td className="py-2.5 px-3 text-slate-300 font-sans">
                      Level {ag.autonomyLevel}
                    </td>
                    <td className="py-2.5 px-3 text-emerald-400 font-bold">
                      {ag.verifiedAccuracyPct}%
                    </td>
                    <td className="py-2.5 px-3 text-slate-300">{ag.avgResponseTimeMs}ms</td>
                    <td className="py-2.5 px-3 text-white">{ag.completedAnalyses}</td>
                    <td className="py-2.5 px-3 text-slate-300">
                      ${ag.budgetUsedUsd.toFixed(2)} / ${ag.budgetCapUsd}
                    </td>
                    <td className="py-2.5 px-3">
                      <span className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 font-semibold text-[10px]">
                        Active
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Tab 3: Capabilities */}
        {perfTab === 'capabilities' && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
            {agents.map((ag) => (
              <div
                key={ag.id}
                className="p-3.5 rounded-lg bg-[#070b14] border border-[#1e293b] space-y-2"
              >
                <div className="font-bold text-white flex items-center justify-between">
                  <span>{ag.name}</span>
                  <span className="text-[10px] text-cyan-400 font-mono-num">{ag.version}</span>
                </div>
                <div className="text-[11px] text-slate-400 font-sans">
                  Scope: {ag.monitoringScope}
                </div>
                <ul className="space-y-1 text-slate-300 list-disc list-inside text-[11px]">
                  {ag.capabilities.map((cap, i) => (
                    <li key={i}>{cap}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}

        {/* Tab 4: Rankings */}
        {perfTab === 'rankings' && (
          <div className="space-y-2 text-xs">
            <p className="text-slate-400">
              Calibrated empirical ranking based on verified accuracy, lowest false-positive rate, and operator approval rate.
            </p>
            <div className="space-y-2">
              {[...agents]
                .sort((a, b) => b.verifiedAccuracyPct - a.verifiedAccuracyPct)
                .map((ag, rank) => (
                  <div
                    key={ag.id}
                    className="p-3 rounded-lg bg-[#070b14] border border-[#1e293b] flex items-center justify-between gap-3 font-mono-num"
                  >
                    <div className="flex items-center gap-3">
                      <span className="w-6 h-6 rounded-full bg-cyan-500/20 text-cyan-300 font-bold flex items-center justify-center text-xs">
                        #{rank + 1}
                      </span>
                      <span className="font-bold font-sans text-white">{ag.name}</span>
                      <span className="text-slate-500 font-sans">({ag.role})</span>
                    </div>
                    <div className="flex items-center gap-4 text-[11px]">
                      <span>
                        Verified Accuracy:{' '}
                        <strong className="text-emerald-400">{ag.verifiedAccuracyPct}%</strong>
                      </span>
                      <span>
                        Approval Rate:{' '}
                        <strong className="text-cyan-300">{ag.acceptanceRatePct}%</strong>
                      </span>
                      <span className="text-slate-400">{ag.avgResponseTimeMs}ms RTT</span>
                    </div>
                  </div>
                ))}
            </div>
          </div>
        )}
      </div>

      {/* Inspect Evidence Modal */}
      {inspectingRec && (
        <RecommendationEvidenceModal
          recommendation={inspectingRec}
          onClose={() => setInspectingRec(null)}
          onApproveAction={onApproveRecommendation}
        />
      )}
    </div>
  );
};
