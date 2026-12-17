import type {
  AgentConfig,
  AnalysisRun,
  CopierRealtimeMetrics,
  OrchestratorPipeline,
  Recommendation,
} from '../types/aiAgentPlatform';
import type { AppState, SectionId, SubViewId } from '../types/copier';

export interface LiveChatContext {
  key: string;
  moduleId: SectionId;
  moduleLabel: string;
  subViewId: SubViewId;
  subViewLabel: string;
  focusType: 'module' | 'ai-tab' | 'agent' | 'recommendation' | 'master' | 'inspect';
  focusId?: string;
  focusTitle?: string;
}

export interface AiPlatformExtras {
  agents?: AgentConfig[];
  recommendations?: Recommendation[];
  analysisRuns?: AnalysisRun[];
  pipelines?: OrchestratorPipeline[];
  metrics?: CopierRealtimeMetrics;
}

export interface DynamicQuickChip {
  label: string;
  badge?: string;
  badgeColor?: string;
  prompt: string;
}

export interface ContextualBriefingResult {
  summaryText: string;
  fullText: string;
  quickPrompts: DynamicQuickChip[];
}

export function generateContextualBriefing(
  ctx: LiveChatContext,
  state: AppState,
  extras: AiPlatformExtras
): ContextualBriefingResult {
  const agents = extras.agents ?? [];
  const recs = extras.recommendations ?? [];
  const runs = extras.analysisRuns ?? [];
  const pipelines = extras.pipelines ?? [];
  const metrics = extras.metrics;

  const activeMasters = state.masterAccounts.filter((m) => m.status === 'Active');
  const totalMasterCapitalM = state.masterAccounts.reduce((acc, m) => acc + m.capitalNum, 0);
  const activeSubs = state.subAccounts.filter((s) => s.status === 'Active');
  const pausedSubs = state.subAccounts.filter((s) => s.status !== 'Active');
  const openOrphans = state.orphanTrades.filter((o) => o.status !== 'Healed');
  const dlqCount = state.deadLetterQueue.length;
  const connectedFix = state.fixSessions.filter((f) => f.status === 'Connected');
  const disconnectedFix = state.fixSessions.filter((f) => f.status !== 'Connected');
  const activeFeeds = state.signalFeeds.filter((f) => f.active);
  const topRec = recs.find((r) => r.id === ctx.focusId) || recs[0];

  // 1. Recommendation Detail Workspace (e.g., REC-2026-00142)
  if (ctx.focusType === 'recommendation' && topRec) {
    const affectedMaster = topRec.affectedMasterId || 'MA-77401';
    const summaryText = [
      `**${topRec.id} — ${topRec.title}** (${topRec.severity} | ${topRec.workflowState})`,
      `${topRec.problemDescription} Affected: ${affectedMaster} and ${topRec.affectedSubIds.join(', ')}. Confidence: ${topRec.calibratedConfidence}% (${topRec.evidenceCoveragePct}% evidence coverage).`,
    ].join('\n');

    const fullText = [
      `### Recommendation Deep Dive: ${topRec.id}`,
      `- **Title & Severity:** ${topRec.title} — **${topRec.severity}** (${topRec.urgency})`,
      `- **Affected Entities:** Master Pool ${affectedMaster} | Sub-Accounts: ${topRec.affectedSubIds.join(', ')}`,
      `- **Root-Cause Analysis:** ${topRec.problemDescription} Consensus: ${topRec.consensus} across ${topRec.agentFindings.map((f) => f.agentName).join(', ')}.`,
      `- **Confidence & Evidence:** ${topRec.calibratedConfidence}% calibrated confidence with ${topRec.evidenceCoveragePct}% evidence coverage (${topRec.evidenceLedger.length} verified records).`,
      `- **Recommended Next Step:** ${topRec.recommendedNextStep}`,
    ].join('\n');

    return {
      summaryText,
      fullText,
      quickPrompts: [
        {
          label: `Explain ${topRec.id}`,
          badge: topRec.severity,
          badgeColor: 'bg-rose-500 text-white font-bold',
          prompt: `Explain the full root cause and fill discrepancy evidence behind ${topRec.id}.`,
        },
        {
          label: 'Check affected fills',
          prompt: `Check fill parity across ${affectedMaster} and ${topRec.affectedSubIds.join(', ')}.`,
        },
        {
          label: 'Propose remediation',
          prompt: `Propose an approval-gated remediation action for ${topRec.id}.`,
        },
      ],
    };
  }

  // 2. Individual AI Agent Focus (Dashboard card click or Agent Control selection)
  if (ctx.focusType === 'agent' && ctx.focusId) {
    const agent = agents.find((a) => a.id === ctx.focusId) || agents[0];
    if (agent) {
      const summaryText = [
        `**${agent.name}** — ${agent.status.toUpperCase()} | Accuracy ${agent.verifiedAccuracyPct}% | Autonomy L${agent.autonomyLevel}`,
        `Role: ${agent.role}. Avg Latency: ${agent.avgResponseTimeMs}ms across ${agent.monitoringScope}. Completed analyses: ${agent.completedAnalyses}.`,
      ].join('\n');

      const fullText = [
        `### Agent Intelligence Profile: ${agent.name}`,
        `- **Operational Status:** ${agent.status} (${agent.enabled ? 'Enabled' : 'Disabled'}) • Model: ${agent.model}`,
        `- **Performance Metrics:** Verified Accuracy **${agent.verifiedAccuracyPct}%** • Avg Response **${agent.avgResponseTimeMs}ms** • Acceptance Rate: ${agent.acceptanceRatePct}%`,
        `- **Governance & Guardrails:** Autonomy Level **${agent.autonomyLevel}** • Alert Threshold: ${agent.alertThreshold} • Budget Cap: $${agent.budgetCapUsd}/mo`,
        `- **Monitoring Scope:** ${agent.monitoringScope}`,
        `- **Active Instructions:** ${agent.instructions}`,
      ].join('\n');

      return {
        summaryText,
        fullText,
        quickPrompts: [
          {
            label: `Audit ${agent.name.split(' ')[0]}`,
            badge: `${agent.verifiedAccuracyPct}%`,
            badgeColor: 'bg-cyan-500 text-slate-950 font-bold',
            prompt: `Summarize recent signals, accuracy trends, and active alerts from ${agent.name}.`,
          },
          {
            label: 'Check threshold',
            prompt: `Evaluate whether ${agent.name}'s alert threshold (${agent.alertThreshold}) fits current copier volatility.`,
          },
          {
            label: 'Cross-agent consensus',
            prompt: `How do ${agent.name}'s findings align with Risk Manager and Execution Agent right now?`,
          },
        ],
      };
    }
  }

  // 3. Master Account Workspace Focus (e.g., MA-77401)
  if (ctx.focusType === 'master' && ctx.focusId) {
    const master = state.masterAccounts.find((m) => m.id === ctx.focusId);
    if (master) {
      const linkedSubs = state.subAccounts.filter((s) => s.masterId === master.id);
      const masterOrphans = openOrphans.filter((o) => o.masterId === master.id);
      const summaryText = [
        `**${master.id} — ${master.name}** (${master.status} | ${master.lp})`,
        `Capital: $${master.capitalNum.toFixed(1)}M • Linked Sub-Accounts: ${linkedSubs.length} • Open Desyncs: ${masterOrphans.length}.`,
      ].join('\n');

      const fullText = [
        `### Master Pool Telemetry: ${master.id} (${master.name})`,
        `- **Broker & Session:** LP ${master.lp} • FIX ${master.fixSession} • Region: ${master.region} • Status: **${master.status}**`,
        `- **Capital & Exposure:** Pool Capital **$${master.capitalNum.toFixed(1)}M** • Open PnL: $${master.openPnl.toLocaleString()} • Net Lots: ${master.netLots}`,
        `- **Linked Sub-Accounts (${linkedSubs.length}):** ${linkedSubs.map((s) => `${s.id} (${s.status})`).join(', ') || 'None'}`,
        `- **Reconciliation Health:** ${masterOrphans.length > 0 ? `${masterOrphans.length} unhealed orphan(s): ${masterOrphans.map((o) => o.id).join(', ')}` : 'Zero open orphan discrepancies.'}`,
      ].join('\n');

      return {
        summaryText,
        fullText,
        quickPrompts: [
          {
            label: `Inspect ${master.id}`,
            badge: master.status,
            badgeColor: 'bg-cyan-500 text-slate-950 font-bold',
            prompt: `Inspect ${master.id} (${master.name}) capital allocation, fill consistency, and sub-account parity.`,
          },
          {
            label: 'Check linked slaves',
            prompt: `List all sub-accounts linked to ${master.id} and check for drawdown or paused accounts.`,
          },
          {
            label: 'Execution risk',
            prompt: `Check slippage and orphan trade risk on ${master.id}.`,
          },
        ],
      };
    }
  }

  // 4. AI Agent Platform Sub-Tabs
  if (ctx.moduleId === 'ai-agent-platform') {
    if (ctx.subViewId === 'ai-analysis') {
      const latestRun = runs[0];
      const summaryText = [
        `**Multi-Agent Analysis Centre** — ${runs.length} completed investigations`,
        latestRun
          ? `Latest: ${latestRun.id} on ${latestRun.scope} (${latestRun.consensus}, ${latestRun.severity}).`
          : `Ready to dispatch multi-agent cross-account correlation checks.`,
      ].join('\n');

      const fullText = [
        `### Analysis Centre Status (${runs.length} Investigations)`,
        latestRun
          ? `- **Most Recent Investigation:** ${latestRun.id} — ${latestRun.scope} (${latestRun.consensus}, Severity **${latestRun.severity}**)`
          : '- No completed investigations yet.',
        latestRun ? `- **Executive Summary:** ${latestRun.executiveSummary}` : '',
        `- **Active Agents Available:** ${agents.filter((a) => a.enabled).map((a) => a.name).join(', ')}`,
        `- **Copier Telemetry Inputs:** ${openOrphans.length} open orphans (${openOrphans.map((o) => o.id).join(', ') || 'None'}), ${dlqCount} DLQ orders.`,
      ]
        .filter(Boolean)
        .join('\n');

      return {
        summaryText,
        fullText,
        quickPrompts: [
          {
            label: 'Summarize latest run',
            prompt: `Summarize the findings and agent consensus from the latest Analysis Centre investigation.`,
          },
          {
            label: 'Cross-check orphans',
            prompt: `Correlate open orphan trades (${openOrphans.map((o) => o.id).join(', ') || 'all'}) with FIX session latencies.`,
          },
          {
            label: 'Analyze P0',
            badge: 'P0',
            badgeColor: 'bg-rose-500 text-white font-bold',
            prompt: 'Analyze the Execution discrepancy for REC-2026-00142',
          },
        ],
      };
    }

    if (ctx.subViewId === 'ai-orchestrator') {
      const summaryText = [
        `**AI Orchestrator** — ${pipelines.length} active multi-agent pipelines`,
        `Pipelines coordinate sequential handoffs from Fundamental & Sentiment into Risk Manager and Execution Agent.`,
      ].join('\n');

      const fullText = [
        `### AI Orchestrator Pipeline Overview`,
        ...pipelines.map(
          (p) =>
            `- **${p.name}** (${p.status}) — ${p.steps.length} stages, ${p.runCount} runs (Last: ${p.lastRun})`
        ),
        `- **System Guard:** Deterministic Risk Caps and Trade Healer parity remain strictly out-of-band from LLM orchestration.`,
      ].join('\n');

      return {
        summaryText,
        fullText,
        quickPrompts: [
          {
            label: 'Pipeline status',
            prompt: 'Summarize the status and run history of all AI Orchestrator pipelines.',
          },
          {
            label: 'Check agent handoffs',
            prompt: 'Check if any orchestrator stages have stalled or degraded latency.',
          },
          {
            label: 'Risk readiness',
            prompt: 'Verify Risk Manager handoff guardrails before next pipeline trigger.',
          },
        ],
      };
    }

    if (ctx.subViewId === 'ai-chat') {
      const summaryText = [
        `**Agent Chat Workspace** — Direct multi-agent consultation view`,
        `Use this global side panel to query live copier telemetry alongside direct specialist agent threads.`,
      ].join('\n');

      const fullText = [
        `### Agent Chat & Global Copilot Sync`,
        `- **Active Specialists:** ${agents.map((a) => `${a.name} (${a.verifiedAccuracyPct}%)`).join(' • ')}`,
        `- **Copier Health:** ${state.globalCopying && !state.emergencyHalted ? 'ACTIVE' : 'PAUSED/HALTED'} • Latency ${state.latency.toFixed(2)}ms`,
        `- **Tip:** Reference any account (e.g. MA-77401, SUB-88104) or ticket (REC-2026-00142) to generate clickable inspection shortcuts.`,
      ].join('\n');

      return {
        summaryText,
        fullText,
        quickPrompts: [
          {
            label: 'Compare agents',
            prompt: 'Compare current accuracy and open alerts across all 5 specialized AI agents.',
          },
          {
            label: 'Summary',
            prompt: "Summarise today's copying performance and live risk across all linked accounts.",
          },
          {
            label: 'Check Status',
            prompt: 'Check whether all master and slave positions are synchronized.',
          },
        ],
      };
    }

    // Default AI Dashboard or AI Control
    const totalPnl = metrics ? metrics.realisedPnlUsd + metrics.floatingPnlUsd : 15660;
    const successRate = metrics?.copySuccessRatePct ?? 99.1;
    const summaryText = [
      `**MEVO AI Intelligence Dashboard** — ${agents.filter((a) => a.enabled).length} Active Agents | System Health 98.7%`,
      `Copier Success Rate: ${successRate}% ($${totalPnl.toLocaleString()} Total P&L). Top Alert: ${topRec?.id || 'REC-2026-00142'} (${topRec?.severity || 'SEV-0'}).`,
    ].join('\n');

    const fullText = [
      `### MEVO AI Platform Live Intelligence`,
      `- **Agent Fleet (${agents.length}):** ${agents.map((a) => `${a.name} (${a.verifiedAccuracyPct}%)`).join(' | ')}`,
      `- **Top P0 Recommendation:** ${topRec?.id || 'REC-2026-00142'} — ${topRec?.problemDescription || 'Execution discrepancy detected across linked accounts.'}`,
      `- **Real-Time Copier Metrics:** Success Rate **${successRate}%** • Orders Today: ${metrics?.totalOrdersReceived ?? 1248} (${metrics?.rejectedOrders ?? 12} rejected) • Total P&L: $${totalPnl.toLocaleString()}`,
      `- **Copier Synchronization:** ${activeMasters.length} active masters, ${activeSubs.length} active sub-accounts, ${openOrphans.length} open orphan discrepancies.`,
    ].join('\n');

    return {
      summaryText,
      fullText,
      quickPrompts: [
        {
          label: 'Analyze',
          badge: 'P0',
          badgeColor: 'bg-rose-500 text-white font-bold',
          prompt: 'Analyze the Execution discrepancy for REC-2026-00142',
        },
        {
          label: 'Summary',
          prompt: "Summarise today's copying performance and live risk across all linked accounts.",
        },
        {
          label: 'Check Status',
          prompt: 'Check whether all master and slave positions are synchronized.',
        },
      ],
    };
  }

  // 5. Standard Copier Modules (by sectionId)
  switch (ctx.moduleId) {
    case 'dashboard': {
      const summaryText = [
        `**${ctx.moduleLabel} › ${ctx.subViewLabel}** — Global Copying: ${state.emergencyHalted ? 'EMERGENCY HALTED' : state.globalCopying ? 'ACTIVE' : 'PAUSED'}`,
        `Avg Latency: ${state.latency.toFixed(2)}ms | Masters: ${activeMasters.length}/${state.masterAccounts.length} | Sub-Accounts: ${activeSubs.length}/${state.subAccounts.length}.`,
      ].join('\n');
      const fullText = [
        `### Copier Live Overview (${ctx.subViewLabel})`,
        `- **Execution Status:** ${state.emergencyHalted ? 'EMERGENCY HALTED' : state.globalCopying ? 'GLOBAL COPYING ACTIVE' : 'PAUSED'} • Latency **${state.latency.toFixed(2)}ms** • CPU ${state.cpu}%`,
        `- **Capital & Fleet:** $${totalMasterCapitalM.toFixed(1)}M across ${state.masterAccounts.length} Master Pools and ${state.subAccounts.length} Sub-Accounts (${pausedSubs.length} paused/halted).`,
        `- **Anomalies:** ${openOrphans.length} unhealed orphan trade(s), ${dlqCount} DLQ order(s), ${disconnectedFix.length} degraded FIX session(s).`,
      ].join('\n');
      return {
        summaryText,
        fullText,
        quickPrompts: [
          {
            label: 'Platform health',
            prompt: 'Give me an operational health check across all masters, slaves, and FIX links.',
          },
          {
            label: 'Check latency',
            prompt: `Analyze current ${state.latency.toFixed(2)}ms execution latency and compute node load.`,
          },
          {
            label: 'Flag risks',
            prompt: 'Identify the highest immediate operational risk across all active pools.',
          },
        ],
      };
    }

    case 'master-accounts': {
      const summaryText = [
        `**Master Accounts › ${ctx.subViewLabel}** — ${activeMasters.length}/${state.masterAccounts.length} Pools Active`,
        `Total Pool Capital: $${totalMasterCapitalM.toFixed(1)}M | Connected FIX: ${connectedFix.length}/${state.fixSessions.length} | Active Signal Feeds: ${activeFeeds.length}.`,
      ].join('\n');
      const fullText = [
        `### Master Accounts & Ingress Telemetry`,
        ...state.masterAccounts.map(
          (m) =>
            `- **${m.id} (${m.name}):** ${m.status} • $${m.capitalNum.toFixed(1)}M • ${m.linkedSubs} slaves • LP: ${m.lp}`
        ),
        `- **FIX & Signal Feeds:** ${connectedFix.length} FIX sessions connected${disconnectedFix.length > 0 ? ` (${disconnectedFix.map((f) => f.id).join(', ')} disconnected)` : ''}.`,
      ].join('\n');
      return {
        summaryText,
        fullText,
        quickPrompts: [
          {
            label: 'Audit master pools',
            prompt: 'Audit capital distribution, PnL, and slippage tolerance across all Master Accounts.',
          },
          {
            label: 'Check FIX sessions',
            prompt: 'Inspect all FIX sessions and signal feeds for disconnects or heartbeat drift.',
          },
          {
            label: 'Inspect MA-77401',
            prompt: 'Inspect MA-77401 (Apex Global Master Pool) and its linked sub-accounts.',
          },
        ],
      };
    }

    case 'sub-accounts': {
      const summaryText = [
        `**Sub-Accounts › ${ctx.subViewLabel}** — ${activeSubs.length} Active, ${pausedSubs.length} Paused/Restricted`,
        `Monitoring equity ratios, lot multipliers, and drawdown headroom across ${state.subAccounts.length} slave terminals.`,
      ].join('\n');
      const fullText = [
        `### Sub-Account Fleet & Allocation Rules`,
        `- **Active vs Restricted:** ${activeSubs.length} copying actively | ${pausedSubs.length} paused or halted (${pausedSubs.map((s) => s.id).join(', ') || 'None'}).`,
        ...state.subAccounts.slice(0, 5).map(
          (s) =>
            `- **${s.id} (${s.client}):** ${s.status} • Master ${s.masterId} • Equity $${s.equity.toLocaleString()} • Mode: ${s.mode} (${s.multiplier})`
        ),
      ].join('\n');
      return {
        summaryText,
        fullText,
        quickPrompts: [
          {
            label: 'Check paused subs',
            prompt: 'List any paused or drawdown-breached sub-accounts and explain why they paused.',
          },
          {
            label: 'Verify multipliers',
            prompt: 'Verify lot multipliers and equity pro-rata scaling across all sub-accounts.',
          },
          {
            label: 'Inspect SUB-88104',
            prompt: 'Inspect sub-account SUB-88104 execution quality and risk exposure.',
          },
        ],
      };
    }

    case 'execution-engine':
    case 'allocation-engine': {
      const summaryText = [
        `**${ctx.moduleLabel} › ${ctx.subViewLabel}** — ${state.routingMatrix.length} Routing Rules | Latency ${state.latency.toFixed(2)}ms`,
        `Dead-Letter Queue: ${dlqCount} order(s) | Spread Circuit Breaker: ${state.slippageShorteners.spreadCircuitBreakerPips} pips.`,
      ].join('\n');
      const fullText = [
        `### Execution & Allocation Engine Status`,
        `- **Routing & Symbols:** ${state.routingMatrix.length} active routing matrix rules • ${state.symbolMappings.length} broker symbol translations.`,
        `- **Dead-Letter Queue (${dlqCount}):** ${dlqCount > 0 ? state.deadLetterQueue.map((d) => `${d.id} (${d.reason})`).join(', ') : 'Queue clear.'}`,
        `- **Slippage Controls:** Spread circuit breaker ${state.slippageShorteners.spreadCircuitBreakerPips} pips • Iceberg slicing: ${state.slippageShorteners.icebergSlicing ? 'ON' : 'OFF'} (threshold ${state.slippageShorteners.sliceThresholdLots} lots).`,
      ].join('\n');
      return {
        summaryText,
        fullText,
        quickPrompts: [
          {
            label: 'Inspect DLQ orders',
            prompt: 'Inspect all orders in the Dead-Letter Queue and explain rejection causes.',
          },
          {
            label: 'Check routing rules',
            prompt: 'Audit the Order Routing Matrix and symbol mappings for bottlenecks.',
          },
          {
            label: 'Slippage check',
            prompt: 'Evaluate slippage shorteners and current execution latency across hops.',
          },
        ],
      };
    }

    case 'risk-compliance': {
      const summaryText = [
        `**Risk & Compliance › ${ctx.subViewLabel}** — Daily DD Cap ${state.riskControls.dailyEquityDdCap}% | ${state.newsBlackouts.length} News Blackout Rule(s)`,
        `Max Trailing DD Cap: ${state.riskControls.maxTrailingDdCap}% | Auto-Flatten: ${state.riskControls.autoFlattenOnBreach ? 'ARMED' : 'OFF'}.`,
      ].join('\n');
      const fullText = [
        `### Risk & Compliance Guardrails`,
        `- **Hard Risk Limits:** Daily Equity DD Cap **${state.riskControls.dailyEquityDdCap}%** • Max Trailing DD **${state.riskControls.maxTrailingDdCap}%** • Auto-Flatten: **${state.riskControls.autoFlattenOnBreach ? 'Enabled' : 'Disabled'}**.`,
        `- **News Blackout Windows (${state.newsBlackouts.length}):** ${state.newsBlackouts.map((n) => `${n.id} (${n.event}, ${n.currency}, ${n.action})`).join(', ') || 'None.'}`,
        `- **At-Risk Accounts:** ${pausedSubs.length > 0 ? pausedSubs.map((s) => `${s.id} (${s.dailyDd}% daily DD)`).join(', ') : 'No drawdown breaches currently active.'}`,
      ].join('\n');
      return {
        summaryText,
        fullText,
        quickPrompts: [
          {
            label: 'DD breach check',
            prompt: 'Check which sub-accounts are closest to their daily drawdown kill-switch limits.',
          },
          {
            label: 'News blackouts',
            prompt: 'Summarize active news blackout windows and affected currency pairs.',
          },
          {
            label: 'Stress exposure',
            prompt: 'Evaluate net notional exposure against daily equity drawdown risk caps.',
          },
        ],
      };
    }

    case 'reconciliation': {
      const summaryText = [
        `**Reconciliation › ${ctx.subViewLabel}** — ${openOrphans.length} Unhealed Orphan Trade(s) | ${dlqCount} DLQ Item(s)`,
        openOrphans.length > 0
          ? `Attention: ${openOrphans.map((o) => `${o.id} (${o.symbol} on ${o.subAccount})`).join(', ')} awaiting Trade Healer parity sync.`
          : `All master and sub-account fills are reconciled and synchronized.`,
      ].join('\n');
      const fullText = [
        `### Reconciliation & Trade Healer Status`,
        `- **Open Orphan Trades (${openOrphans.length}):** ${openOrphans.length > 0 ? openOrphans.map((o) => `${o.id} (${o.masterId} -> ${o.subAccount}, ${o.symbol} ${o.lots} lots, ${o.deltaReason})`).join(' | ') : 'None'}`,
        `- **Dead-Letter Queue (${dlqCount}):** ${dlqCount > 0 ? state.deadLetterQueue.map((d) => `${d.id}: ${d.reason}`).join(' | ') : 'Empty'}`,
        `- **Recommended Action:** Review ${openOrphans[0]?.id || 'REC-2026-00142'} and run Trade Healer verification to restore slave parity.`,
      ].join('\n');
      return {
        summaryText,
        fullText,
        quickPrompts: [
          {
            label: 'Inspect orphans',
            badge: openOrphans.length > 0 ? `${openOrphans.length}` : undefined,
            badgeColor: 'bg-rose-500 text-white font-bold',
            prompt: 'Analyze all open orphan trades and propose healing actions where appropriate.',
          },
          {
            label: 'Analyze P0',
            badge: 'P0',
            badgeColor: 'bg-rose-500 text-white font-bold',
            prompt: 'Analyze the Execution discrepancy for REC-2026-00142',
          },
          {
            label: 'Check parity',
            prompt: 'Verify fill synchronization and heartbeat latency across all FIX links.',
          },
        ],
      };
    }

    case 'reporting-analytics': {
      const totalPnl = metrics ? metrics.realisedPnlUsd + metrics.floatingPnlUsd : 15660;
      const summaryText = [
        `**Reporting & Analytics › ${ctx.subViewLabel}** — ${state.reports.length} Scheduled/Generated Reports`,
        `Audit log holds ${state.auditLogs.length} recent events; attribution and slippage reports ready for analysis.`,
      ].join('\n');
      const fullText = [
        `### Reporting, Attribution & Audit Telemetry`,
        `- **Available Reports (${state.reports.length}):** ${state.reports.slice(0, 4).map((r) => `${r.id} (${r.name})`).join(', ')}`,
        `- **Recent Audit Trail:** ${state.auditLogs.slice(0, 2).map((a) => `[${a.severity}] ${a.module}: ${a.message}`).join(' | ')}`,
        `- **Copier Analytics:** Success Rate ${metrics?.copySuccessRatePct ?? 99.1}% • Total Realised + Floating P&L $${totalPnl.toLocaleString()}.`,
      ].join('\n');
      return {
        summaryText,
        fullText,
        quickPrompts: [
          {
            label: 'Summarize P&L',
            prompt: 'Summarize profit/loss attribution and slippage performance across recent trades.',
          },
          {
            label: 'Audit log summary',
            prompt: 'Highlight any WARN or ERROR events in the latest audit logs.',
          },
          {
            label: 'Compliance status',
            prompt: 'Verify readiness of compliance reports and regulatory drop-copy logs.',
          },
        ],
      };
    }

    case 'system-settings':
    default: {
      const summaryText = [
        `**System Settings › ${ctx.subViewLabel}** — Primary: ${state.failoverConfig.activePrimary} | Standby: ${state.failoverConfig.standbyNode}`,
        `Auto-Failback: ${state.failoverConfig.autoFailback ? 'ARMED' : 'MANUAL'} (${state.failoverConfig.thresholdMs}ms threshold) | Active Operators: ${state.users.length}.`,
      ].join('\n');
      const fullText = [
        `### Infrastructure, Failover & Governance`,
        `- **Failover Cluster:** Primary **${state.failoverConfig.activePrimary}** -> Standby **${state.failoverConfig.standbyNode}** (Threshold ${state.failoverConfig.thresholdMs}ms, Auto-Failback: ${state.failoverConfig.autoFailback ? 'Enabled' : 'Disabled'}).`,
        `- **API & FIX Custody:** ${state.apiEndpoints.length} server-managed endpoint references configured.`,
        `- **Operator Access (${state.users.length}):** ${state.users.map((u) => `${u.name} (${u.role})`).join(', ')}.`,
      ].join('\n');
      return {
        summaryText,
        fullText,
        quickPrompts: [
          {
            label: 'Failover readiness',
            prompt: 'Evaluate failover redundancy readiness and standby node heartbeat health.',
          },
          {
            label: 'Audit permissions',
            prompt: 'Review user roles, 2FA posture, and active operator sessions.',
          },
          {
            label: 'Kill-switch check',
            prompt: 'Confirm global emergency kill-switch state and safety guardrails.',
          },
        ],
      };
    }
  }
}
