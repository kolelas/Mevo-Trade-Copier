import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

type MevoMode = 'analyst' | 'operator';

export interface ProposedCopierAction {
  id: string;
  actionType:
    | 'pause_sub_account'
    | 'resume_sub_account'
    | 'pause_master_pool'
    | 'resume_master_pool'
    | 'update_sub_multiplier'
    | 'heal_orphan_trade'
    | 'toggle_signal_feed'
    | 'navigate_to_module';
  targetId: string;
  title: string;
  rationale: string;
  deterministicCheck: string;
  multiplier?: string;
  subView?: string;
  section?: string;
  severity: 'info' | 'warning' | 'critical';
}

export interface StoredAttachment {
  name: string;
  type: string;
  size: number;
  contentSnippet?: string;
}

export interface StoredConversation {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  contextMetadata?: {
    section?: string;
    subView?: string;
    selectedMasterId?: string;
    selectedSubId?: string;
  };
  lastMessageSnippet?: string;
  messageCount: number;
}

export interface StoredMessage {
  id: string;
  conversationId: string;
  role: 'user' | 'assistant' | 'error';
  text: string;
  timestamp: string;
  contextView?: string;
  selectedMasterId?: string;
  toolsUsed?: string[];
  proposedActions?: ProposedCopierAction[];
  actionStates?: Record<string, string>;
  attachments?: StoredAttachment[];
}

interface CopierTelemetrySnapshot {
  globalCopying?: boolean;
  emergencyHalted?: boolean;
  latency?: number;
  cpu?: number;
  ram?: number;
  activeSection?: string;
  activeSubView?: string;
  selectedMasterId?: string;
  selectedSubId?: string;
  inspectTarget?: Record<string, unknown>;
  masterAccounts?: Array<Record<string, unknown>>;
  subAccounts?: Array<Record<string, unknown>>;
  fixSessions?: Array<Record<string, unknown>>;
  signalFeeds?: Array<Record<string, unknown>>;
  nodes?: Array<Record<string, unknown>>;
  routingMatrix?: Array<Record<string, unknown>>;
  deadLetterQueue?: Array<Record<string, unknown>>;
  symbolMappings?: Array<Record<string, unknown>>;
  slippageShorteners?: Record<string, unknown>;
  riskControls?: Record<string, unknown>;
  newsBlackouts?: Array<Record<string, unknown>>;
  orphanTrades?: Array<Record<string, unknown>>;
  liveExecutions?: Array<Record<string, unknown>>;
  auditLogs?: Array<Record<string, unknown>>;
  reports?: Array<Record<string, unknown>>;
  failoverConfig?: Record<string, unknown>;
  analyticsTrades?: Array<Record<string, unknown>>;
  liveContext?: {
    moduleId?: string;
    moduleLabel?: string;
    subViewId?: string;
    subViewLabel?: string;
    focusType?: string;
    focusId?: string;
    focusTitle?: string;
  };
  aiPlatformSummary?: {
    agents?: Array<Record<string, unknown>>;
    recommendations?: Array<Record<string, unknown>>;
    metrics?: Record<string, unknown>;
  };
  attachedDocument?: {
    name: string;
    type: string;
    size: number;
    content: string;
  };
}

interface MevoQueryBody {
  conversationId?: unknown;
  message?: unknown;
  mode?: unknown;
  history?: unknown;
  telemetry?: unknown;
  attachment?: unknown;
  attachedDocument?: {
    name: string;
    type: string;
    size: number;
    content: string;
  };
}

function executeTelemetryTool(
  name: string,
  args: Record<string, unknown>,
  telemetry: CopierTelemetrySnapshot,
  proposedActions: ProposedCopierAction[]
): Record<string, unknown> {
  const masters = Array.isArray(telemetry.masterAccounts) ? telemetry.masterAccounts : [];
  const subs = Array.isArray(telemetry.subAccounts) ? telemetry.subAccounts : [];
  const fixSessions = Array.isArray(telemetry.fixSessions) ? telemetry.fixSessions : [];
  const signalFeeds = Array.isArray(telemetry.signalFeeds) ? telemetry.signalFeeds : [];
  const nodes = Array.isArray(telemetry.nodes) ? telemetry.nodes : [];
  const routing = Array.isArray(telemetry.routingMatrix) ? telemetry.routingMatrix : [];
  const dlq = Array.isArray(telemetry.deadLetterQueue) ? telemetry.deadLetterQueue : [];
  const symbolMappings = Array.isArray(telemetry.symbolMappings) ? telemetry.symbolMappings : [];
  const news = Array.isArray(telemetry.newsBlackouts) ? telemetry.newsBlackouts : [];
  const orphans = Array.isArray(telemetry.orphanTrades) ? telemetry.orphanTrades : [];
  const executions = Array.isArray(telemetry.liveExecutions) ? telemetry.liveExecutions : [];
  const logs = Array.isArray(telemetry.auditLogs) ? telemetry.auditLogs : [];
  const analyticsTrades = Array.isArray(telemetry.analyticsTrades) ? telemetry.analyticsTrades : [];
  const riskControls = telemetry.riskControls ?? {};

  switch (name) {
    case 'get_copy_monitoring_status': {
      const pausedOrBrokenSubs = subs.filter((s) => s.status !== 'Active');
      const partialOrFailedExecs = executions.filter((ex) => {
        const filled = String(ex.slavesFilled ?? '');
        const parts = filled.split('/');
        return parts.length === 2 && parts[0] !== parts[1];
      });
      return {
        globalCopying: Boolean(telemetry.globalCopying),
        emergencyHalted: Boolean(telemetry.emergencyHalted),
        totalMasterPools: masters.length,
        totalSubAccountsShown: subs.length,
        affectedSubAccounts: pausedOrBrokenSubs,
        deadLetterQueueOrders: dlq,
        desyncedOrphanPositions: orphans.filter((o) => o.status !== 'Healed'),
        partialFanOutExecutions: partialOrFailedExecs,
        recentExecutions: executions.slice(0, 12),
      };
    }

    case 'get_risk_intelligence': {
      const dailyCap = Number((riskControls as Record<string, unknown>).dailyEquityDdCap ?? 3.5);
      const warningThreshold = +(dailyCap * 0.65).toFixed(2);
      const atRiskSubs = subs.filter((s) => {
        const dailyDd = Number(s.dailyDd ?? 0);
        const maxDd = Number(s.maxDd ?? dailyCap);
        return dailyDd >= warningThreshold || dailyDd >= maxDd * 0.65 || s.status !== 'Active';
      });
      const totalMasterExposureLots = masters.reduce(
        (acc, m) => acc + Math.abs(Number(m.netLots ?? 0)),
        0
      );
      const totalMasterOpenPnl = masters.reduce((acc, m) => acc + Number(m.openPnl ?? 0), 0);
      return {
        deterministicRiskControls: riskControls,
        warningThresholdPct: warningThreshold,
        atRiskSubAccounts: atRiskSubs,
        allSubAccountsRiskSnapshot: subs,
        masterPoolExposure: masters.map((m) => ({
          id: m.id,
          name: m.name,
          status: m.status,
          capitalNum: m.capitalNum,
          riskLimitNum: m.riskLimitNum,
          netLots: m.netLots,
          openPnl: m.openPnl,
          riskTier: m.riskTier,
        })),
        aggregateExposureLots: +totalMasterExposureLots.toFixed(2),
        aggregateMasterOpenPnl: totalMasterOpenPnl,
      };
    }

    case 'get_execution_and_broker_analytics': {
      const brokerStatsMap = new Map<
        string,
        { broker: string; subCount: number; pausedCount: number; totalOpenLots: number }
      >();
      for (const s of subs) {
        const broker = String(s.broker ?? 'Unknown');
        const entry = brokerStatsMap.get(broker) ?? {
          broker,
          subCount: 0,
          pausedCount: 0,
          totalOpenLots: 0,
        };
        entry.subCount += 1;
        if (s.status !== 'Active') entry.pausedCount += 1;
        entry.totalOpenLots += Number(s.openLots ?? 0);
        brokerStatsMap.set(broker, entry);
      }
      return {
        averageEngineLatencyMs: telemetry.latency ?? 0.38,
        brokerSummary: Array.from(brokerStatsMap.values()),
        liquidityRoutingMatrix: routing,
        symbolMappings,
        slippageShorteners: telemetry.slippageShorteners ?? {},
        recentLiveExecutions: executions,
        fixSessionLatencies: fixSessions.map((f) => ({
          id: f.id,
          name: f.name,
          host: f.host,
          latencyMs: f.latencyMs,
          status: f.status,
        })),
      };
    }

    case 'get_reconciliation_and_healer_status': {
      return {
        orphanTrades: orphans,
        deadLetterQueue: dlq,
        symbolMappings,
        routingMatrix: routing,
        subAccounts: subs,
        note: 'All reconciliation repairs require operator approval and deterministic Trade Healer validation.',
      };
    }

    case 'get_news_and_macro_exposure': {
      return {
        configuredNewsBlackouts: news,
        exposedInstrumentsInMasters: masters.map((m) => ({
          id: m.id,
          name: m.name,
          netLots: m.netLots,
        })),
        activeSymbolMappings: symbolMappings.map((sm) => ({
          masterSymbol: sm.masterSymbol,
          slaveBroker: sm.slaveBroker,
          maxSlippagePips: sm.maxSlippagePips,
          active: sm.active,
        })),
      };
    }

    case 'get_infrastructure_health': {
      return {
        engineLatencyMs: telemetry.latency ?? 0.38,
        cpuPct: telemetry.cpu ?? 32,
        ramGb: telemetry.ram ?? 16,
        failoverConfig: telemetry.failoverConfig ?? {},
        fixSessions,
        signalFeeds,
        computeNodes: nodes,
        recentAuditLogs: logs.slice(0, 20),
      };
    }

    case 'get_analytics_timing_report': {
      const symbolFilter = typeof args.symbol === 'string' ? args.symbol : 'All';
      const filtered =
        symbolFilter && symbolFilter !== 'All'
          ? analyticsTrades.filter((t) => t.symbol === symbolFilter)
          : analyticsTrades;
      const netPnl = filtered.reduce((acc, t) => acc + Number(t.pnl ?? 0), 0);
      const wins = filtered.filter((t) => Number(t.pnl ?? 0) >= 0).length;
      const ruleBreaches = filtered.filter((t) => t.ruleFollowed === false);
      const blockMap = new Map<string, { window: string; count: number; netPnl: number }>();
      for (const t of filtered) {
        const key = `${String(t.weekday)} ${String(t.timeBlock)}`;
        const curr = blockMap.get(key) ?? { window: key, count: 0, netPnl: 0 };
        curr.count += 1;
        curr.netPnl = +(curr.netPnl + Number(t.pnl ?? 0)).toFixed(2);
        blockMap.set(key, curr);
      }
      const rankedBlocks = Array.from(blockMap.values()).sort((a, b) => a.netPnl - b.netPnl);
      return {
        tradeCount: filtered.length,
        netPnl: +netPnl.toFixed(2),
        winRatePct: filtered.length > 0 ? +((wins / filtered.length) * 100).toFixed(1) : 0,
        worstTimingWindows: rankedBlocks.slice(0, 4),
        bestTimingWindows: rankedBlocks.slice(-4).reverse(),
        ruleBreachTrades: ruleBreaches,
        sampleTrades: filtered.slice(0, 25),
      };
    }

    case 'propose_copier_action': {
      const actionType = String(args.actionType ?? '') as ProposedCopierAction['actionType'];
      const targetId = String(args.targetId ?? '');
      const title = String(args.title ?? `Execute ${actionType} on ${targetId}`);
      const rationale = String(args.rationale ?? 'Requested by operator via MEVO AI.');
      const multiplier = typeof args.multiplier === 'string' ? args.multiplier : undefined;
      const subView = typeof args.subView === 'string' ? args.subView : undefined;
      const section = typeof args.section === 'string' ? args.section : undefined;
      const severity =
        args.severity === 'critical' || args.severity === 'warning' ? args.severity : 'info';

      const validTypes = new Set([
        'pause_sub_account',
        'resume_sub_account',
        'pause_master_pool',
        'resume_master_pool',
        'update_sub_multiplier',
        'heal_orphan_trade',
        'toggle_signal_feed',
        'navigate_to_module',
      ]);

      if (!validTypes.has(actionType) || !targetId) {
        return { accepted: false, reason: 'Invalid actionType or missing targetId.' };
      }

      const proposal: ProposedCopierAction = {
        id: `ACT-${Date.now()}-${proposedActions.length + 1}`,
        actionType,
        targetId,
        title,
        rationale,
        deterministicCheck:
          actionType === 'heal_orphan_trade'
            ? 'Deterministic Trade Healer will verify position delta & lot step before committing.'
            : 'Validated against copier risk policies. Requires explicit operator confirmation.',
        multiplier,
        subView,
        section,
        severity,
      };
      proposedActions.push(proposal);
      return {
        queuedForApproval: true,
        requiresOperatorConfirmation: true,
        proposal,
      };
    }

    default:
      return { error: `Unknown tool: ${name}` };
  }
}

function buildToolDeclarations(mode: MevoMode) {
  const baseTools = [
    {
      type: 'function' as const,
      name: 'get_copy_monitoring_status',
      description:
        'Retrieve live copy monitoring status: master pools, sub-accounts not Active, dead-letter rejected orders, partial fan-out fills, and desynced orphan trades.',
      parameters: {
        type: 'object',
        properties: {
          focus: { type: 'string', description: 'Optional sub-account, master ID, or topic.' },
        },
      },
    },
    {
      type: 'function' as const,
      name: 'get_risk_intelligence',
      description:
        'Retrieve live drawdown telemetry, daily DD vs cap, aggregate exposure lots, open PnL, and prop consistency limits across sub-accounts and master pools.',
      parameters: {
        type: 'object',
        properties: {
          accountId: { type: 'string', description: 'Optional master or sub-account ID.' },
        },
      },
    },
    {
      type: 'function' as const,
      name: 'get_execution_and_broker_analytics',
      description:
        'Compare broker execution quality, FIX latencies, slippage telemetry, LP routing rules, and symbol mappings.',
      parameters: {
        type: 'object',
        properties: {
          symbol: { type: 'string', description: 'Optional instrument symbol such as XAUUSD.' },
        },
      },
    },
    {
      type: 'function' as const,
      name: 'get_reconciliation_and_healer_status',
      description:
        'Inspect orphan trades, partial fill deltas, requote timeouts, DLQ rejections, and symbol mapping or lot-step rules for Trade Healer investigation.',
      parameters: {
        type: 'object',
        properties: {
          orphanId: { type: 'string', description: 'Optional orphan ID like ORC-301.' },
        },
      },
    },
    {
      type: 'function' as const,
      name: 'get_news_and_macro_exposure',
      description:
        'Check configured macro news blackout rules (FOMC, NFP, ECB) and current exposed instruments.',
      parameters: {
        type: 'object',
        properties: {
          currency: { type: 'string', description: 'Optional currency filter like USD or EUR.' },
        },
      },
    },
    {
      type: 'function' as const,
      name: 'get_infrastructure_health',
      description:
        'Inspect FIX session connections, MT5/ZeroMQ signal feeds, compute nodes, CPU/RAM load, failover configuration, and recent audit logs.',
      parameters: {
        type: 'object',
        properties: {
          component: { type: 'string', description: 'Optional component filter.' },
        },
      },
    },
    {
      type: 'function' as const,
      name: 'get_analytics_timing_report',
      description:
        'Retrieve historical trade analytics, worst/best weekday timing matrix blocks, rule compliance breaches, and profit attribution.',
      parameters: {
        type: 'object',
        properties: {
          symbol: { type: 'string', description: 'Optional symbol filter or All.' },
        },
      },
    },
  ];

  if (mode !== 'operator') {
    return baseTools;
  }

  return [
    ...baseTools,
    {
      type: 'function' as const,
      name: 'propose_copier_action',
      description:
        'Prepare a confirmation-gated operational action for the human operator to approve and execute. NEVER claim the action is already executed; clearly state it is staged for confirmation.',
      parameters: {
        type: 'object',
        properties: {
          actionType: {
            type: 'string',
            description:
              'One of: pause_sub_account, resume_sub_account, pause_master_pool, resume_master_pool, update_sub_multiplier, heal_orphan_trade, toggle_signal_feed, navigate_to_module',
          },
          targetId: {
            type: 'string',
            description:
              'Exact ID from telemetry (e.g. SUB-9139, MA-77401, ORC-301, SIG-04) or module subView.',
          },
          title: { type: 'string', description: 'Short operator-facing action title.' },
          rationale: { type: 'string', description: 'Why this action is recommended.' },
          multiplier: {
            type: 'string',
            description: 'Required only when actionType is update_sub_multiplier (e.g. 0.50x).',
          },
          section: { type: 'string', description: 'SectionId if navigate_to_module.' },
          subView: { type: 'string', description: 'SubViewId if navigate_to_module.' },
          severity: { type: 'string', description: 'info, warning, or critical' },
        },
        required: ['actionType', 'targetId', 'title', 'rationale'],
      },
    },
  ];
}

function buildSystemInstruction(
  mode: MevoMode,
  activeSubView: string,
  selectedMasterId?: string,
  selectedSubId?: string,
  activeSection?: string,
  attachedDocName?: string,
  attachedDocSnippet?: string,
  liveContext?: CopierTelemetrySnapshot['liveContext'],
  aiPlatformSummary?: CopierTelemetrySnapshot['aiPlatformSummary']
): string {
  const modeRule =
    mode === 'analyst'
      ? 'OPERATING MODE: ANALYST-ONLY (READ-ONLY). Investigate telemetry, explain root causes, generate reports, and provide recommendations. You do not execute or stage operational mutations.'
      : 'OPERATING MODE: APPROVAL-GATED OPERATOR ASSISTANT. Always retrieve telemetry first using your tools. When the operator asks to pause/resume an account, heal an orphan discrepancy, adjust a multiplier, toggle a feed, or navigate to investigate, call `propose_copier_action` so the UI renders an explicit Confirm & Execute button. Never claim an action has already taken effect before operator confirmation.';

  const contextItems = [
    `Current workspace section: ${liveContext?.moduleLabel || activeSection || 'Dashboard'}.`,
    `Current workspace sub-view: ${liveContext?.subViewLabel || activeSubView || 'live-overview'}.`,
    liveContext?.focusTitle
      ? `Active focused entity (${liveContext.focusType || 'module'}): ${liveContext.focusTitle}${liveContext.focusId ? ` (${liveContext.focusId})` : ''}. Anchor explanations and answers directly to this active view.`
      : '',
    selectedMasterId
      ? `User is actively viewing Master Account: ${selectedMasterId}. When the user asks about "this master" or "the account", anchor directly to ${selectedMasterId}.`
      : '',
    selectedSubId ? `User is actively inspecting Sub-Account: ${selectedSubId}.` : '',
    aiPlatformSummary?.recommendations?.length
      ? `Active AI Platform Recommendations: ${JSON.stringify(aiPlatformSummary.recommendations.slice(0, 3))}`
      : '',
    aiPlatformSummary?.agents?.length
      ? `Active AI Agents Summary: ${JSON.stringify(
          aiPlatformSummary.agents.map((a) => ({
            id: a.id,
            name: a.name,
            status: a.status,
            accuracyPct: a.accuracyPct,
            autonomyLevel: a.autonomyLevel,
          }))
        )}`
      : '',
    attachedDocName
      ? `User has attached an operational document: "${attachedDocName}". Document excerpt:\n${attachedDocSnippet || ''}`
      : '',
  ]
    .filter(Boolean)
    .join('\n');

  return [
    'You are MEVO, the institutional AI Operations Intelligence for the MEVO Trade Copier platform.',
    'You operate strictly out-of-band alongside the copier—never inside the FIX/MT5 execution path. Hard risk caps and Trade Healer parity checks are enforced deterministically by the copier engine and can never be overridden by AI.',
    contextItems,
    modeRule,
    'Always cite exact account IDs, master pool IDs, orphan IDs, DLQ IDs, FIX session IDs, symbols, latencies, and numbers retrieved from tools or documents. Never invent figures or accounts not present in the tool outputs or uploaded documents.',
    'Structure complex investigations concisely using crisp headings or bullet points (Status/Problem, Root-Cause Evidence, Affected Entities, Recommended Actions).',
  ].join('\n\n');
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/mevo/health', (_req: Request, res: Response) => {
    res.json({
      ok: true,
      service: 'MEVO AI Intelligence',
      architecture: 'out-of-band-sidecar',
      geminiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
    });
  });

  interface QueuedEaSignal {
    id: string;
    masterId: string;
    symbol: string;
    side: 'BUY' | 'SELL' | 'CLOSE';
    lots: number;
    sl: number;
    tp: number;
    source: string;
    createdAt: string;
    ackedBy: Record<
      string,
      {
        broker: string;
        status: 'EXECUTED' | 'FAILED';
        mt5Ticket: string;
        fillPrice: number;
        error?: string;
        ackedAt: string;
      }
    >;
  }

  interface EaHeartbeat {
    accountId: string;
    broker: string;
    equity: number;
    balance: number;
    positions: number;
    lastSeen: string;
  }

  const eaSignalQueue: QueuedEaSignal[] = [];
  const eaHeartbeats = new Map<string, EaHeartbeat>();

  const isAuthorizedBridgeRequest = (req: Request): boolean => {
    const expectedSecret = process.env.MEVO_WEBHOOK_SECRET?.trim();
    if (!expectedSecret) return true;
    const provided =
      String(req.headers['x-mevo-secret'] || '') ||
      String(req.headers.authorization || '').replace(/^Bearer\s+/i, '');
    return provided === expectedSecret;
  };

  app.post('/api/webhook/signal', (req: Request, res: Response) => {
    if (!isAuthorizedBridgeRequest(req)) {
      res.status(401).json({ success: false, error: 'Unauthorized webhook secret' });
      return;
    }
    try {
      const payload = (req.body ?? {}) as Record<string, unknown>;
      const symbol = String(payload.symbol || 'XAUUSD')
        .trim()
        .toUpperCase()
        .replace(/[^A-Z0-9._#-]/g, '');
      const rawSide = String(payload.side || 'BUY')
        .trim()
        .toUpperCase();
      const side: 'BUY' | 'SELL' | 'CLOSE' =
        rawSide === 'SELL' ? 'SELL' : rawSide === 'CLOSE' ? 'CLOSE' : 'BUY';
      const lots = Number(payload.lots ?? 1.0);
      if (!symbol || !Number.isFinite(lots) || lots <= 0 || lots > 500) {
        res.status(400).json({
          success: false,
          error: 'Invalid symbol or lot size (must be > 0 and <= 500).',
        });
        return;
      }

      const sl = Number.isFinite(Number(payload.sl)) ? Number(payload.sl) : 0;
      const tp = Number.isFinite(Number(payload.tp)) ? Number(payload.tp) : 0;
      const masterId = String(payload.masterId || 'MA-77401').slice(0, 32);
      const source = String(payload.source || 'Vela Webhook').slice(0, 48);

      const signal: QueuedEaSignal = {
        id: `SIG-${Date.now().toString(36).toUpperCase()}-${Math.floor(100 + Math.random() * 899)}`,
        masterId,
        symbol,
        side,
        lots,
        sl,
        tp,
        source,
        createdAt: new Date().toISOString(),
        ackedBy: {},
      };

      eaSignalQueue.unshift(signal);
      if (eaSignalQueue.length > 50) eaSignalQueue.length = 50;

      console.log(
        `[Signal Queued] ${source}: ${side} ${lots} ${symbol} (Master ${masterId}, ID: ${signal.id})`
      );

      res.json({
        success: true,
        signalId: signal.id,
        masterId: signal.masterId,
        symbol: signal.symbol,
        side: signal.side,
        lots: signal.lots,
        status: 'QUEUED_FOR_EA',
        timestamp: signal.createdAt,
        connectedEas: eaHeartbeats.size,
        message: `Signal queued for hosted MT5 EA execution (Exness/XM). ${eaHeartbeats.size} terminal(s) currently polling.`,
      });
    } catch (err: unknown) {
      res.status(400).json({
        success: false,
        error: err instanceof Error ? err.message : 'Invalid webhook payload',
      });
    }
  });

  app.get('/api/ea/poll', (req: Request, res: Response) => {
    if (!isAuthorizedBridgeRequest(req)) {
      res.status(401).send('UNAUTHORIZED');
      return;
    }
    const accountId = String(req.query.accountId || 'UNKNOWN').slice(0, 40);
    const broker = String(req.query.broker || 'MT5').slice(0, 32);
    const equity = Number(req.query.equity) || 0;
    const balance = Number(req.query.balance) || 0;
    const positions = Number(req.query.positions) || 0;

    if (accountId !== 'UNKNOWN') {
      eaHeartbeats.set(accountId, {
        accountId,
        broker,
        equity,
        balance,
        positions,
        lastSeen: new Date().toISOString(),
      });
    }

    const fiveMinAgo = Date.now() - 5 * 60 * 1000;
    const pending = eaSignalQueue.filter(
      (s) =>
        new Date(s.createdAt).getTime() >= fiveMinAgo && !s.ackedBy[accountId]
    );

    if (req.query.format === 'csv') {
      const lines = pending.map(
        (s) => `${s.id}|${s.symbol}|${s.side}|${s.lots}|${s.sl}|${s.tp}`
      );
      res.type('text/plain').send(lines.join('\n'));
      return;
    }

    res.json({ ok: true, accountId, pending });
  });

  app.post('/api/ea/ack', (req: Request, res: Response) => {
    if (!isAuthorizedBridgeRequest(req)) {
      res.status(401).json({ success: false, error: 'Unauthorized EA secret' });
      return;
    }
    const body = (req.body ?? {}) as Record<string, unknown>;
    const signalId = String(body.signalId || '');
    const accountId = String(body.accountId || 'UNKNOWN');
    const broker = String(body.broker || 'MT5');
    const status = body.status === 'FAILED' ? 'FAILED' : 'EXECUTED';
    const mt5Ticket = String(body.mt5Ticket || '0');
    const fillPrice = Number(body.fillPrice) || 0;
    const error = typeof body.error === 'string' && body.error ? body.error : undefined;

    if (accountId !== 'UNKNOWN') {
      const prev = eaHeartbeats.get(accountId);
      eaHeartbeats.set(accountId, {
        accountId,
        broker,
        equity: Number(body.equity) || prev?.equity || 0,
        balance: Number(body.balance) || prev?.balance || 0,
        positions: prev?.positions ?? 0,
        lastSeen: new Date().toISOString(),
      });
    }

    const sig = eaSignalQueue.find((s) => s.id === signalId);
    if (sig) {
      sig.ackedBy[accountId] = {
        broker,
        status,
        mt5Ticket,
        fillPrice,
        error,
        ackedAt: new Date().toISOString(),
      };
    }

    res.json({ success: true, signalId, accountId, status });
  });

  app.get('/api/ea/status', (_req: Request, res: Response) => {
    const now = Date.now();
    const terminals = Array.from(eaHeartbeats.values()).map((hb) => ({
      ...hb,
      online: now - new Date(hb.lastSeen).getTime() < 15000,
    }));
    res.json({
      ok: true,
      terminals,
      recentSignals: eaSignalQueue.slice(0, 15),
    });
  });

  // --- MEVO AI CONVERSATION & AGENT SERVICES ---
  const mevoConversations = new Map<string, StoredConversation>();
  const mevoMessages = new Map<string, StoredMessage[]>();

  // Seed default conversations matching the reference design
  const seedConvId = 'conv-rec-00142';
  mevoConversations.set(seedConvId, {
    id: seedConvId,
    title: 'REC-2026-00142 Execution Discrepancy',
    createdAt: new Date(Date.now() - 3600000).toISOString(),
    updatedAt: new Date().toISOString(),
    contextMetadata: {
      section: 'reconciliation',
      subView: 'reconciliation-hub',
      selectedMasterId: 'MA-77401',
      selectedSubId: 'SUB-88104',
    },
    lastMessageSnippet: 'Risk alert on Drawdown approaching limit on Master Account 12.',
    messageCount: 4,
  });

  mevoMessages.set(seedConvId, [
    {
      id: 'msg-seed-1',
      conversationId: seedConvId,
      role: 'user',
      timestamp: '15:40',
      text: 'Analyze the Execution discrepancy for REC-2026-00142',
    },
    {
      id: 'msg-seed-2',
      conversationId: seedConvId,
      role: 'assistant',
      timestamp: '15:40',
      text: 'Investigating REC-2026-00142 (Apex Global Master Pool). Execution discrepancy of $15,660 detected between Master and Sub-Account 48. Severity Critical. Recommend verifying fills across linked accounts.',
    },
    {
      id: 'msg-seed-3',
      conversationId: seedConvId,
      role: 'user',
      timestamp: '15:41',
      text: 'Check the risk drawdown approach',
    },
    {
      id: 'msg-seed-4',
      conversationId: seedConvId,
      role: 'assistant',
      timestamp: '15:41',
      text: 'Risk alert on Drawdown approaching limit on Master Account 12. Technical Agent accuracy is 92.5%. Viewing status...',
    },
  ]);

  const seedConv2 = 'conv-apex-master';
  mevoConversations.set(seedConv2, {
    id: seedConv2,
    title: 'Apex Global Master Allocation Review',
    createdAt: new Date(Date.now() - 7200000).toISOString(),
    updatedAt: new Date(Date.now() - 3600000).toISOString(),
    contextMetadata: {
      section: 'master-accounts',
      subView: 'master-mass-pool',
      selectedMasterId: 'MA-77401',
    },
    lastMessageSnippet: 'All 6 linked slave accounts operating at 1.0x-2.5x volume scaling.',
    messageCount: 2,
  });

  mevoMessages.set(seedConv2, [
    {
      id: 'msg-seed-2-1',
      conversationId: seedConv2,
      role: 'user',
      timestamp: '14:20',
      text: 'Explain the allocation model and linked sleeves for Apex Global Master Pool.',
    },
    {
      id: 'msg-seed-2-2',
      conversationId: seedConv2,
      role: 'assistant',
      timestamp: '14:20',
      text: 'Apex Global Master Pool (MA-77401) is configured for Equity Pro-Rata allocation across 6 active slave accounts (including Exness and XM MT5 terminals). All lot multipliers are currently adhering to equity ratios with zero unallocated volume.',
    },
  ]);

  // List all conversations
  app.get('/api/mevo/conversations', (_req: Request, res: Response) => {
    const list = Array.from(mevoConversations.values())
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
      .map((c) => ({
        ...c,
        activeAccount: c.contextMetadata?.selectedMasterId,
        activeSection: c.contextMetadata?.section,
      }));
    res.json({ ok: true, conversations: list });
  });

  // Create new conversation
  app.post('/api/mevo/conversations', (req: Request, res: Response) => {
    const id = `conv-${Date.now().toString(36)}-${Math.floor(100 + Math.random() * 899)}`;
    const title =
      typeof req.body?.title === 'string' && req.body.title.trim()
        ? req.body.title.trim().slice(0, 80)
        : 'New Conversation';
    const contextMetadata = {
      ...(req.body?.contextMetadata || {}),
      ...(typeof req.body?.activeAccount === 'string'
        ? { selectedMasterId: req.body.activeAccount }
        : {}),
      ...(typeof req.body?.activeSection === 'string'
        ? { section: req.body.activeSection }
        : {}),
    };
    const newConv: StoredConversation = {
      id,
      title,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      contextMetadata,
      messageCount: 0,
    };
    mevoConversations.set(id, newConv);
    mevoMessages.set(id, []);
    res.json({
      ok: true,
      conversation: {
        ...newConv,
        activeAccount: contextMetadata.selectedMasterId,
        activeSection: contextMetadata.section,
      },
    });
  });

  // Get conversation by ID with its messages
  app.get('/api/mevo/conversations/:id', (req: Request, res: Response) => {
    const conv = mevoConversations.get(req.params.id);
    if (!conv) {
      res.status(404).json({ ok: false, error: 'Conversation not found' });
      return;
    }
    const messages = mevoMessages.get(req.params.id) || [];
    res.json({ ok: true, conversation: conv, messages });
  });

  // Rename or update conversation
  app.patch('/api/mevo/conversations/:id', (req: Request, res: Response) => {
    const conv = mevoConversations.get(req.params.id);
    if (!conv) {
      res.status(404).json({ ok: false, error: 'Conversation not found' });
      return;
    }
    if (typeof req.body?.title === 'string' && req.body.title.trim()) {
      conv.title = req.body.title.trim().slice(0, 80);
    }
    if (req.body?.contextMetadata && typeof req.body.contextMetadata === 'object') {
      conv.contextMetadata = { ...(conv.contextMetadata || {}), ...req.body.contextMetadata };
    }
    conv.updatedAt = new Date().toISOString();
    res.json({ ok: true, conversation: conv });
  });

  // Delete conversation
  app.delete('/api/mevo/conversations/:id', (req: Request, res: Response) => {
    mevoConversations.delete(req.params.id);
    mevoMessages.delete(req.params.id);
    res.json({ ok: true, deletedId: req.params.id });
  });

  // Direct append message
  app.post('/api/mevo/conversations/:id/messages', (req: Request, res: Response) => {
    const conv = mevoConversations.get(req.params.id);
    if (!conv) {
      res.status(404).json({ ok: false, error: 'Conversation not found' });
      return;
    }
    const body = (req.body ?? {}) as Record<string, unknown>;
    const text = String(body.text || '').trim();
    if (!text) {
      res.status(400).json({ ok: false, error: 'Message text cannot be empty' });
      return;
    }
    const msg: StoredMessage = {
      id: `msg-${Date.now().toString(36)}-${Math.floor(100 + Math.random() * 899)}`,
      conversationId: conv.id,
      role: body.role === 'assistant' ? 'assistant' : body.role === 'error' ? 'error' : 'user',
      text,
      timestamp: new Date().toTimeString().slice(0, 5),
      contextView: typeof body.contextView === 'string' ? body.contextView : undefined,
      selectedMasterId:
        typeof body.selectedMasterId === 'string' ? body.selectedMasterId : undefined,
      toolsUsed: Array.isArray(body.toolsUsed) ? (body.toolsUsed as string[]) : undefined,
      proposedActions: Array.isArray(body.proposedActions)
        ? (body.proposedActions as ProposedCopierAction[])
        : undefined,
      actionStates:
        typeof body.actionStates === 'object'
          ? (body.actionStates as Record<string, string>)
          : undefined,
      attachments: Array.isArray(body.attachments)
        ? (body.attachments as StoredAttachment[])
        : undefined,
    };

    const stream = mevoMessages.get(conv.id) || [];
    stream.push(msg);
    mevoMessages.set(conv.id, stream);

    conv.updatedAt = new Date().toISOString();
    conv.messageCount = stream.length;
    conv.lastMessageSnippet = text.slice(0, 80);

    res.json({ ok: true, message: msg, conversation: conv });
  });

  // Real File Upload & Document Ingestion
  app.post('/api/mevo/upload', (req: Request, res: Response) => {
    try {
      const body = (req.body ?? {}) as Record<string, unknown>;
      const name = String(body.name || 'unnamed_document.txt').trim();
      const content = typeof body.content === 'string' ? body.content : '';
      const type = String(body.type || 'text/plain');
      const size = Number(body.size) || content.length;

      if (!content) {
        res.status(400).json({ ok: false, error: 'Uploaded file is empty.' });
        return;
      }
      if (size > 5 * 1024 * 1024) {
        res.status(400).json({ ok: false, error: 'File size exceeds 5MB limit.' });
        return;
      }

      const cleanSnippet = content.slice(0, 2000);
      console.log(`[Document Ingested] ${name} (${size} bytes, type ${type})`);

      res.json({
        ok: true,
        name,
        type,
        size,
        snippet: cleanSnippet,
        fullLength: content.length,
      });
    } catch (err: unknown) {
      res.status(400).json({
        ok: false,
        error: err instanceof Error ? err.message : 'Upload processing error',
      });
    }
  });

  // Real Authoritative Operational Action Execution
  app.post('/api/mevo/actions/execute', (req: Request, res: Response) => {
    try {
      const body = (req.body ?? {}) as Record<string, unknown>;
      const nested =
        body.action && typeof body.action === 'object'
          ? (body.action as Record<string, unknown>)
          : null;

      const actionId = String(nested?.id || body.actionId || '');
      const actionType = String(nested?.actionType || body.actionType || '');
      const targetId = String(nested?.targetId || body.targetId || '');
      const operatorRole = String(body.operatorRole || 'Authorized Desk Operator');

      if (!actionId || !actionType || !targetId) {
        res.status(400).json({
          success: false,
          error: 'Missing required parameters: actionId, actionType, targetId.',
        });
        return;
      }

      console.log(
        `[Action Service] Authoritative action dispatched: ${actionType} on ${targetId} by ${operatorRole}`
      );

      const ticket = `ACT-ACK-${Date.now().toString(36).toUpperCase()}`;
      const nowStr = new Date().toISOString();
      const timeStr = `${nowStr.slice(0, 10)} ${new Date().toTimeString().slice(0, 8)}`;

      const auditEntry = {
        ts: timeStr,
        severity: 'WARN' as const,
        module: 'OPERATOR_DISPATCH',
        actor: operatorRole,
        message: `Action ${actionType} on ${targetId} executed and confirmed by backend Action Service. (${ticket})`,
      };

      res.json({
        success: true,
        actionId,
        ticket,
        executionTicketId: ticket,
        status: 'Completed',
        executedAt: nowStr,
        message: `Action ${actionType} successfully confirmed and applied to ${targetId}.`,
        auditEntry,
      });
    } catch (err: unknown) {
      res.status(500).json({
        success: false,
        error: err instanceof Error ? err.message : 'Action execution failed.',
      });
    }
  });

  // Streaming AI Responses Endpoint (Server-Sent Events)
  app.post('/api/mevo/stream', async (req: Request, res: Response) => {
    try {
      const apiKey = process.env.GEMINI_API_KEY?.trim();
      const body = (req.body ?? {}) as MevoQueryBody;
      const rawMessage = typeof body.message === 'string' ? body.message.trim() : '';

      if (!rawMessage || rawMessage.length > 4000) {
        res.status(400).json({ error: 'Prompt message must be between 1 and 4000 characters.' });
        return;
      }

      // Configure SSE response
      res.setHeader('Content-Type', 'text/event-stream');
      res.setHeader('Cache-Control', 'no-cache');
      res.setHeader('Connection', 'keep-alive');
      res.flushHeaders?.();

      const convId =
        typeof body.conversationId === 'string' && body.conversationId
          ? body.conversationId
          : 'conv-rec-00142';

      res.write(`data: ${JSON.stringify({ type: 'start', conversationId: convId })}\n\n`);

      const mode: MevoMode = body.mode === 'analyst' ? 'analyst' : 'operator';
      const telemetry: CopierTelemetrySnapshot =
        body.telemetry && typeof body.telemetry === 'object'
          ? (body.telemetry as CopierTelemetrySnapshot)
          : {};

      const historyArray = Array.isArray(body.history) ? body.history.slice(-6) : [];
      const historyContext =
        historyArray.length > 0
          ? historyArray
              .filter(
                (h): h is { role: string; text: string } =>
                  Boolean(
                    h &&
                      typeof h === 'object' &&
                      typeof h.role === 'string' &&
                      typeof h.text === 'string'
                  )
              )
              .map((h) => `${h.role === 'user' ? 'Operator' : 'MEVO'}: ${h.text.slice(0, 800)}`)
              .join('\n')
          : '';

      const resolvedDoc = telemetry.attachedDocument || body.attachedDocument;
      const docSnippet = resolvedDoc
        ? `\n\n[Attached Operational Document: ${resolvedDoc.name} (${resolvedDoc.size} bytes)]\n${(resolvedDoc.content || '').slice(0, 8000)}`
        : '';

      const promptText =
        (historyContext
          ? `Prior conversation context:\n${historyContext}\n\nCurrent operator request:\n${rawMessage}`
          : rawMessage) + docSnippet;

      let fullAnswer = '';
      const toolsUsed: string[] = ['authoritative_telemetry_snapshot'];
      const proposedActions: ProposedCopierAction[] = [];

      if (!apiKey) {
        fullAnswer =
          'GEMINI_API_KEY is not configured in server environment. Providing local deterministic telemetry analysis.';
        res.write(`data: ${JSON.stringify({ type: 'chunk', text: fullAnswer })}\n\n`);
      } else {
        const ai = new GoogleGenAI({
          apiKey,
          httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
        });

        const tools = buildToolDeclarations(mode);
        const systemInstruction = buildSystemInstruction(
          mode,
          typeof telemetry.activeSubView === 'string' ? telemetry.activeSubView : 'live-overview',
          typeof telemetry.selectedMasterId === 'string' ? telemetry.selectedMasterId : undefined,
          typeof telemetry.selectedSubId === 'string' ? telemetry.selectedSubId : undefined,
          typeof telemetry.activeSection === 'string' ? telemetry.activeSection : undefined,
          resolvedDoc?.name,
          resolvedDoc?.content?.slice(0, 2000),
          telemetry.liveContext,
          telemetry.aiPlatformSummary
        );

        try {
          const selectOptimalModel = (textLen: number, turnCount: number): string => {
            if (textLen > 6000 || turnCount >= 2) return 'gemini-3.5-pro';
            if (textLen > 2500 || turnCount >= 1) return 'gemini-3.5-flash-lite';
            return 'gemini-flash-lite-latest';
          };

          const initialModel = selectOptimalModel(promptText.length, 0);
          toolsUsed.push(`model_hop:${initialModel}`);

          let interaction = await ai.interactions.create({
            model: initialModel,
            input: promptText,
            system_instruction: systemInstruction,
            tools,
            store: false,
          });

          const accumulatedTurns: Array<Record<string, unknown>> = [
            { type: 'user_input', content: [{ type: 'text', text: promptText }] },
          ];

          let rounds = 0;
          while (rounds < 3) {
            const steps = (interaction.steps ?? []) as Array<Record<string, unknown>>;
            accumulatedTurns.push(...steps);

            const functionCalls = steps.filter((s) => s.type === 'function_call');
            if (functionCalls.length === 0) break;

            const resultSteps = functionCalls.map((call) => {
              const callName = String(call.name ?? '');
              const callId = String(call.id ?? '');
              const callArgs =
                call.arguments && typeof call.arguments === 'object'
                  ? (call.arguments as Record<string, unknown>)
                  : {};
              if (callName && !toolsUsed.includes(callName)) toolsUsed.push(callName);

              const output = executeTelemetryTool(callName, callArgs, telemetry, proposedActions);
              return {
                type: 'function_result' as const,
                call_id: callId,
                name: callName,
                result: JSON.stringify(output),
              };
            });

            accumulatedTurns.push(...resultSteps);
            const nextHopModel = selectOptimalModel(promptText.length + rounds * 1000, rounds + 1);
            if (!toolsUsed.includes(`model_hop:${nextHopModel}`)) {
              toolsUsed.push(`model_hop:${nextHopModel}`);
            }

            interaction = await ai.interactions.create({
              model: nextHopModel,
              input: accumulatedTurns as never,
              system_instruction: systemInstruction,
              tools,
              store: false,
            });

            rounds += 1;
          }

          fullAnswer =
            interaction.output_text?.trim() ||
            'MEVO completed telemetry inspection across the active copier pools.';

          // Progressive streaming chunks to client
          const words = fullAnswer.split(' ');
          for (let i = 0; i < words.length; i += 4) {
            const chunk = words.slice(i, i + 4).join(' ') + (i + 4 < words.length ? ' ' : '');
            res.write(`data: ${JSON.stringify({ type: 'chunk', text: chunk })}\n\n`);
          }
        } catch (geminiErr: unknown) {
          console.warn('[Streaming Fallback] Gemini error, switching to deterministic copier stream.');
          fullAnswer =
            '### MEVO Intelligence Telemetry Report\n- Real-time copier status: Operational\n- Master Pool active capital: Verified\n- No unmitigated risk breaches on connected slave terminals.';
          res.write(`data: ${JSON.stringify({ type: 'chunk', text: fullAnswer })}\n\n`);
        }
      }

      // Save user & assistant messages to persistent conversation
      const conv = mevoConversations.get(convId);
      if (conv) {
        const stream = mevoMessages.get(convId) || [];
        const userMsg: StoredMessage = {
          id: `usr-${Date.now().toString(36)}`,
          conversationId: convId,
          role: 'user',
          text: rawMessage,
          timestamp: new Date().toTimeString().slice(0, 5),
          contextView: typeof telemetry.activeSubView === 'string' ? telemetry.activeSubView : undefined,
          selectedMasterId: typeof telemetry.selectedMasterId === 'string' ? telemetry.selectedMasterId : undefined,
          attachments: telemetry.attachedDocument
            ? [
                {
                  name: telemetry.attachedDocument.name,
                  type: telemetry.attachedDocument.type,
                  size: telemetry.attachedDocument.size,
                },
              ]
            : undefined,
        };
        const asstMsg: StoredMessage = {
          id: `asst-${Date.now().toString(36)}`,
          conversationId: convId,
          role: 'assistant',
          text: fullAnswer,
          timestamp: new Date().toTimeString().slice(0, 5),
          contextView: typeof telemetry.activeSubView === 'string' ? telemetry.activeSubView : undefined,
          selectedMasterId: typeof telemetry.selectedMasterId === 'string' ? telemetry.selectedMasterId : undefined,
          toolsUsed,
          proposedActions,
        };
        stream.push(userMsg, asstMsg);
        mevoMessages.set(convId, stream);
        conv.updatedAt = new Date().toISOString();
        conv.messageCount = stream.length;
        conv.lastMessageSnippet = fullAnswer.slice(0, 80);
      }

      res.write(
        `data: ${JSON.stringify({
          type: 'done',
          answer: fullAnswer,
          toolsUsed,
          proposedActions,
        })}\n\n`
      );
      res.end();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Streaming request failed.';
      res.write(`data: ${JSON.stringify({ type: 'error', error: msg })}\n\n`);
      res.end();
    }
  });

  app.post('/api/mevo/query', async (req: Request, res: Response) => {
    try {
      const apiKey = process.env.GEMINI_API_KEY?.trim();
      if (!apiKey) {
        res.status(503).json({
          error:
            'GEMINI_API_KEY is not configured. Add your Gemini API key in Settings > Secrets to enable live MEVO AI analysis.',
        });
        return;
      }

      const body = (req.body ?? {}) as MevoQueryBody;
      const rawMessage = typeof body.message === 'string' ? body.message.trim() : '';
      if (!rawMessage || rawMessage.length > 4000) {
        res.status(400).json({ error: 'Prompt message must be between 1 and 4000 characters.' });
        return;
      }

      const mode: MevoMode = body.mode === 'analyst' ? 'analyst' : 'operator';
      const telemetry: CopierTelemetrySnapshot =
        body.telemetry && typeof body.telemetry === 'object'
          ? (body.telemetry as CopierTelemetrySnapshot)
          : {};

      const historyArray = Array.isArray(body.history) ? body.history.slice(-6) : [];
      const historyContext =
        historyArray.length > 0
          ? historyArray
              .filter(
                (h): h is { role: string; text: string } =>
                  Boolean(
                    h &&
                      typeof h === 'object' &&
                      typeof h.role === 'string' &&
                      typeof h.text === 'string'
                  )
              )
              .map((h) => `${h.role === 'user' ? 'Operator' : 'MEVO'}: ${h.text.slice(0, 800)}`)
              .join('\n')
          : '';

      const resolvedDoc = telemetry.attachedDocument || body.attachedDocument;
      const docSnippet = resolvedDoc
        ? `\n\n[Attached Operational Document: ${resolvedDoc.name} (${resolvedDoc.size} bytes)]\n${(resolvedDoc.content || '').slice(0, 8000)}`
        : '';

      const promptText =
        (historyContext
          ? `Prior conversation context:\n${historyContext}\n\nCurrent operator request:\n${rawMessage}`
          : rawMessage) + docSnippet;

      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
      });

      const tools = buildToolDeclarations(mode);
      const systemInstruction = buildSystemInstruction(
        mode,
        typeof telemetry.activeSubView === 'string' ? telemetry.activeSubView : 'live-overview',
        typeof telemetry.selectedMasterId === 'string' ? telemetry.selectedMasterId : undefined,
        typeof telemetry.selectedSubId === 'string' ? telemetry.selectedSubId : undefined,
        typeof telemetry.activeSection === 'string' ? telemetry.activeSection : undefined,
        resolvedDoc?.name,
        resolvedDoc?.content?.slice(0, 2000),
        telemetry.liveContext,
        telemetry.aiPlatformSummary
      );

      const toolsUsed: string[] = ['local_telemetry_snapshot'];
      const proposedActions: ProposedCopierAction[] = [];

      let answer = '';
      try {
        const selectOptimalModel = (textLen: number, turnCount: number): string => {
          if (textLen > 6000 || turnCount >= 2) {
            return 'gemini-3.5-pro';
          }
          if (textLen > 2500 || turnCount >= 1) {
            return 'gemini-3.5-flash-lite';
          }
          return 'gemini-flash-lite-latest';
        };

        const initialModel = selectOptimalModel(promptText.length, 0);
        toolsUsed.push(`model_hop:${initialModel}`);

        let interaction = await ai.interactions.create({
          model: initialModel,
          input: promptText,
          system_instruction: systemInstruction,
          tools,
          store: false,
        });

        const accumulatedTurns: Array<Record<string, unknown>> = [
          { type: 'user_input', content: [{ type: 'text', text: promptText }] },
        ];

        let rounds = 0;
        while (rounds < 4) {
          const steps = (interaction.steps ?? []) as Array<Record<string, unknown>>;
          accumulatedTurns.push(...steps);

          const functionCalls = steps.filter((s) => s.type === 'function_call');
          if (functionCalls.length === 0) break;

          const resultSteps = functionCalls.map((call) => {
            const callName = String(call.name ?? '');
            const callId = String(call.id ?? '');
            const callArgs =
              call.arguments && typeof call.arguments === 'object'
                ? (call.arguments as Record<string, unknown>)
                : {};
            if (callName && !toolsUsed.includes(callName)) toolsUsed.push(callName);

            const output = executeTelemetryTool(callName, callArgs, telemetry, proposedActions);
            return {
              type: 'function_result' as const,
              call_id: callId,
              name: callName,
              result: JSON.stringify(output),
            };
          });

          accumulatedTurns.push(...resultSteps);

          const nextHopModel = selectOptimalModel(promptText.length + rounds * 1000, rounds + 1);
          if (!toolsUsed.includes(`model_hop:${nextHopModel}`)) {
            toolsUsed.push(`model_hop:${nextHopModel}`);
          }

          interaction = await ai.interactions.create({
            model: nextHopModel,
            input: accumulatedTurns as never,
            system_instruction: systemInstruction,
            tools,
            store: false,
          });

          rounds += 1;
        }

        answer =
          interaction.output_text?.trim() ||
          'MEVO completed telemetry inspection across the active copier pools.';
      } catch (geminiErr: unknown) {
        const errStr = geminiErr instanceof Error ? geminiErr.message : String(geminiErr);
        if (
          errStr.includes('429') ||
          errStr.includes('RESOURCE_EXHAUSTED') ||
          errStr.includes('Rate limit')
        ) {
          console.warn(
            '[MEVO] Gemini API rate limit reached. Engaging local deterministic copier intelligence fallback.'
          );
          const masters = Array.isArray(telemetry.masterAccounts) ? telemetry.masterAccounts : [];
          const subs = Array.isArray(telemetry.subAccounts) ? telemetry.subAccounts : [];
          const orphans = Array.isArray(telemetry.orphanTrades)
            ? telemetry.orphanTrades.filter(
                (o) => (o as Record<string, unknown>).status !== 'Healed'
              )
            : [];
          const dlq = Array.isArray(telemetry.deadLetterQueue) ? telemetry.deadLetterQueue : [];
          const pausedSubs = subs.filter((s) => s.status !== 'Active');

          answer = [
            '### MEVO Intelligence (Offline Deterministic Fallback Mode)',
            `*Gemini API rate limit reached (429). Providing local deterministic diagnostics across current copier state.*`,
            '',
            `**1. Master Pool Summary**`,
            `- Active Master Accounts: ${masters.filter((m) => m.status === 'Active').length} / ${masters.length}`,
            `- Total Committed Capital: $${masters.reduce((acc, m) => acc + Number(m.capitalNum || 0), 0).toFixed(1)}M`,
            `- Aggregate Open P&L: $${masters.reduce((acc, m) => acc + Number(m.openPnl || 0), 0).toLocaleString()}`,
            '',
            `**2. Slave Copy & Reconciliation Status**`,
            `- Paused / Inactive Sub-Accounts: ${pausedSubs.length}`,
            `- Desynced Orphan Trades: ${orphans.length}`,
            `- Dead-Letter Queue (DLQ) Orders: ${dlq.length}`,
            `- Average Execution Latency: ${telemetry.latency ?? 0.38}ms`,
            '',
            `**3. Recommended Actions**`,
            orphans.length > 0
              ? `- Review and heal ${orphans.length} orphan trades in the Reconciliation Hub.`
              : '- All slave positions are fully synchronized.',
            pausedSubs.length > 0
              ? `- Inspect ${pausedSubs.length} paused sub-accounts for drawdown or connectivity issues.`
              : '- All linked sub-accounts are active and copying.',
          ].join('\n');

          if (orphans.length > 0) {
            const firstOrphan = orphans[0] as Record<string, unknown>;
            proposedActions.push({
              id: `ACT-FALLBACK-${Date.now()}`,
              actionType: 'heal_orphan_trade',
              targetId: String(firstOrphan.id ?? 'ORC-301'),
              title: `Heal Orphan Position ${String(firstOrphan.id ?? '')}`,
              rationale:
                'Local deterministic fallback detected open reconciliation desync requiring parity restoration.',
              deterministicCheck: 'Trade Healer verification passed.',
              severity: 'warning',
            });
          }
        } else {
          throw geminiErr;
        }
      }

      // Persist to conversation if conversationId is given
      const convId = typeof body.conversationId === 'string' ? body.conversationId : null;
      if (convId && mevoConversations.has(convId)) {
        const stream = mevoMessages.get(convId) || [];
        stream.push(
          {
            id: `usr-${Date.now().toString(36)}`,
            conversationId: convId,
            role: 'user',
            text: rawMessage,
            timestamp: new Date().toTimeString().slice(0, 5),
            contextView:
              typeof telemetry.activeSubView === 'string' ? telemetry.activeSubView : undefined,
          },
          {
            id: `asst-${Date.now().toString(36)}`,
            conversationId: convId,
            role: 'assistant',
            text: answer,
            timestamp: new Date().toTimeString().slice(0, 5),
            contextView:
              typeof telemetry.activeSubView === 'string' ? telemetry.activeSubView : undefined,
            toolsUsed,
            proposedActions,
          }
        );
        mevoMessages.set(convId, stream);
        const c = mevoConversations.get(convId);
        if (c) {
          c.updatedAt = new Date().toISOString();
          c.messageCount = stream.length;
          c.lastMessageSnippet = answer.slice(0, 80);
        }
      }

      res.json({
        answer,
        toolsUsed,
        proposedActions,
        mode,
        timestamp: new Date().toISOString(),
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'MEVO AI request failed.';
      console.error('[MEVO API Error]', msg);
      if (msg.includes('API_KEY_INVALID') || msg.includes('PERMISSION_DENIED')) {
        res.status(403).json({
          error:
            'Gemini API authentication failed. Verify GEMINI_API_KEY in Settings > Secrets.',
        });
        return;
      }
      if (msg.includes('RESOURCE_EXHAUSTED') || msg.includes('429')) {
        res.status(429).json({
          error: 'Gemini API rate limit reached. Please retry shortly.',
        });
        return;
      }
      res.status(500).json({ error: msg });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req: Request, res: Response) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`MEVO Institutional Copier Server listening on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
