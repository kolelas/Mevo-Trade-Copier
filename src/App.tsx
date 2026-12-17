/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import { InspectionDrawer, type InspectionTarget } from './components/InspectionDrawer';
import {
  MevoAssistantDrawer,
  type ProposedCopierAction,
} from './components/MevoAssistantDrawer';
import { Modals, type ActiveModal } from './components/Modals';
import type { MasterWorkspaceTab } from './components/MasterAccountWorkspace';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import type { GlobalSearchHit } from './utils/smartSearch';
import type { LiveChatContext } from './utils/mevoContextBriefing';
import {
  LiveExecutionFeedView,
  LiveOverviewView,
  PerformanceMetricsView,
  RiskAnalyticsView,
} from './components/views/DashboardViews';
import {
  LatencyMonitorView,
  OrderRoutingMatrixView,
  SlippageShortenersView,
  SymbolMappingTableView,
} from './components/views/ExecutionAndAllocationViews';
import {
  AllocationNodeView,
  ClientOnboardingView,
  DEFAULT_MASTER_DIRECTORY_PREFS,
  FixSessionsView,
  MasterMassPoolView,
  SignalFeedsView,
  type MasterDirectoryPrefs,
} from './components/views/MasterAccountViews';
import {
  ApiFixEndpointsView,
  ComplianceReportsView,
  FailoverRedundancyView,
  GlobalKillSwitchView,
  ProfitAttributionView,
  SlippageAnalyticsView,
  UserRolesView,
} from './components/views/ReportingAndSettingsViews';
import {
  DrawdownSwitchesView,
  DropCopyRulesView,
  HeartbeatMonitorView,
  LimitGuardsView,
  LiveAuditToolView,
  NewsBlackoutView,
  ReconciliationHubView,
} from './components/views/RiskAndReconciliationViews';
import {
  AllocationRulesView,
  ClientFeedsView,
  SubAccountSettingsView,
} from './components/views/SubAccountViews';
import { AiAgentPlatformWorkspace } from './components/aiPlatform/AiAgentPlatformWorkspace';
import {
  DEFAULT_AGENTS,
  DEFAULT_ANALYSIS_RUNS,
  DEFAULT_COPIER_REALTIME_METRICS,
  DEFAULT_ORCHESTRATOR_PIPELINES,
  DEFAULT_RECOMMENDATIONS,
} from './data/aiAgentPlatformDefaults';
import type {
  AgentConfig,
  AgentId,
  AnalysisRun,
  CopierRealtimeMetrics,
  OrchestratorPipeline,
  Recommendation,
} from './types/aiAgentPlatform';
import { NAV_SECTIONS, SYMBOL_CONFIGS, generateCandleSeries } from './data/defaults';
import { hydrateMasterAccount } from './data/masterWorkspaceData';
import type {
  AppState,
  AuditLog,
  CandleBar,
  ChartSymbol,
  ChartTimeframe,
  MasterAccount,
  OnboardingDraft,
  RiskControls,
  SectionId,
  SlippageShorteners,
  SubSettings,
  SubViewId,
  ToastMessage,
} from './types/copier';
import {
  copyTextToClipboard,
  loadState,
  resetSavedState,
  saveState,
  triggerCsvDownload,
} from './utils/storage';

function buildAuditEntry(
  severity: AuditLog['severity'],
  moduleName: string,
  actor: string,
  message: string
): AuditLog {
  const now = new Date();
  const ts = `${now.toISOString().slice(0, 10)} ${now.toTimeString().slice(0, 8)}`;
  return { ts, severity, module: moduleName, actor, message };
}

export default function App() {
  const [state, setState] = useState<AppState>(() => loadState());
  const [candles, setCandles] = useState<CandleBar[]>(() =>
    generateCandleSeries(loadState().chartSymbol)
  );
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [modal, setModal] = useState<ActiveModal>(null);
  const [inspectTarget, setInspectTarget] = useState<InspectionTarget>(null);
  const [mevoOpen, setMevoOpen] = useState(false);
  const [mevoMinimized, setMevoMinimized] = useState(false);
  const [selectedAiAgentId, setSelectedAiAgentId] = useState<AgentId>('execution');
  const [inspectedRecommendation, setInspectedRecommendation] = useState<Recommendation | null>(
    null
  );
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [selectedMasterWorkspaceId, setSelectedMasterWorkspaceId] = useState<string | null>(null);
  const [requestedWorkspaceTab, setRequestedWorkspaceTab] = useState<
    MasterWorkspaceTab | undefined
  >(undefined);
  const [requestedWorkspaceTicket, setRequestedWorkspaceTicket] = useState<string | undefined>(
    undefined
  );
  const [masterDirPrefs, setMasterDirPrefs] = useState<MasterDirectoryPrefs>(
    DEFAULT_MASTER_DIRECTORY_PREFS
  );
  const [masterDirScrollY, setMasterDirScrollY] = useState<number | null>(null);
  const [restoreDirScrollY, setRestoreDirScrollY] = useState<number | null>(null);

  // MEVO AI Agent Platform State
  const [aiAgents, setAiAgents] = useState<AgentConfig[]>(DEFAULT_AGENTS);
  const [aiRecommendations, setAiRecommendations] = useState<Recommendation[]>(DEFAULT_RECOMMENDATIONS);
  const [aiAnalysisRuns, setAiAnalysisRuns] = useState<AnalysisRun[]>(DEFAULT_ANALYSIS_RUNS);
  const [aiPipelines, setAiPipelines] = useState<OrchestratorPipeline[]>(DEFAULT_ORCHESTRATOR_PIPELINES);
  const [copierMetrics, setCopierMetrics] = useState<CopierRealtimeMetrics>(DEFAULT_COPIER_REALTIME_METRICS);

  const handleUpdateAgentConfig = useCallback((id: AgentId, patch: Partial<AgentConfig>) => {
    setAiAgents((prev) => prev.map((a) => (a.id === id ? { ...a, ...patch } : a)));
  }, []);

  const handleAddAnalysisRun = useCallback((run: AnalysisRun) => {
    setAiAnalysisRuns((prev) => [run, ...prev]);
  }, []);

  const handleTriggerPipeline = useCallback((pipelineId: string) => {
    setAiPipelines((prev) =>
      prev.map((p) =>
        p.id === pipelineId
          ? {
              ...p,
              status: 'Completed',
              lastRun: 'Just now',
              runCount: p.runCount + 1,
              steps: p.steps.map((s) => ({ ...s, status: 'Completed' })),
            }
          : p
      )
    );
  }, []);

  const handleApproveRecommendation = useCallback((rec: Recommendation) => {
    setAiRecommendations((prev) =>
      prev.map((r) => (r.id === rec.id ? { ...r, workflowState: 'Executed' } : r))
    );
  }, []);

  const openMevoChat = useCallback(() => {
    setMevoMinimized(false);
    setMevoOpen(true);
  }, []);

  useEffect(() => {
    const onShortcut = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'j') {
        e.preventDefault();
        if (mevoOpen && mevoMinimized) {
          setMevoMinimized(false);
        } else {
          setMevoOpen((o) => {
            const next = !o;
            if (next) setMevoMinimized(false);
            return next;
          });
        }
      }
    };
    window.addEventListener('keydown', onShortcut);
    return () => window.removeEventListener('keydown', onShortcut);
  }, [mevoOpen, mevoMinimized]);

  const showToast = useCallback((message: string, type: ToastMessage['type'] = 'info') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3400);
  }, []);

  const updateState = useCallback((updater: (prev: AppState) => AppState) => {
    setState((prev) => {
      const next = updater(prev);
      saveState(next);
      return next;
    });
  }, []);

  // Live 2-second simulation loop
  useEffect(() => {
    const timer = setInterval(() => {
      setState((prev) => {
        if (!prev.globalCopying || prev.emergencyHalted) return prev;

        const nextLatency = +(0.34 + Math.random() * 0.08).toFixed(2);
        const nextCpu = Math.min(48, Math.max(24, prev.cpu + Math.floor(Math.random() * 5) - 2));

        let nextExecutions = prev.liveExecutions;
        if (
          prev.activeSubView === 'live-execution-feed' &&
          prev.feedStreaming &&
          prev.masterAccounts.length > 0
        ) {
          const syms = ['XAUUSD', 'EURUSD', 'US100', 'BTCUSD'];
          const sym = syms[Math.floor(Math.random() * syms.length)];
          const m =
            prev.masterAccounts[Math.floor(Math.random() * prev.masterAccounts.length)];
          const side: 'BUY' | 'SELL' = Math.random() > 0.5 ? 'BUY' : 'SELL';
          const lots = (2 + Math.random() * 18).toFixed(2);
          const now = new Date();
          nextExecutions = [
            {
              time: now.toISOString().split('T')[1].slice(0, 12),
              master: m.id,
              symbol: sym,
              side,
              masterLots: lots,
              slavesFilled: `${m.linkedSubs}/${m.linkedSubs}`,
              latency: `${nextLatency.toFixed(2)}ms`,
              slippage: `${Math.random() > 0.35 ? '-' : '+'}${(Math.random() * 0.14).toFixed(2)} bps`,
            },
            ...prev.liveExecutions.slice(0, 24),
          ];
        }

        return {
          ...prev,
          latency: nextLatency,
          cpu: nextCpu,
          liveExecutions: nextExecutions,
        };
      });
    }, 2000);

    return () => clearInterval(timer);
  }, []);

  // Synchronized candle tick effect tied to active status & chartSymbol
  useEffect(() => {
    if (!state.globalCopying || state.emergencyHalted) return;
    const ticker = setInterval(() => {
      const cfg = SYMBOL_CONFIGS[state.chartSymbol] || SYMBOL_CONFIGS.XAUUSD;
      setCandles((prev) => {
        if (prev.length === 0) return prev;
        const copy = [...prev];
        const last = { ...copy[copy.length - 1] };
        const delta = (Math.random() - 0.49) * (cfg.step * 0.14);
        last.close = +(last.close + delta).toFixed(cfg.digits);
        last.high = Math.max(last.high, last.close);
        last.low = Math.min(last.low, last.close);
        last.volume = Math.min(195, Math.max(28, last.volume + Math.floor(Math.random() * 11) - 5));
        copy[copy.length - 1] = last;
        return copy;
      });
    }, 2000);
    return () => clearInterval(ticker);
  }, [state.chartSymbol, state.globalCopying, state.emergencyHalted]);

  const filteredMasters = useMemo(() => {
    const q = state.searchQuery.toLowerCase();
    return state.masterAccounts.filter((m) => {
      const matchesSearch =
        !q ||
        m.id.toLowerCase().includes(q) ||
        m.name.toLowerCase().includes(q) ||
        m.entity.toLowerCase().includes(q) ||
        m.lp.toLowerCase().includes(q);
      const matchesStatus = state.filters.status === 'All' || m.status === state.filters.status;
      const matchesRegion = state.filters.region === 'All' || m.region === state.filters.region;
      const matchesRisk =
        state.filters.riskTier === 'All' || m.riskTier === state.filters.riskTier;
      return matchesSearch && matchesStatus && matchesRegion && matchesRisk;
    });
  }, [state.masterAccounts, state.searchQuery, state.filters]);

  const liveContext = useMemo<LiveChatContext>(() => {
    const sec = NAV_SECTIONS.find((s) => s.id === state.activeSection);
    const sub = sec?.items.find((i) => i.id === state.activeSubView);
    const moduleLabel = sec?.label ?? state.activeSection;
    const subViewLabel = sub?.label ?? state.activeSubView;

    if (inspectedRecommendation) {
      return {
        key: `${state.activeSection}:${state.activeSubView}:rec:${inspectedRecommendation.id}`,
        moduleId: state.activeSection,
        moduleLabel,
        subViewId: state.activeSubView,
        subViewLabel,
        focusType: 'recommendation',
        focusId: inspectedRecommendation.id,
        focusTitle: inspectedRecommendation.id,
      };
    }

    if (
      state.activeSection === 'ai-agent-platform' &&
      (state.activeSubView === 'ai-control' || state.activeSubView === 'ai-chat')
    ) {
      const focusedAgent = aiAgents.find((a) => a.id === selectedAiAgentId);
      return {
        key: `${state.activeSection}:${state.activeSubView}:agent:${selectedAiAgentId}`,
        moduleId: state.activeSection,
        moduleLabel,
        subViewId: state.activeSubView,
        subViewLabel,
        focusType: 'agent',
        focusId: selectedAiAgentId,
        focusTitle: focusedAgent?.name ?? selectedAiAgentId,
      };
    }

    if (selectedMasterWorkspaceId) {
      const master = state.masterAccounts.find((m) => m.id === selectedMasterWorkspaceId);
      return {
        key: `${state.activeSection}:${state.activeSubView}:master:${selectedMasterWorkspaceId}`,
        moduleId: state.activeSection,
        moduleLabel,
        subViewId: state.activeSubView,
        subViewLabel,
        focusType: 'master',
        focusId: selectedMasterWorkspaceId,
        focusTitle: master ? `${master.id} (${master.name})` : selectedMasterWorkspaceId,
      };
    }

    if (inspectTarget) {
      const inspectId =
        'id' in inspectTarget
          ? String(inspectTarget.id)
          : 'tradeId' in inspectTarget
            ? inspectTarget.tradeId
            : 'key' in inspectTarget
              ? inspectTarget.key
              : inspectTarget.type;
      return {
        key: `${state.activeSection}:${state.activeSubView}:inspect:${inspectTarget.type}:${inspectId}`,
        moduleId: state.activeSection,
        moduleLabel,
        subViewId: state.activeSubView,
        subViewLabel,
        focusType: 'inspect',
        focusId: inspectId,
        focusTitle: `${inspectTarget.type}: ${inspectId}`,
      };
    }

    return {
      key: `${state.activeSection}:${state.activeSubView}`,
      moduleId: state.activeSection,
      moduleLabel,
      subViewId: state.activeSubView,
      subViewLabel,
      focusType: state.activeSection === 'ai-agent-platform' ? 'ai-tab' : 'module',
      focusTitle: subViewLabel,
    };
  }, [
    state.activeSection,
    state.activeSubView,
    state.masterAccounts,
    inspectedRecommendation,
    selectedAiAgentId,
    aiAgents,
    selectedMasterWorkspaceId,
    inspectTarget,
  ]);

  const handleToggleGroup = (sectionId: SectionId) => {
    updateState((prev) => {
      const nextExpanded = !prev.expandedGroups[sectionId];
      const sec = NAV_SECTIONS.find((s) => s.id === sectionId);
      const shouldSwitch = nextExpanded && sec && prev.activeSection !== sectionId;
      return {
        ...prev,
        expandedGroups: { ...prev.expandedGroups, [sectionId]: nextExpanded },
        activeSection: shouldSwitch ? sectionId : prev.activeSection,
        activeSubView: shouldSwitch && sec ? sec.items[0].id : prev.activeSubView,
      };
    });
  };

  const handleSelectSubView = (sectionId: SectionId, subViewId: SubViewId) => {
    setSelectedMasterWorkspaceId(null);
    setRequestedWorkspaceTab(undefined);
    setRequestedWorkspaceTicket(undefined);
    setInspectedRecommendation(null);
    updateState((prev) => ({
      ...prev,
      activeSection: sectionId,
      activeSubView: subViewId,
      expandedGroups: { ...prev.expandedGroups, [sectionId]: true },
    }));
    setMobileSidebarOpen(false);
  };

  const handleOpenMasterWorkspace = (
    masterId: string,
    captureScrollY?: number,
    tab: MasterWorkspaceTab = 'overview',
    ticket?: string
  ) => {
    if (typeof captureScrollY === 'number') {
      setMasterDirScrollY(captureScrollY);
    }
    setInspectedRecommendation(null);
    setRequestedWorkspaceTab(tab);
    setRequestedWorkspaceTicket(ticket);
    setSelectedMasterWorkspaceId(masterId);
    updateState((prev) => ({
      ...prev,
      activeSection: 'master-accounts',
      activeSubView: 'master-mass-pool',
      expandedGroups: { ...prev.expandedGroups, 'master-accounts': true },
    }));
    setMobileSidebarOpen(false);
    requestAnimationFrame(() => window.scrollTo({ top: 0, behavior: 'auto' }));
  };

  const handleSelectWorkspaceFromDirectory = (id: string | null, captureScrollY?: number) => {
    if (id) {
      if (typeof captureScrollY === 'number') {
        setMasterDirScrollY(captureScrollY);
      }
      setRequestedWorkspaceTab('overview');
      setRequestedWorkspaceTicket(undefined);
      setSelectedMasterWorkspaceId(id);
      requestAnimationFrame(() => window.scrollTo({ top: 0, behavior: 'auto' }));
    } else {
      setSelectedMasterWorkspaceId(null);
      setRequestedWorkspaceTab(undefined);
      setRequestedWorkspaceTicket(undefined);
      setRestoreDirScrollY(masterDirScrollY);
    }
  };

  const handleSelectGlobalSearchHit = (hit: GlobalSearchHit) => {
    const { action } = hit;
    switch (action.type) {
      case 'master-workspace':
        handleOpenMasterWorkspace(action.masterId, undefined, 'overview');
        break;
      case 'master-order':
        handleOpenMasterWorkspace(action.masterId, undefined, 'positions');
        showToast(`Opened ${action.masterId} terminal for order ${action.orderId}.`, 'info');
        break;
      case 'master-position':
        handleOpenMasterWorkspace(action.masterId, undefined, 'positions', action.ticket);
        showToast(`Focused position ${action.ticket} on ${action.masterId}.`, 'info');
        break;
      case 'inspect-sub':
        setInspectTarget({ type: 'sub-account', id: action.subId });
        break;
      case 'inspect-fix':
        setInspectTarget({ type: 'fix-session', id: action.fixId });
        break;
      case 'inspect-symbol':
        setInspectTarget({ type: 'symbol-mapping', id: action.symbolId });
        break;
      case 'inspect-node':
        setInspectTarget({ type: 'compute-node', id: action.nodeId });
        break;
      case 'inspect-orphan':
        setInspectTarget({ type: 'reconciliation-delta', id: action.orphanId });
        break;
      case 'inspect-feed':
        setInspectTarget({ type: 'signal-feed', id: action.feedId });
        break;
      case 'inspect-report':
        setInspectTarget({ type: 'report', id: action.reportId });
        break;
      case 'inspect-user':
        setInspectTarget({ type: 'user', id: action.userId });
        break;
      case 'inspect-trade':
        setInspectTarget({ type: 'analytics-trade', tradeId: action.tradeId });
        break;
      case 'navigate-module':
        handleSelectSubView(action.section as SectionId, action.subView as SubViewId);
        break;
    }
  };

  const handleToggleMasterExecution = () => {
    if (state.emergencyHalted) {
      showToast('System is HALTED. Click "Re-Arm Execution Engine" first.', 'error');
      return;
    }
    const nextActive = !state.globalCopying;
    updateState((prev) => ({
      ...prev,
      globalCopying: nextActive,
      auditLogs: [
        buildAuditEntry(
          nextActive ? 'INFO' : 'WARN',
          'EXECUTION',
          'ADMIN_DESK',
          nextActive
            ? 'Global Master Execution Switch set to ACTIVE.'
            : 'Global Master Execution Switch set to PAUSED.'
        ),
        ...prev.auditLogs,
      ].slice(0, 50),
    }));
    showToast(
      nextActive
        ? 'Global Trade Copying ACTIVATED across all FIX & MT5 nodes.'
        : 'Global Trade Copying PAUSED. New signals held in queue.',
      nextActive ? 'success' : 'warning'
    );
  };

  const handleExecuteEmergencyFlatten = () => {
    updateState((prev) => ({
      ...prev,
      emergencyHalted: true,
      globalCopying: false,
      masterAccounts: prev.masterAccounts.map((m) => ({
        ...m,
        status: 'Halted',
        netLots: 0,
        openPnl: 0,
      })),
      subAccounts: prev.subAccounts.map((s) => ({
        ...s,
        status: 'Halted',
        openLots: 0,
      })),
      auditLogs: [
        buildAuditEntry(
          'ERROR',
          'KILL_SWITCH',
          'GLOBAL_FLATTEN',
          'GLOBAL EMERGENCY FLATTEN executed. All positions closed & routing halted.'
        ),
        ...prev.auditLogs,
      ].slice(0, 50),
    }));
    setModal(null);
    showToast('EMERGENCY FLATTEN EXECUTED: All positions flattened & routes halted.', 'error');
  };

  const handleRearmSystem = () => {
    updateState((prev) => ({
      ...prev,
      emergencyHalted: false,
      globalCopying: true,
      masterAccounts: prev.masterAccounts.map((m) => ({ ...m, status: 'Active' })),
      subAccounts: prev.subAccounts.map((s) => ({ ...s, status: 'Active' })),
      auditLogs: [
        buildAuditEntry(
          'INFO',
          'KILL_SWITCH',
          'ADMIN_DESK',
          'Execution Engine re-armed. All FIX & MT5 routes restored.'
        ),
        ...prev.auditLogs,
      ].slice(0, 50),
    }));
    showToast('Execution Engine re-armed. FIX routing nodes back online.', 'success');
  };

  const handleResetDemo = () => {
    const fresh = resetSavedState();
    setState(fresh);
    setCandles(generateCandleSeries(fresh.chartSymbol));
    setModal(null);
    showToast('Demo state restored to institutional defaults.', 'success');
  };

  const handleChangeChartSymbol = (sym: ChartSymbol) => {
    updateState((prev) => ({ ...prev, chartSymbol: sym }));
    setCandles(generateCandleSeries(sym));
  };

  const handleChangeChartTimeframe = (tf: ChartTimeframe) => {
    updateState((prev) => ({ ...prev, chartTimeframe: tf }));
    setCandles(generateCandleSeries(state.chartSymbol));
  };

  const handleExportMasterCSV = () => {
    const headers = [
      'Account ID',
      'Master Account Name',
      'Client Entity',
      'Linked Subs',
      'Allocated Capital ($M)',
      'Risk Limit ($M)',
      'Daily Vol ($M)',
      'Status',
      'Region',
      'Risk Tier',
    ];
    const rows = filteredMasters.map((m) =>
      [
        m.id,
        `"${m.name}"`,
        `"${m.entity}"`,
        m.linkedSubs,
        m.capitalNum,
        m.riskLimitNum,
        m.dailyVolNum,
        m.status,
        m.region,
        m.riskTier,
      ].join(',')
    );
    triggerCsvDownload(
      `mevo-trade-copier-master-accounts-${new Date().toISOString().slice(0, 10)}.csv`,
      [headers.join(','), ...rows].join('\n')
    );
    showToast('Exported Master Accounts CSV.', 'success');
  };

  const handleDownloadComplianceReport = (slug: string) => {
    const headers = [
      'Report Timestamp',
      'Pool ID',
      'Pool Name',
      'Allocated ($M)',
      'Linked Subs',
      'Net Slippage (bps)',
      'Audit Status',
    ];
    const rows = state.masterAccounts.map((m) =>
      [
        new Date().toISOString(),
        m.id,
        `"${m.name}"`,
        m.capitalNum,
        m.linkedSubs,
        '-0.12',
        'VERIFIED',
      ].join(',')
    );
    triggerCsvDownload(
      `${slug}-${new Date().toISOString().slice(0, 10)}.csv`,
      [headers.join(','), ...rows].join('\n')
    );
    showToast(`Downloaded ${slug}.csv`, 'success');
  };

  const handleExportAuditLogsCSV = () => {
    const headers = ['Timestamp', 'Severity', 'Module', 'Actor', 'Message'];
    const rows = state.auditLogs.map((l) =>
      [l.ts, l.severity, l.module, l.actor, `"${l.message.replace(/"/g, '""')}"`].join(',')
    );
    triggerCsvDownload(
      `mevo-trade-copier-audit-trail-${new Date().toISOString().slice(0, 10)}.csv`,
      [headers.join(','), ...rows].join('\n')
    );
    showToast('Exported Immutable Audit Trail CSV.', 'success');
  };

  const handleToggleMasterStatus = (id: string) => {
    if (state.emergencyHalted) {
      showToast('System HALTED. Re-arm engine first.', 'error');
      return;
    }
    const target = state.masterAccounts.find((m) => m.id === id);
    if (!target) return;
    const nextStatus = target.status === 'Active' ? 'Paused' : 'Active';
    updateState((prev) => ({
      ...prev,
      masterAccounts: prev.masterAccounts.map((m) =>
        m.id === id ? { ...m, status: nextStatus } : m
      ),
      auditLogs: [
        buildAuditEntry('INFO', 'MASTER_POOL', id, `Pool status changed to ${nextStatus}.`),
        ...prev.auditLogs,
      ].slice(0, 50),
    }));
    showToast(`${id} set to ${nextStatus}.`, nextStatus === 'Active' ? 'success' : 'warning');
  };

  const handleUpdateMasterCapital = (id: string, val: number) => {
    updateState((prev) => ({
      ...prev,
      masterAccounts: prev.masterAccounts.map((m) =>
        m.id === id ? { ...m, capitalNum: val } : m
      ),
    }));
  };

  const handleUpdateMasterAccount = (
    id: string,
    updater: (prev: MasterAccount) => MasterAccount
  ) => {
    updateState((prev) => ({
      ...prev,
      masterAccounts: prev.masterAccounts.map((m) => (m.id === id ? updater(m) : m)),
      auditLogs: [
        buildAuditEntry(
          'INFO',
          'MASTER_POOL',
          id,
          `Saved workspace policy / configuration update for ${id}.`
        ),
        ...prev.auditLogs,
      ].slice(0, 50),
    }));
  };

  const handleUpdateSubAllocation = (
    subId: string,
    patch: { mode: string; multiplier: string; exposureLimitM?: number; riskLimitPct?: number }
  ) => {
    updateState((prev) => ({
      ...prev,
      subAccounts: prev.subAccounts.map((s) => (s.id === subId ? { ...s, ...patch } : s)),
      auditLogs: [
        buildAuditEntry(
          'INFO',
          'ALLOCATION',
          subId,
          `Updated ${subId} allocation (${patch.mode}, ${patch.multiplier}).`
        ),
        ...prev.auditLogs,
      ].slice(0, 50),
    }));
  };

  const handleDeleteMaster = (id: string) => {
    const m = state.masterAccounts.find((x) => x.id === id);
    if (!m) return;
    updateState((prev) => ({
      ...prev,
      masterAccounts: prev.masterAccounts.filter((x) => x.id !== id),
      auditLogs: [
        buildAuditEntry(
          'WARN',
          'MASTER_POOL',
          id,
          `Master Pool ${m.name} detached and deleted.`
        ),
        ...prev.auditLogs,
      ].slice(0, 50),
    }));
    showToast(`Deleted Master Pool ${id}.`, 'warning');
  };

  const handleInjectExecution = () => {
    if (state.masterAccounts.length === 0) {
      showToast('Create at least one Master Pool first.', 'warning');
      return;
    }
    const syms = ['XAUUSD', 'EURUSD', 'US100', 'BTCUSD'];
    const sym = syms[Math.floor(Math.random() * syms.length)];
    const m = state.masterAccounts[Math.floor(Math.random() * state.masterAccounts.length)];
    const side: 'BUY' | 'SELL' = Math.random() > 0.5 ? 'BUY' : 'SELL';
    const lots = (5 + Math.random() * 25).toFixed(2);
    const lat = `${(0.31 + Math.random() * 0.12).toFixed(2)}ms`;
    const slip = `${Math.random() > 0.35 ? '-' : '+'}${(Math.random() * 0.15).toFixed(2)} bps`;
    const time = new Date().toISOString().split('T')[1].slice(0, 12);
    updateState((prev) => ({
      ...prev,
      liveExecutions: [
        {
          time,
          master: m.id,
          symbol: sym,
          side,
          masterLots: lots,
          slavesFilled: `${m.linkedSubs}/${m.linkedSubs}`,
          latency: lat,
          slippage: slip,
        },
        ...prev.liveExecutions.slice(0, 29),
      ],
    }));
    showToast(`Executed ${side} ${lots} ${sym} across ${m.linkedSubs} subs in ${lat}`, 'success');
  };

  const handleTestFixPing = (id: string) => {
    const rtt = +(0.27 + Math.random() * 0.14).toFixed(2);
    updateState((prev) => ({
      ...prev,
      fixSessions: prev.fixSessions.map((s) =>
        s.id === id ? { ...s, latencyMs: rtt, status: 'Connected' } : s
      ),
    }));
    showToast(`FIX TestRequest (35=1) → Heartbeat (35=0) RTT: ${rtt}ms`, 'success');
  };

  const handleToggleFixSession = (id: string) => {
    const cur = state.fixSessions.find((s) => s.id === id);
    if (!cur) return;
    const nextStatus = cur.status === 'Connected' ? 'Disconnected' : 'Connected';
    updateState((prev) => ({
      ...prev,
      fixSessions: prev.fixSessions.map((s) =>
        s.id === id
          ? {
              ...s,
              status: nextStatus,
              latencyMs: nextStatus === 'Connected' ? 0.36 : s.latencyMs,
            }
          : s
      ),
    }));
    showToast(
      `${cur.name} is now ${nextStatus}.`,
      nextStatus === 'Connected' ? 'success' : 'warning'
    );
  };

  const handleToggleSignalFeed = (id: string) => {
    updateState((prev) => ({
      ...prev,
      signalFeeds: prev.signalFeeds.map((f) =>
        f.id === id ? { ...f, active: !f.active } : f
      ),
    }));
  };

  const handleUpdateNodeWeight = (id: string, weight: number) => {
    updateState((prev) => ({
      ...prev,
      nodes: prev.nodes.map((n) => (n.id === id ? { ...n, weight } : n)),
    }));
  };

  const handleUpdateSubMode = (id: string, mode: string) => {
    updateState((prev) => ({
      ...prev,
      subAccounts: prev.subAccounts.map((s) => (s.id === id ? { ...s, mode } : s)),
    }));
    showToast(`Updated ${id} allocation model to ${mode}.`, 'info');
  };

  const handleToggleSubStatus = (id: string) => {
    updateState((prev) => ({
      ...prev,
      subAccounts: prev.subAccounts.map((s) =>
        s.id === id ? { ...s, status: s.status === 'Paused' ? 'Active' : 'Paused' } : s
      ),
    }));
  };

  const handleDeleteSubAccount = (id: string) => {
    updateState((prev) => ({
      ...prev,
      subAccounts: prev.subAccounts.filter((s) => s.id !== id),
    }));
    showToast(`Removed sub-account ${id}.`, 'warning');
  };

  const handleSimulateDdBreach = (subId: string) => {
    const breachedVal = +(state.riskControls.dailyEquityDdCap + 0.3).toFixed(1);
    updateState((prev) => ({
      ...prev,
      subAccounts: prev.subAccounts.map((s) =>
        s.id === subId ? { ...s, dailyDd: breachedVal, openLots: 0, status: 'Paused' } : s
      ),
      auditLogs: [
        buildAuditEntry(
          'ERROR',
          'DD_KILLSWITCH',
          subId,
          `BREACH TRIGGERED on ${subId}: Daily DD ${breachedVal}% exceeded cap. Positions flattened & copier detached.`
        ),
        ...prev.auditLogs,
      ].slice(0, 50),
    }));
    showToast(`DD KILL-SWITCH TRIGGERED on ${subId}: Flattened & paused!`, 'error');
  };

  const handleRetryDlq = (id: string) => {
    const d = state.deadLetterQueue.find((x) => x.id === id);
    if (!d) return;
    updateState((prev) => ({
      ...prev,
      deadLetterQueue: prev.deadLetterQueue.filter((x) => x.id !== id),
      auditLogs: [
        buildAuditEntry(
          'INFO',
          'EXECUTION',
          d.subId,
          `Manual DLQ retry succeeded for ${d.id} (${d.side} ${d.lots} ${d.symbol}).`
        ),
        ...prev.auditLogs,
      ].slice(0, 50),
    }));
    showToast(`Retried & filled ${d.id} on ${d.subId}.`, 'success');
  };

  const handleDismissDlq = (id: string) => {
    updateState((prev) => ({
      ...prev,
      deadLetterQueue: prev.deadLetterQueue.filter((x) => x.id !== id),
    }));
  };

  const handleToggleSymbolMapping = (id: number) => {
    updateState((prev) => ({
      ...prev,
      symbolMappings: prev.symbolMappings.map((m) =>
        m.id === id ? { ...m, active: !m.active } : m
      ),
    }));
  };

  const handleDeleteNewsBlackout = (id: string) => {
    updateState((prev) => ({
      ...prev,
      newsBlackouts: prev.newsBlackouts.filter((n) => n.id !== id),
    }));
  };

  const handleHealSingleOrphan = (id: string) => {
    const o = state.orphanTrades.find((x) => x.id === id);
    if (!o) return;
    updateState((prev) => ({
      ...prev,
      orphanTrades: prev.orphanTrades.map((x) =>
        x.id === id ? { ...x, status: 'Healed' } : x
      ),
      auditLogs: [
        buildAuditEntry(
          'INFO',
          'TRADE_HEALER',
          o.subAccount,
          `Healed delta ${o.id} (${o.side} ${o.lots} ${o.symbol}). Position parity restored.`
        ),
        ...prev.auditLogs,
      ].slice(0, 50),
    }));
    showToast(`Healed ${o.id} on ${o.subAccount}.`, 'success');
  };

  const handleExecuteMevoAction = (action: ProposedCopierAction): boolean => {
    switch (action.actionType) {
      case 'pause_sub_account':
      case 'resume_sub_account': {
        const sub = state.subAccounts.find((s) => s.id === action.targetId);
        if (!sub) {
          showToast(`Sub-account ${action.targetId} not found.`, 'error');
          return false;
        }
        const nextStatus = action.actionType === 'pause_sub_account' ? 'Paused' : 'Active';
        if (
          nextStatus === 'Active' &&
          sub.dailyDd >= state.riskControls.dailyEquityDdCap
        ) {
          showToast(
            `Deterministic Risk Engine blocked resume on ${sub.id}: Daily DD (${sub.dailyDd}%) exceeds hard cap (${state.riskControls.dailyEquityDdCap}%).`,
            'error'
          );
          return false;
        }
        updateState((prev) => ({
          ...prev,
          subAccounts: prev.subAccounts.map((s) =>
            s.id === sub.id ? { ...s, status: nextStatus } : s
          ),
          auditLogs: [
            buildAuditEntry(
              'INFO',
              'MEVO_AI_APPROVED',
              sub.id,
              `Operator confirmed MEVO proposal: Set ${sub.id} status to ${nextStatus}.`
            ),
            ...prev.auditLogs,
          ].slice(0, 50),
        }));
        showToast(`${sub.id} set to ${nextStatus} (approved via MEVO).`, 'success');
        return true;
      }

      case 'pause_master_pool':
      case 'resume_master_pool': {
        const master = state.masterAccounts.find((m) => m.id === action.targetId);
        if (!master) {
          showToast(`Master pool ${action.targetId} not found.`, 'error');
          return false;
        }
        const nextStatus = action.actionType === 'pause_master_pool' ? 'Paused' : 'Active';
        if (nextStatus === 'Active' && state.emergencyHalted) {
          showToast('Deterministic Kill-Switch active: Re-arm system before resuming pool.', 'error');
          return false;
        }
        updateState((prev) => ({
          ...prev,
          masterAccounts: prev.masterAccounts.map((m) =>
            m.id === master.id ? { ...m, status: nextStatus } : m
          ),
          auditLogs: [
            buildAuditEntry(
              'INFO',
              'MEVO_AI_APPROVED',
              master.id,
              `Operator confirmed MEVO proposal: Set Master Pool ${master.id} to ${nextStatus}.`
            ),
            ...prev.auditLogs,
          ].slice(0, 50),
        }));
        showToast(`Master pool ${master.id} set to ${nextStatus}.`, 'success');
        return true;
      }

      case 'update_sub_multiplier': {
        const sub = state.subAccounts.find((s) => s.id === action.targetId);
        const multStr = action.multiplier?.trim() || '';
        const parsed = parseFloat(multStr);
        if (!sub || Number.isNaN(parsed) || parsed <= 0 || parsed > 10) {
          showToast('Deterministic validation rejected invalid lot multiplier (allowed: 0.01x – 10.0x).', 'error');
          return false;
        }
        const normalized = `${parsed.toFixed(2)}x`;
        updateState((prev) => ({
          ...prev,
          subAccounts: prev.subAccounts.map((s) =>
            s.id === sub.id ? { ...s, multiplier: normalized } : s
          ),
          auditLogs: [
            buildAuditEntry(
              'INFO',
              'MEVO_AI_APPROVED',
              sub.id,
              `Operator confirmed MEVO proposal: Updated ${sub.id} multiplier to ${normalized}.`
            ),
            ...prev.auditLogs,
          ].slice(0, 50),
        }));
        showToast(`Updated ${sub.id} multiplier to ${normalized}.`, 'success');
        return true;
      }

      case 'heal_orphan_trade': {
        const orphan = state.orphanTrades.find((o) => o.id === action.targetId);
        if (!orphan) {
          showToast(`Orphan ticket ${action.targetId} not found.`, 'error');
          return false;
        }
        handleHealSingleOrphan(orphan.id);
        return true;
      }

      case 'toggle_signal_feed': {
        const feed = state.signalFeeds.find((f) => f.id === action.targetId);
        if (!feed) {
          showToast(`Signal feed ${action.targetId} not found.`, 'error');
          return false;
        }
        handleToggleSignalFeed(feed.id);
        return true;
      }

      case 'navigate_to_module': {
        if (action.section && action.subView) {
          handleSelectSubView(action.section as SectionId, action.subView as SubViewId);
          setMevoOpen(false);
          return true;
        }
        return false;
      }

      default:
        return false;
    }
  };

  const handleCopyKey = async (key: string) => {
    const ok = await copyTextToClipboard(key);
    showToast(
      ok ? 'Copied credential to clipboard.' : 'Unable to access clipboard.',
      ok ? 'info' : 'warning'
    );
  };

  const handleRotateApiKey = (id: string) => {
    const k = state.apiEndpoints.find((x) => x.id === id);
    if (!k) return;
    const revSuffix = Math.floor(1000 + Math.random() * 8999);
    const newKey =
      id === 'KEY-1'
        ? `[SERVER_MANAGED_FIX_TOKEN_REF:LD4-REV-${revSuffix}]`
        : `[SERVER_MANAGED_DROPCOPY_TOKEN_REF:RO-REV-${revSuffix}]`;
    updateState((prev) => ({
      ...prev,
      apiEndpoints: prev.apiEndpoints.map((ep) =>
        ep.id === id ? { ...ep, key: newKey } : ep
      ),
      auditLogs: [
        buildAuditEntry(
          'WARN',
          'SECURITY',
          id,
          `Requested server-custodied credential rotation for ${k.label} (ref ${newKey}).`
        ),
        ...prev.auditLogs,
      ].slice(0, 50),
    }));
    showToast(`Rotated server reference for ${k.label}.`, 'warning');
  };

  const handleUpdateUserRole = (id: string, role: string) => {
    const u = state.users.find((x) => x.id === id);
    updateState((prev) => ({
      ...prev,
      users: prev.users.map((usr) => (usr.id === id ? { ...usr, role } : usr)),
    }));
    if (u) showToast(`Updated ${u.name} role to ${role}.`, 'info');
  };

  const renderWorkspace = () => {
    switch (state.activeSubView) {
      case 'live-overview':
        return (
          <LiveOverviewView
            state={state}
            filteredMasters={filteredMasters}
            candles={candles}
            onUpdateFilter={(key, val) =>
              updateState((prev) => ({ ...prev, filters: { ...prev.filters, [key]: val } }))
            }
            onOpenMasterModal={(editId) => setModal({ type: 'master-form', editId })}
            onToggleMasterStatus={handleToggleMasterStatus}
            onDeleteMaster={handleDeleteMaster}
            onExportMasterCSV={handleExportMasterCSV}
            onChangeChartSymbol={handleChangeChartSymbol}
            onChangeChartTimeframe={handleChangeChartTimeframe}
            onSelectSubView={handleSelectSubView}
            onOpenCreateReportModal={() => setModal({ type: 'create-report' })}
            onDownloadComplianceReport={handleDownloadComplianceReport}
            onInspect={setInspectTarget}
          />
        );

      case 'performance-metrics':
        return (
          <PerformanceMetricsView
            state={state}
            activeSubView={state.activeSubView}
            onSelectSubView={handleSelectSubView}
            onInspect={setInspectTarget}
          />
        );

      case 'live-execution-feed':
        return (
          <LiveExecutionFeedView
            state={state}
            onToggleStream={() =>
              updateState((prev) => ({ ...prev, feedStreaming: !prev.feedStreaming }))
            }
            onInjectExecution={handleInjectExecution}
            onSelectSubView={handleSelectSubView}
            onInspect={setInspectTarget}
          />
        );

      case 'risk-analytics':
        return (
          <RiskAnalyticsView
            activeSubView={state.activeSubView}
            onSelectSubView={handleSelectSubView}
            onInspect={setInspectTarget}
          />
        );

      case 'master-mass-pool':
        return (
          <MasterMassPoolView
            state={state}
            selectedMasterId={selectedMasterWorkspaceId}
            initialWorkspaceTab={requestedWorkspaceTab}
            initialWorkspaceTicket={requestedWorkspaceTicket}
            onSelectMasterWorkspace={handleSelectWorkspaceFromDirectory}
            restoreScrollY={restoreDirScrollY}
            onClearRestoreScroll={() => setRestoreDirScrollY(null)}
            directoryPrefs={masterDirPrefs}
            onUpdateDirectoryPrefs={(patch) =>
              setMasterDirPrefs((prev) => ({ ...prev, ...patch }))
            }
            onResetDirectoryPrefs={() => setMasterDirPrefs(DEFAULT_MASTER_DIRECTORY_PREFS)}
            onSelectSubView={handleSelectSubView}
            onOpenMasterModal={(editId) => setModal({ type: 'master-form', editId })}
            onUpdateCapitalSlider={handleUpdateMasterCapital}
            onToggleMasterStatus={handleToggleMasterStatus}
            onUpdateMasterAccount={handleUpdateMasterAccount}
            onOpenAddSubModal={(masterId) =>
              setModal({ type: 'sub-form', defaultMasterId: masterId })
            }
            onOpenEditSubModal={(editId) => setModal({ type: 'sub-form', editId })}
            onToggleSubStatus={handleToggleSubStatus}
            onDeleteSubAccount={handleDeleteSubAccount}
            onUpdateSubAllocation={handleUpdateSubAllocation}
            onTestFixPing={handleTestFixPing}
            onHealOrphan={handleHealSingleOrphan}
            onToast={showToast}
            onInspect={setInspectTarget}
          />
        );

      case 'fix-sessions':
        return (
          <FixSessionsView
            state={state}
            onSelectSubView={handleSelectSubView}
            onOpenAddFixModal={() => setModal({ type: 'add-fix' })}
            onTestFixPing={handleTestFixPing}
            onToggleFixSession={handleToggleFixSession}
            onDeleteFixSession={(id) => {
              updateState((prev) => ({
                ...prev,
                fixSessions: prev.fixSessions.filter((s) => s.id !== id),
              }));
              showToast('FIX session removed.', 'warning');
            }}
            onInspect={setInspectTarget}
          />
        );

      case 'signal-feeds':
        return (
          <SignalFeedsView
            state={state}
            onSelectSubView={handleSelectSubView}
            onToggleSignalFeed={handleToggleSignalFeed}
            onInspect={setInspectTarget}
          />
        );

      case 'client-onboarding':
        return (
          <ClientOnboardingView
            state={state}
            onSelectSubView={handleSelectSubView}
            onSetOnboardingStep={(step) =>
              updateState((prev) => ({ ...prev, onboardingStep: step }))
            }
            onUpdateOnboardingDraft={(patch: Partial<OnboardingDraft>) =>
              updateState((prev) => ({
                ...prev,
                onboardingDraft: { ...prev.onboardingDraft, ...patch },
              }))
            }
            onCompleteOnboarding={() => {
              const d = state.onboardingDraft;
              const poolId = `MA-${Math.floor(10000 + Math.random() * 89999)}`;
              const subId = `SUB-${Math.floor(9200 + Math.random() * 799)}`;
              const entity = d.entityName.trim() || 'Institutional Client LP';
              const poolName = d.poolName.trim() || `${entity} Master Pool`;

              updateState((prev) => ({
                ...prev,
                onboardingStep: 1,
                activeSection: 'dashboard',
                activeSubView: 'live-overview',
                expandedGroups: { ...prev.expandedGroups, dashboard: true },
                masterAccounts: [
                  {
                    id: poolId,
                    name: poolName,
                    entity,
                    linkedSubs: 1,
                    capitalNum: d.capitalM,
                    riskLimitNum: Math.round(d.capitalM * 4),
                    dailyVolNum: +(d.capitalM * 0.35).toFixed(1),
                    status: 'Active',
                    region: d.region,
                    riskTier: 'Tier-1',
                    fixSession: `FIX44-${d.region}-ONB01`,
                    lp: 'LMAX Prime',
                    node: 'LD4-Node_01',
                    netLots: 0.0,
                    openPnl: 0,
                  },
                  ...prev.masterAccounts,
                ],
                subAccounts: [
                  {
                    id: subId,
                    masterId: poolId,
                    client: `${entity} Primary Sleeve`,
                    broker: 'IC Markets Prime',
                    mode: d.allocationMode,
                    multiplier: '1.00x',
                    equity: Math.round(d.capitalM * 250000),
                    balance: Math.round(d.capitalM * 250000),
                    openLots: 0.0,
                    dailyDd: 0.0,
                    maxDd: d.dailyDdLimit,
                    status: 'Active',
                  },
                  ...prev.subAccounts,
                ],
                auditLogs: [
                  buildAuditEntry(
                    'INFO',
                    'ONBOARDING',
                    poolId,
                    `Onboarded ${entity} with Master ${poolId} and Sub-Account ${subId}.`
                  ),
                  ...prev.auditLogs,
                ].slice(0, 50),
              }));
              showToast(`Onboarded ${entity}: Created ${poolId} & ${subId}!`, 'success');
            }}
            onInspect={setInspectTarget}
          />
        );

      case 'allocation-node':
        return (
          <AllocationNodeView
            state={state}
            onSelectSubView={handleSelectSubView}
            onUpdateNodeWeight={handleUpdateNodeWeight}
            onInspect={setInspectTarget}
          />
        );

      case 'allocation-rules':
        return (
          <AllocationRulesView
            state={state}
            onSelectSubView={handleSelectSubView}
            onOpenSubModal={(editId) => setModal({ type: 'sub-form', editId })}
            onUpdateSubMode={handleUpdateSubMode}
            onToggleSubStatus={handleToggleSubStatus}
            onDeleteSubAccount={handleDeleteSubAccount}
            onInspect={setInspectTarget}
          />
        );

      case 'client-feeds':
        return (
          <ClientFeedsView
            state={state}
            onSelectSubView={handleSelectSubView}
            onInspect={setInspectTarget}
          />
        );

      case 'sub-account-settings':
      case 'allocation-settings':
        return (
          <SubAccountSettingsView
            state={state}
            onSelectSubView={handleSelectSubView}
            onUpdateSubSetting={<K extends keyof SubSettings>(key: K, val: SubSettings[K]) =>
              updateState((prev) => ({
                ...prev,
                subSettings: { ...prev.subSettings, [key]: val },
              }))
            }
            onInspect={setInspectTarget}
          />
        );

      case 'order-routing-matrix':
        return (
          <OrderRoutingMatrixView
            state={state}
            onSelectSubView={handleSelectSubView}
            onUpdateRoutingMode={(id, mode) => {
              updateState((prev) => ({
                ...prev,
                routingMatrix: prev.routingMatrix.map((r) =>
                  r.id === id ? { ...r, partialFillMode: mode } : r
                ),
              }));
              showToast(`Updated ${id} partial-fill mode.`, 'info');
            }}
            onRetryDlq={handleRetryDlq}
            onDismissDlq={handleDismissDlq}
            onClearDlq={() => {
              updateState((prev) => ({ ...prev, deadLetterQueue: [] }));
              showToast('Dead-Letter Queue purged.', 'info');
            }}
            onInspect={setInspectTarget}
          />
        );

      case 'latency-monitor':
        return (
          <LatencyMonitorView
            state={state}
            onSelectSubView={handleSelectSubView}
            onInspect={setInspectTarget}
          />
        );

      case 'slippage-shorteners':
        return (
          <SlippageShortenersView
            state={state}
            onSelectSubView={handleSelectSubView}
            onUpdateSlippageCfg={<K extends keyof SlippageShorteners>(
              key: K,
              val: SlippageShorteners[K]
            ) =>
              updateState((prev) => ({
                ...prev,
                slippageShorteners: { ...prev.slippageShorteners, [key]: val },
              }))
            }
            onInspect={setInspectTarget}
          />
        );

      case 'symbol-mapping':
        return (
          <SymbolMappingTableView
            state={state}
            onSelectSubView={handleSelectSubView}
            onOpenSymbolModal={(editId) => setModal({ type: 'symbol-form', editId })}
            onToggleSymbolMapping={handleToggleSymbolMapping}
            onDeleteSymbolMapping={(id) => {
              updateState((prev) => ({
                ...prev,
                symbolMappings: prev.symbolMappings.filter((m) => m.id !== id),
              }));
              showToast('Symbol mapping deleted.', 'warning');
            }}
            onInspect={setInspectTarget}
          />
        );

      case 'drawdown-switches':
        return (
          <DrawdownSwitchesView
            state={state}
            onSelectSubView={handleSelectSubView}
            onUpdateRiskControl={<K extends keyof RiskControls>(key: K, val: RiskControls[K]) =>
              updateState((prev) => ({
                ...prev,
                riskControls: { ...prev.riskControls, [key]: val },
              }))
            }
            onSimulateDdBreach={handleSimulateDdBreach}
            onInspect={setInspectTarget}
          />
        );

      case 'drop-copy-rules':
        return (
          <DropCopyRulesView
            state={state}
            onSelectSubView={handleSelectSubView}
            onInspect={setInspectTarget}
          />
        );

      case 'news-blackout':
        return (
          <NewsBlackoutView
            state={state}
            onSelectSubView={handleSelectSubView}
            onOpenAddNewsModal={() => setModal({ type: 'add-news' })}
            onDeleteNewsBlackout={handleDeleteNewsBlackout}
            onInspect={setInspectTarget}
          />
        );

      case 'limit-guards':
        return (
          <LimitGuardsView
            state={state}
            onSelectSubView={handleSelectSubView}
            onUpdateRiskControl={<K extends keyof RiskControls>(key: K, val: RiskControls[K]) =>
              updateState((prev) => ({
                ...prev,
                riskControls: { ...prev.riskControls, [key]: val },
              }))
            }
            onInspect={setInspectTarget}
          />
        );

      case 'reconciliation-hub':
      case 'trade-healer':
        return (
          <ReconciliationHubView
            state={state}
            onSelectSubView={handleSelectSubView}
            onHealSingleOrphan={handleHealSingleOrphan}
            onHealAllOrphans={() => {
              updateState((prev) => ({
                ...prev,
                orphanTrades: prev.orphanTrades.map((o) => ({ ...o, status: 'Healed' })),
                auditLogs: [
                  buildAuditEntry(
                    'INFO',
                    'RECONCILE',
                    'HEALER_DAEMON',
                    'Full state reconciliation executed across all 248 sub-accounts. Zero deltas.'
                  ),
                  ...prev.auditLogs,
                ].slice(0, 50),
              }));
              showToast('All desynced positions healed & synchronized.', 'success');
            }}
            onInspect={setInspectTarget}
          />
        );

      case 'heartbeat-monitor':
        return (
          <HeartbeatMonitorView
            state={state}
            onSelectSubView={handleSelectSubView}
            onInspect={setInspectTarget}
          />
        );

      case 'live-audit-tool':
      case 'heartbeat-audit-logs':
        return (
          <LiveAuditToolView
            state={state}
            onSelectSubView={handleSelectSubView}
            onExportAuditLogsCSV={handleExportAuditLogsCSV}
            onInspect={setInspectTarget}
          />
        );

      case 'slippage-analytics':
        return (
          <SlippageAnalyticsView
            state={state}
            onSelectSubView={handleSelectSubView}
            onInspect={setInspectTarget}
          />
        );

      case 'profit-attribution':
        return (
          <ProfitAttributionView
            state={state}
            onSelectSubView={handleSelectSubView}
            onInspect={setInspectTarget}
          />
        );

      case 'compliance-reports':
        return (
          <ComplianceReportsView
            state={state}
            onSelectSubView={handleSelectSubView}
            onOpenCreateReportModal={() => setModal({ type: 'create-report' })}
            onDownloadComplianceReport={handleDownloadComplianceReport}
            onInspect={setInspectTarget}
          />
        );

      case 'api-fix-endpoints':
        return (
          <ApiFixEndpointsView
            state={state}
            onSelectSubView={handleSelectSubView}
            onCopyKey={handleCopyKey}
            onRotateApiKey={handleRotateApiKey}
            onInspect={setInspectTarget}
          />
        );

      case 'failover-redundancy':
        return (
          <FailoverRedundancyView
            state={state}
            onSelectSubView={handleSelectSubView}
            onUpdateFailoverThreshold={(val) =>
              updateState((prev) => ({
                ...prev,
                failoverConfig: { ...prev.failoverConfig, thresholdMs: val },
              }))
            }
            onTriggerFailoverDrill={() => {
              const nextPrimary = state.failoverConfig.standbyNode;
              const nextStandby = state.failoverConfig.activePrimary;
              updateState((prev) => ({
                ...prev,
                failoverConfig: {
                  ...prev.failoverConfig,
                  activePrimary: nextPrimary,
                  standbyNode: nextStandby,
                },
                auditLogs: [
                  buildAuditEntry(
                    'WARN',
                    'FAILOVER',
                    'CLUSTER_ELECT',
                    `Failover drill executed: Promoted ${nextPrimary} to Primary Leader in 14ms.`
                  ),
                  ...prev.auditLogs,
                ].slice(0, 50),
              }));
              showToast(`Failover Drill Complete: Promoted ${nextPrimary} in 14ms!`, 'success');
            }}
            onInspect={setInspectTarget}
          />
        );

      case 'user-roles':
        return (
          <UserRolesView
            state={state}
            onSelectSubView={handleSelectSubView}
            onUpdateUserRole={handleUpdateUserRole}
            onOpenAddUserModal={() => setModal({ type: 'add-user' })}
            onInspect={setInspectTarget}
          />
        );

      case 'global-kill-switch':
        return (
          <GlobalKillSwitchView
            state={state}
            onSelectSubView={handleSelectSubView}
            onOpenEmergencyModal={() => setModal({ type: 'emergency' })}
            onRearmSystem={handleRearmSystem}
            onInspect={setInspectTarget}
          />
        );

      case 'ai-dashboard':
      case 'ai-analysis':
      case 'ai-chat':
      case 'ai-orchestrator':
      case 'ai-control':
        return (
          <AiAgentPlatformWorkspace
            state={state}
            activeSubView={state.activeSubView}
            agents={aiAgents}
            recommendations={aiRecommendations}
            analysisRuns={aiAnalysisRuns}
            pipelines={aiPipelines}
            metrics={copierMetrics}
            onSelectSubView={handleSelectSubView}
            onUpdateAgentConfig={handleUpdateAgentConfig}
            onAddAnalysisRun={handleAddAnalysisRun}
            onTriggerPipeline={handleTriggerPipeline}
            onApproveRecommendation={handleApproveRecommendation}
            onOpenGlobalAiChat={openMevoChat}
            onShowToast={showToast}
            onSelectAgentContext={setSelectedAiAgentId}
            onInspectRecommendation={setInspectedRecommendation}
          />
        );

      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-[#090e1a] text-slate-200">
      <Sidebar
        activeSection={state.activeSection}
        activeSubView={state.activeSubView}
        expandedGroups={state.expandedGroups}
        globalCopying={state.globalCopying}
        emergencyHalted={state.emergencyHalted}
        latency={state.latency}
        mobileOpen={mobileSidebarOpen}
        onCloseMobile={() => setMobileSidebarOpen(false)}
        onToggleGroup={handleToggleGroup}
        onSelectSubView={handleSelectSubView}
        onRequestReset={() => setModal({ type: 'reset-demo' })}
        onOpenAiChat={openMevoChat}
      />

      <div
        className={`flex-1 flex flex-col min-w-0 transition-[padding] duration-300 ease-in-out ${
          mevoOpen && !mevoMinimized ? 'lg:pr-[390px] xl:pr-[420px]' : ''
        }`}
      >
        <TopBar
          state={state}
          searchQuery={state.searchQuery}
          globalCopying={state.globalCopying}
          emergencyHalted={state.emergencyHalted}
          mevoAlertCount={
            state.orphanTrades.filter((o) => o.status !== 'Healed').length +
            state.deadLetterQueue.length +
            state.subAccounts.filter((s) => s.status !== 'Active').length
          }
          onOpenMobileSidebar={() => setMobileSidebarOpen(true)}
          onSearchChange={(val) => updateState((prev) => ({ ...prev, searchQuery: val }))}
          onSelectSearchHit={handleSelectGlobalSearchHit}
          onToggleMasterExecution={handleToggleMasterExecution}
          onOpenEmergencyModal={() => setModal({ type: 'emergency' })}
          onSelectSubView={handleSelectSubView}
          onRearmSystem={handleRearmSystem}
          onOpenMevo={openMevoChat}
        />

        <main className="flex-1 p-4 lg:p-6 space-y-5 max-w-[1680px] w-full mx-auto min-w-0 @container overflow-x-hidden">
          {renderWorkspace()}
        </main>
      </div>

      <Modals
        modal={modal}
        masterAccounts={state.masterAccounts}
        subAccounts={state.subAccounts}
        symbolMappings={state.symbolMappings}
        onClose={() => setModal(null)}
        onExecuteEmergencyFlatten={handleExecuteEmergencyFlatten}
        onConfirmResetDemo={handleResetDemo}
        onSubmitMaster={(data) => {
          const editId = data.editId;
          if (editId) {
            updateState((prev) => ({
              ...prev,
              masterAccounts: prev.masterAccounts.map((m) => {
                if (m.id !== editId) return m;
                const hydrated = hydrateMasterAccount(m, prev.riskControls);
                const nextStatus = prev.emergencyHalted
                  ? 'Halted'
                  : (data.status ?? m.status);
                const clampedDailyDd = Math.min(
                  prev.riskControls.dailyEquityDdCap,
                  data.maxDailyDdPct ?? hydrated.riskPolicy.maxDailyDdPct
                );
                return {
                  ...m,
                  name: data.name,
                  entity: data.entity,
                  capitalNum: data.capitalNum,
                  linkedSubs: data.linkedSubs,
                  region: data.region,
                  riskTier: data.riskTier,
                  lp: data.lp ?? m.lp,
                  fixSession: data.fixSession ?? m.fixSession,
                  status: nextStatus,
                  accountBalance: data.accountBalance ?? hydrated.accountBalance,
                  accountEquity: data.accountEquity ?? hydrated.accountEquity,
                  riskPolicy: {
                    ...hydrated.riskPolicy,
                    maxDailyDdPct: clampedDailyDd,
                    maxOpenLots: data.maxOpenLots ?? hydrated.riskPolicy.maxOpenLots,
                  },
                  config: {
                    ...hydrated.config,
                    brokerServer: data.brokerServer ?? hydrated.config.brokerServer,
                    fixVersion: data.fixVersion ?? hydrated.config.fixVersion,
                  },
                };
              }),
              auditLogs: [
                buildAuditEntry(
                  'INFO',
                  'MASTER_POOL',
                  editId,
                  `Updated Master Pool ${data.name} ($${data.capitalNum}M).`
                ),
                ...prev.auditLogs,
              ].slice(0, 50),
            }));
            showToast(`Updated ${editId}.`, 'success');
          } else {
            const newId = `MA-${Math.floor(10000 + Math.random() * 89999)}`;
            updateState((prev) => {
              const clampedDailyDd = Math.min(
                prev.riskControls.dailyEquityDdCap,
                data.maxDailyDdPct ?? 2.5
              );
              const baseMaster: MasterAccount = {
                id: newId,
                name: data.name,
                entity: data.entity,
                linkedSubs: data.linkedSubs,
                capitalNum: data.capitalNum,
                riskLimitNum: Math.round(data.capitalNum * 4),
                dailyVolNum: +(data.capitalNum * 0.4).toFixed(1),
                status: prev.emergencyHalted ? 'Halted' : (data.status ?? 'Active'),
                region: data.region,
                riskTier: data.riskTier,
                fixSession: data.fixSession || `FIX44-${data.region}-NEW01`,
                lp: data.lp || 'LMAX Prime',
                node: 'LD4-Node_01',
                netLots: 25.0,
                openPnl: 12500,
                accountBalance: data.accountBalance,
                accountEquity: data.accountEquity,
              };
              const hydrated = hydrateMasterAccount(baseMaster, prev.riskControls);
              return {
                ...prev,
                masterAccounts: [
                  {
                    ...baseMaster,
                    riskPolicy: {
                      ...hydrated.riskPolicy,
                      maxDailyDdPct: clampedDailyDd,
                      maxOpenLots: data.maxOpenLots ?? hydrated.riskPolicy.maxOpenLots,
                    },
                    config: {
                      ...hydrated.config,
                      brokerServer: data.brokerServer ?? hydrated.config.brokerServer,
                      fixVersion: data.fixVersion ?? hydrated.config.fixVersion,
                    },
                  },
                  ...prev.masterAccounts,
                ],
                auditLogs: [
                  buildAuditEntry(
                    'INFO',
                    'MASTER_POOL',
                    newId,
                    `Provisioned new Master Pool ${data.name}.`
                  ),
                  ...prev.auditLogs,
                ].slice(0, 50),
              };
            });
            showToast(`Created Master Pool ${newId}.`, 'success');
          }
          setModal(null);
        }}
        onSubmitSub={(data) => {
          if (data.editId) {
            updateState((prev) => ({
              ...prev,
              subAccounts: prev.subAccounts.map((s) =>
                s.id === data.editId
                  ? {
                      ...s,
                      client: data.client,
                      masterId: data.masterId,
                      broker: data.broker,
                      mode: data.mode,
                      multiplier: data.multiplier,
                      equity: data.equity,
                    }
                  : s
              ),
            }));
            showToast(`Updated ${data.editId}.`, 'success');
          } else {
            const id = `SUB-${Math.floor(9200 + Math.random() * 799)}`;
            updateState((prev) => ({
              ...prev,
              subAccounts: [
                {
                  id,
                  masterId: data.masterId,
                  client: data.client,
                  broker: data.broker,
                  mode: data.mode,
                  multiplier: data.multiplier,
                  equity: data.equity,
                  balance: data.equity,
                  openLots: 0.0,
                  dailyDd: 0.0,
                  maxDd: 5.0,
                  status: 'Active',
                },
                ...prev.subAccounts,
              ],
            }));
            showToast(`Linked Sub-Account ${id}.`, 'success');
          }
          setModal(null);
        }}
        onSubmitFixSession={(data) => {
          const id = `FIX-${Math.floor(10 + Math.random() * 89)}`;
          updateState((prev) => ({
            ...prev,
            fixSessions: [
              {
                id,
                name: data.name,
                senderCompId: data.sender,
                targetCompId: data.target,
                host: data.host,
                hbSec: 30,
                latencyMs: 0.34,
                status: 'Connected',
              },
              ...prev.fixSessions,
            ],
            auditLogs: [
              buildAuditEntry(
                'INFO',
                'FIX_ENGINE',
                data.name,
                `New FIX session connected to ${data.host}.`
              ),
              ...prev.auditLogs,
            ].slice(0, 50),
          }));
          setModal(null);
          showToast(`FIX Session ${data.name} connected.`, 'success');
        }}
        onSubmitSymbolMapping={(data) => {
          if (data.editId) {
            updateState((prev) => ({
              ...prev,
              symbolMappings: prev.symbolMappings.map((m) =>
                m.id === data.editId
                  ? {
                      ...m,
                      masterSymbol: data.masterSymbol,
                      slaveSymbol: data.slaveSymbol,
                      slaveBroker: data.slaveBroker,
                      contractMult: data.contractMult,
                      lotStep: data.lotStep,
                    }
                  : m
              ),
            }));
          } else {
            updateState((prev) => ({
              ...prev,
              symbolMappings: [
                {
                  id: Date.now(),
                  masterSymbol: data.masterSymbol,
                  slaveBroker: data.slaveBroker,
                  slaveSymbol: data.slaveSymbol,
                  contractMult: data.contractMult,
                  lotStep: data.lotStep,
                  maxSlippagePips: 1.5,
                  active: true,
                },
                ...prev.symbolMappings,
              ],
            }));
          }
          setModal(null);
          showToast('Symbol mapping table saved.', 'success');
        }}
        onSubmitNewsBlackout={(data) => {
          updateState((prev) => ({
            ...prev,
            newsBlackouts: [
              {
                id: `NB-${Date.now()}`,
                event: data.event,
                currency: data.currency,
                impact: 'High',
                preMin: data.preMin,
                postMin: data.postMin,
                action: data.action,
              },
              ...prev.newsBlackouts,
            ],
          }));
          setModal(null);
          showToast('Added macro news blackout rule.', 'success');
        }}
        onSubmitReport={(data) => {
          const now = new Date();
          const ts = `${String(now.getHours()).padStart(2, '0')}:${String(
            now.getMinutes()
          ).padStart(2, '0')}`;
          updateState((prev) => ({
            ...prev,
            reports: [
              {
                id: `RPT-${Date.now()}`,
                name: data.name,
                type: data.type,
                frequency: data.frequency,
                lastRun: ts,
                status: 'Completed',
              },
              ...prev.reports,
            ],
          }));
          setModal(null);
          showToast(`Report "${data.name}" generated.`, 'success');
        }}
        onSubmitUser={(data) => {
          updateState((prev) => ({
            ...prev,
            users: [
              ...prev.users,
              {
                id: `USR-${Date.now()}`,
                name: data.name,
                email: data.email,
                role: data.role,
                twoFactor: 'Hardware YubiKey',
                lastActive: 'Just Invited',
              },
            ],
          }));
          setModal(null);
          showToast(`Added operator ${data.name}.`, 'success');
        }}
      />

      <InspectionDrawer
        target={inspectTarget}
        state={state}
        onClose={() => setInspectTarget(null)}
        onInspect={setInspectTarget}
        onSelectSubView={handleSelectSubView}
        onOpenMasterWorkspace={(id) => handleOpenMasterWorkspace(id)}
        onOpenEditMaster={(id) => {
          setInspectTarget(null);
          setModal({ type: 'master-form', editId: id });
        }}
        onToggleMasterStatus={handleToggleMasterStatus}
        onUpdateMasterCapital={handleUpdateMasterCapital}
        onDeleteMaster={handleDeleteMaster}
        onOpenEditSub={(id) => {
          setInspectTarget(null);
          setModal({ type: 'sub-form', editId: id });
        }}
        onToggleSubStatus={handleToggleSubStatus}
        onUpdateSubMode={handleUpdateSubMode}
        onSimulateDdBreach={handleSimulateDdBreach}
        onDeleteSub={handleDeleteSubAccount}
        onUpdateNodeWeight={handleUpdateNodeWeight}
        onTestFixPing={handleTestFixPing}
        onToggleFixSession={handleToggleFixSession}
        onUpdateFixHeartbeat={(id, hbSec) =>
          updateState((prev) => ({
            ...prev,
            fixSessions: prev.fixSessions.map((s) => (s.id === id ? { ...s, hbSec } : s)),
          }))
        }
        onToggleSignalFeed={handleToggleSignalFeed}
        onInjectExecution={handleInjectExecution}
        onUpdateRoutingRule={(id, patch) =>
          updateState((prev) => ({
            ...prev,
            routingMatrix: prev.routingMatrix.map((r) => (r.id === id ? { ...r, ...patch } : r)),
          }))
        }
        onRetryDlq={handleRetryDlq}
        onDismissDlq={handleDismissDlq}
        onOpenEditSymbol={(id) => {
          setInspectTarget(null);
          setModal({ type: 'symbol-form', editId: id });
        }}
        onToggleSymbolMapping={handleToggleSymbolMapping}
        onUpdateSymbolSlippage={(id, maxSlippagePips) =>
          updateState((prev) => ({
            ...prev,
            symbolMappings: prev.symbolMappings.map((m) =>
              m.id === id ? { ...m, maxSlippagePips } : m
            ),
          }))
        }
        onUpdateNewsBlackout={(id, patch) =>
          updateState((prev) => ({
            ...prev,
            newsBlackouts: prev.newsBlackouts.map((n) => (n.id === id ? { ...n, ...patch } : n)),
          }))
        }
        onDeleteNewsBlackout={handleDeleteNewsBlackout}
        onHealOrphan={handleHealSingleOrphan}
        onRunReportNow={(id) => {
          const now = new Date();
          const ts = `${String(now.getHours()).padStart(2, '0')}:${String(
            now.getMinutes()
          ).padStart(2, '0')}`;
          const rpt = state.reports.find((r) => r.id === id);
          updateState((prev) => ({
            ...prev,
            reports: prev.reports.map((r) =>
              r.id === id ? { ...r, lastRun: ts, status: 'Completed' } : r
            ),
          }));
          if (rpt) showToast(`Re-ran "${rpt.name}" at ${ts}.`, 'success');
        }}
        onDownloadReport={handleDownloadComplianceReport}
        onCopyKey={handleCopyKey}
        onRotateApiKey={handleRotateApiKey}
        onUpdateUserRole={handleUpdateUserRole}
        onRevokeUserSession={(id) => {
          const usr = state.users.find((u) => u.id === id);
          updateState((prev) => ({
            ...prev,
            users: prev.users.map((u) =>
              u.id === id ? { ...u, lastActive: 'Session Revoked' } : u
            ),
            auditLogs: [
              buildAuditEntry(
                'WARN',
                'SECURITY',
                id,
                `Revoked active desk session for ${usr?.name ?? id}.`
              ),
              ...prev.auditLogs,
            ].slice(0, 50),
          }));
          if (usr) showToast(`Revoked session for ${usr.name}.`, 'warning');
        }}
        onToggleMasterExecution={handleToggleMasterExecution}
        onOpenEmergencyModal={() => setModal({ type: 'emergency' })}
      />

      <MevoAssistantDrawer
        open={mevoOpen}
        state={state}
        selectedMasterId={selectedMasterWorkspaceId}
        inspectTarget={inspectTarget}
        liveContext={liveContext}
        minimized={mevoMinimized}
        onMinimizedChange={setMevoMinimized}
        aiAgents={aiAgents}
        aiRecommendations={aiRecommendations}
        aiAnalysisRuns={aiAnalysisRuns}
        aiPipelines={aiPipelines}
        copierMetrics={copierMetrics}
        onClose={() => setMevoOpen(false)}
        onInspect={setInspectTarget}
        onSelectSubView={handleSelectSubView}
        onExecuteProposedAction={handleExecuteMevoAction}
        onCopyText={handleCopyKey}
      />

      {/* Toast Stack */}
      <div
        className={`fixed bottom-4 z-50 flex flex-col gap-2 pointer-events-none transition-all duration-300 ${
          mevoOpen && !mevoMinimized ? 'right-4 lg:right-[406px] xl:right-[436px]' : 'right-4'
        }`}
      >
        {toasts.map((t) => {
          const styleMap = {
            success: 'border-emerald-500/50 bg-[#0d1f1c] text-emerald-300',
            error: 'border-red-500/50 bg-[#231116] text-red-300',
            warning: 'border-amber-500/50 bg-[#221b11] text-amber-300',
            info: 'border-cyan-500/50 bg-[#0e1d2b] text-cyan-300',
          };
          return (
            <div
              key={t.id}
              className={`pointer-events-auto px-4 py-2.5 rounded-lg border shadow-xl text-xs font-medium flex items-center gap-2 ${styleMap[t.type]}`}
            >
              <span>{t.message}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
