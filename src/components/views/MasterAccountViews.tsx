import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowUpDown,
  ArrowUpRight,
  Check,
  LayoutGrid,
  Pause,
  Pencil,
  Play,
  Plus,
  RotateCcw,
  Search,
  ShieldAlert,
  SlidersHorizontal,
  Table as TableIcon,
  Trash2,
  WifiOff,
  X,
} from 'lucide-react';
import type { InspectionTarget } from '../InspectionDrawer';
import {
  MasterAccountWorkspace,
  type MasterWorkspaceTab,
} from '../MasterAccountWorkspace';
import { ModuleHeader } from '../ModuleHeader';
import { hydrateMasterAccount } from '../../data/masterWorkspaceData';
import { scoreSmartQuery, type MatchKind } from '../../utils/smartSearch';
import type {
  AppState,
  MasterAccount,
  OnboardingDraft,
  SectionId,
  SubViewId,
} from '../../types/copier';

export interface MasterDirectoryPrefs {
  viewMode: 'card' | 'table';
  search: string;
  statusFilter: 'All' | 'Active' | 'Paused' | 'Halted' | 'Disconnected';
  riskTierFilter: 'All' | 'Tier-1' | 'Tier-2';
  regionFilter: 'All' | 'LD4' | 'NY4' | 'TY3';
  lpFilter: string;
  healthFilter: 'All' | 'Healthy' | 'Degraded' | 'Disconnected';
  issueFilter: 'All' | 'Reconciliation' | 'RiskWarning';
  sortBy:
    | 'capital'
    | 'exposure'
    | 'pnl'
    | 'subs'
    | 'drawdown'
    | 'latency'
    | 'attention';
}

export const DEFAULT_MASTER_DIRECTORY_PREFS: MasterDirectoryPrefs = {
  viewMode: 'card',
  search: '',
  statusFilter: 'All',
  riskTierFilter: 'All',
  regionFilter: 'All',
  lpFilter: 'All',
  healthFilter: 'All',
  issueFilter: 'All',
  sortBy: 'capital',
};

interface MasterAccountViewsProps {
  state: AppState;
  selectedMasterId: string | null;
  initialWorkspaceTab?: MasterWorkspaceTab;
  initialWorkspaceTicket?: string;
  onSelectMasterWorkspace: (id: string | null, captureScrollY?: number) => void;
  restoreScrollY: number | null;
  onClearRestoreScroll: () => void;
  directoryPrefs: MasterDirectoryPrefs;
  onUpdateDirectoryPrefs: (patch: Partial<MasterDirectoryPrefs>) => void;
  onResetDirectoryPrefs: () => void;
  onSelectSubView: (s: SectionId, v: SubViewId) => void;
  onOpenMasterModal: (id?: string) => void;
  onUpdateCapitalSlider: (id: string, val: number) => void;
  onToggleMasterStatus: (id: string) => void;
  onUpdateMasterAccount: (id: string, updater: (prev: MasterAccount) => MasterAccount) => void;
  onOpenAddSubModal: (masterId: string) => void;
  onOpenEditSubModal: (subId: string) => void;
  onToggleSubStatus: (subId: string) => void;
  onDeleteSubAccount: (subId: string) => void;
  onUpdateSubAllocation: (
    subId: string,
    patch: { mode: string; multiplier: string; exposureLimitM?: number; riskLimitPct?: number }
  ) => void;
  onHealOrphan: (id: string) => void;
  onToast: (message: string, type: 'success' | 'error' | 'warning' | 'info') => void;
  onOpenAddFixModal: () => void;
  onTestFixPing: (id: string) => void;
  onToggleFixSession: (id: string) => void;
  onDeleteFixSession: (id: string) => void;
  onToggleSignalFeed: (id: string) => void;
  onSetOnboardingStep: (step: number) => void;
  onUpdateOnboardingDraft: (patch: Partial<OnboardingDraft>) => void;
  onCompleteOnboarding: () => void;
  onUpdateNodeWeight: (id: string, weight: number) => void;
  onInspect: (target: InspectionTarget) => void;
}

export const MasterMassPoolView: React.FC<
  Pick<
    MasterAccountViewsProps,
    | 'state'
    | 'selectedMasterId'
    | 'initialWorkspaceTab'
    | 'initialWorkspaceTicket'
    | 'onSelectMasterWorkspace'
    | 'restoreScrollY'
    | 'onClearRestoreScroll'
    | 'directoryPrefs'
    | 'onUpdateDirectoryPrefs'
    | 'onResetDirectoryPrefs'
    | 'onSelectSubView'
    | 'onOpenMasterModal'
    | 'onUpdateCapitalSlider'
    | 'onToggleMasterStatus'
    | 'onUpdateMasterAccount'
    | 'onOpenAddSubModal'
    | 'onOpenEditSubModal'
    | 'onToggleSubStatus'
    | 'onDeleteSubAccount'
    | 'onUpdateSubAllocation'
    | 'onTestFixPing'
    | 'onHealOrphan'
    | 'onToast'
    | 'onInspect'
  >
> = ({
  state,
  selectedMasterId,
  initialWorkspaceTab,
  initialWorkspaceTicket,
  onSelectMasterWorkspace,
  restoreScrollY,
  onClearRestoreScroll,
  directoryPrefs,
  onUpdateDirectoryPrefs,
  onResetDirectoryPrefs,
  onSelectSubView,
  onOpenMasterModal,
  onUpdateCapitalSlider,
  onToggleMasterStatus,
  onUpdateMasterAccount,
  onOpenAddSubModal,
  onOpenEditSubModal,
  onToggleSubStatus,
  onDeleteSubAccount,
  onUpdateSubAllocation,
  onTestFixPing,
  onHealOrphan,
  onToast,
  onInspect,
}) => {
  const [directoryPopupOpen, setDirectoryPopupOpen] = useState(false);
  const directorySearchRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (directorySearchRef.current && !directorySearchRef.current.contains(e.target as Node)) {
        setDirectoryPopupOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDirectoryPopupOpen(false);
    };
    document.addEventListener('mousedown', onOutside);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  const selectedMaster = useMemo(
    () =>
      selectedMasterId
        ? state.masterAccounts.find((m) => m.id === selectedMasterId) ?? null
        : null,
    [selectedMasterId, state.masterAccounts]
  );

  // Restore scroll position seamlessly when returning from a Master Workspace
  useEffect(() => {
    if (!selectedMaster && restoreScrollY !== null) {
      const targetY = restoreScrollY;
      requestAnimationFrame(() => {
        window.scrollTo({ top: targetY, behavior: 'auto' });
        onClearRestoreScroll();
      });
    }
  }, [selectedMaster, restoreScrollY, onClearRestoreScroll]);

  // Precompute rich operational telemetry per Master Account
  const enrichedMasters = useMemo(() => {
    return state.masterAccounts.map((m) => {
      const hydrated = hydrateMasterAccount(m, state.riskControls);
      const loadedSubs = state.subAccounts.filter((s) => s.masterId === m.id);
      const loadedSubIds = new Set(loadedSubs.map((s) => s.id));
      const fixSession = state.fixSessions.find((f) => f.name === m.fixSession);
      const latencyMs = fixSession?.latencyMs ?? 0.38;
      const effectiveHealth: 'Healthy' | 'Degraded' | 'Disconnected' =
        m.status === 'Halted' || fixSession?.status === 'Disconnected'
          ? 'Disconnected'
          : hydrated.connectionHealth === 'Degraded' || latencyMs > 0.75
            ? 'Degraded'
            : hydrated.connectionHealth;

      const openReconCount = state.orphanTrades.filter(
        (o) => o.status !== 'Healed' && loadedSubIds.has(o.subAccount)
      ).length;

      const maxChildDdPct = loadedSubs.reduce((max, s) => Math.max(max, s.dailyDd), 0);
      const exposureUtilPct =
        m.riskLimitNum > 0
          ? Math.min(100, (Math.abs(m.netLots) * 0.1 / m.riskLimitNum) * 100)
          : 0;
      const marginPct =
        hydrated.accountEquity > 0 ? (hydrated.usedMargin / hydrated.accountEquity) * 100 : 0;

      const approachingRiskLimit =
        maxChildDdPct >= hydrated.riskPolicy.maxDailyDdPct * 0.7 ||
        exposureUtilPct >= 75 ||
        marginPct >= 60 ||
        loadedSubs.some((s) => s.status !== 'Active');

      const attentionReasons: string[] = [];
      if (effectiveHealth === 'Disconnected') attentionReasons.push('FIX / Link Disconnected');
      else if (effectiveHealth === 'Degraded') attentionReasons.push('Latency Degraded');
      if (m.status !== 'Active') attentionReasons.push(`Status: ${m.status}`);
      if (openReconCount > 0) attentionReasons.push(`${openReconCount} Open Recon Delta`);
      if (approachingRiskLimit) attentionReasons.push('Approaching Risk Cap');

      return {
        master: m,
        hydrated,
        loadedSubs,
        fixSession,
        latencyMs,
        effectiveHealth,
        openReconCount,
        maxChildDdPct,
        approachingRiskLimit,
        attentionReasons,
        attentionScore:
          (effectiveHealth === 'Disconnected' ? 10 : 0) +
          (m.status !== 'Active' ? 6 : 0) +
          openReconCount * 4 +
          (approachingRiskLimit ? 3 : 0) +
          (effectiveHealth === 'Degraded' ? 2 : 0),
      };
    });
  }, [state.masterAccounts, state.subAccounts, state.fixSessions, state.orphanTrades, state.riskControls]);

  const uniqueLps = useMemo(
    () => Array.from(new Set(state.masterAccounts.map((m) => m.lp))).sort(),
    [state.masterAccounts]
  );

  const globalMetrics = useMemo(() => {
    const activeCount = enrichedMasters.filter((e) => e.master.status === 'Active').length;
    const totalCapitalM = enrichedMasters.reduce((s, e) => s + e.master.capitalNum, 0);
    const totalConfiguredSubs = enrichedMasters.reduce((s, e) => s + e.master.linkedSubs, 0);
    const totalLoadedSleeves = state.subAccounts.length;
    const totalExposureLots = enrichedMasters.reduce((s, e) => s + Math.abs(e.master.netLots), 0);
    const totalUnrealisedPnl = enrichedMasters.reduce((s, e) => s + e.master.openPnl, 0);
    const attentionCount = enrichedMasters.filter((e) => e.attentionReasons.length > 0).length;
    const disconnectedCount = enrichedMasters.filter(
      (e) => e.effectiveHealth === 'Disconnected'
    ).length;
    const riskLimitCount = enrichedMasters.filter((e) => e.approachingRiskLimit).length;
    return {
      activeCount,
      totalCount: enrichedMasters.length,
      totalCapitalM,
      totalConfiguredSubs,
      totalLoadedSleeves,
      totalExposureLots,
      totalUnrealisedPnl,
      attentionCount,
      disconnectedCount,
      riskLimitCount,
    };
  }, [enrichedMasters, state.subAccounts.length]);

  const getSearchScoreForMaster = (item: (typeof enrichedMasters)[number], query: string) =>
    scoreSmartQuery(query, [
      { label: 'ID', text: item.master.id, weight: 1.25 },
      { label: 'Pool Name', text: item.master.name, weight: 1.2 },
      { label: 'Entity', text: item.master.entity, weight: 1.1 },
      { label: 'LP', text: item.master.lp, weight: 1.0 },
      { label: 'Region', text: item.master.region, weight: 0.95 },
      { label: 'FIX Session', text: item.master.fixSession, weight: 0.95 },
      { label: 'Tier', text: item.master.riskTier, weight: 0.85 },
      { label: 'Status', text: item.master.status, weight: 0.85 },
    ]);

  const directorySearchHits = useMemo(() => {
    const q = directoryPrefs.search.trim();
    if (!q) {
      return enrichedMasters.slice(0, 8).map((item) => ({
        item,
        match: { score: 100, kind: 'exact' as MatchKind, similarityPct: 100, matchedField: '' },
      }));
    }
    return enrichedMasters
      .map((item) => ({ item, match: getSearchScoreForMaster(item, q) }))
      .filter((hit) => hit.match.kind !== 'none')
      .sort((a, b) => b.match.score - a.match.score);
  }, [enrichedMasters, directoryPrefs.search]);

  const filteredAndSorted = useMemo(() => {
    const q = directoryPrefs.search.trim();
    const list = enrichedMasters.filter((item) => {
      const { master: m, effectiveHealth, openReconCount, approachingRiskLimit } = item;
      const matchesSearch = !q || getSearchScoreForMaster(item, q).kind !== 'none';

      const matchesStatus =
        directoryPrefs.statusFilter === 'All' ||
        (directoryPrefs.statusFilter === 'Disconnected'
          ? effectiveHealth === 'Disconnected'
          : m.status === directoryPrefs.statusFilter);

      const matchesTier =
        directoryPrefs.riskTierFilter === 'All' || m.riskTier === directoryPrefs.riskTierFilter;
      const matchesRegion =
        directoryPrefs.regionFilter === 'All' || m.region === directoryPrefs.regionFilter;
      const matchesLp = directoryPrefs.lpFilter === 'All' || m.lp === directoryPrefs.lpFilter;
      const matchesHealth =
        directoryPrefs.healthFilter === 'All' || effectiveHealth === directoryPrefs.healthFilter;
      const matchesIssues =
        directoryPrefs.issueFilter === 'All' ||
        (directoryPrefs.issueFilter === 'Reconciliation'
          ? openReconCount > 0
          : approachingRiskLimit);

      return (
        matchesSearch &&
        matchesStatus &&
        matchesTier &&
        matchesRegion &&
        matchesLp &&
        matchesHealth &&
        matchesIssues
      );
    });

    list.sort((a, b) => {
      if (q) {
        const scoreDiff = getSearchScoreForMaster(b, q).score - getSearchScoreForMaster(a, q).score;
        if (Math.abs(scoreDiff) > 8) return scoreDiff;
      }
      switch (directoryPrefs.sortBy) {
        case 'exposure':
          return Math.abs(b.master.netLots) - Math.abs(a.master.netLots);
        case 'pnl':
          return b.master.openPnl - a.master.openPnl;
        case 'subs':
          return b.master.linkedSubs - a.master.linkedSubs;
        case 'drawdown':
          return b.maxChildDdPct - a.maxChildDdPct;
        case 'latency':
          return b.latencyMs - a.latencyMs;
        case 'attention':
          return b.attentionScore - a.attentionScore || b.master.capitalNum - a.master.capitalNum;
        case 'capital':
        default:
          return b.master.capitalNum - a.master.capitalNum;
      }
    });
    return list;
  }, [enrichedMasters, directoryPrefs]);

  const hasActiveFilters =
    directoryPrefs.search !== '' ||
    directoryPrefs.statusFilter !== 'All' ||
    directoryPrefs.riskTierFilter !== 'All' ||
    directoryPrefs.regionFilter !== 'All' ||
    directoryPrefs.lpFilter !== 'All' ||
    directoryPrefs.healthFilter !== 'All' ||
    directoryPrefs.issueFilter !== 'All';

  if (selectedMaster) {
    return (
      <MasterAccountWorkspace
        master={selectedMaster}
        state={state}
        initialTab={initialWorkspaceTab}
        initialTicket={initialWorkspaceTicket}
        onBackToDirectory={() => onSelectMasterWorkspace(null)}
        onInspect={onInspect}
        onOpenEditMaster={onOpenMasterModal}
        onToggleMasterStatus={onToggleMasterStatus}
        onUpdateMasterAccount={onUpdateMasterAccount}
        onOpenAddSubModal={onOpenAddSubModal}
        onOpenEditSubModal={onOpenEditSubModal}
        onToggleSubStatus={onToggleSubStatus}
        onDeleteSubAccount={onDeleteSubAccount}
        onUpdateSubAllocation={onUpdateSubAllocation}
        onTestFixPing={onTestFixPing}
        onHealOrphan={onHealOrphan}
        onToast={onToast}
      />
    );
  }

  const handleOpenWorkspace = (masterId: string) => {
    setDirectoryPopupOpen(false);
    onSelectMasterWorkspace(masterId, window.scrollY);
  };

  return (
    <div className="space-y-5">
      <ModuleHeader
        title="Master Account Management Centre"
        subtitle="Institutional pool telemetry, capital weighting, linked sleeve orchestration & dedicated account workspaces"
        badgeText={`AUM: $${globalMetrics.totalCapitalM.toFixed(1)}M · ${globalMetrics.activeCount}/${globalMetrics.totalCount} Active`}
        activeSubView={state.activeSubView}
        onSelectSubView={onSelectSubView}
        onInspect={onInspect}
        actions={
          <button
            type="button"
            onClick={() => onOpenMasterModal()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            Provision Master Pool
          </button>
        }
      />

      {/* A. Global Account Overview */}
      <section className="space-y-3" aria-label="Global Account Overview">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <button
            type="button"
            onClick={() =>
              onUpdateDirectoryPrefs({
                statusFilter: directoryPrefs.statusFilter === 'Active' ? 'All' : 'Active',
              })
            }
            className="text-left glass-card hover:border-cyan-500/40 rounded-xl p-4 transition-colors cursor-pointer"
          >
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>Master Accounts</span>
              <span className="font-mono-num text-[11px] text-emerald-400 font-semibold">
                {globalMetrics.activeCount} Active / {globalMetrics.totalCount} Total
              </span>
            </div>
            <div className="mt-2 flex items-baseline gap-2.5">
              <span className="text-3xl font-bold font-mono-num text-white">
                {String(globalMetrics.activeCount).padStart(2, '0')}
              </span>
              <span className="text-xs text-slate-400">Active accounts</span>
            </div>
            <div className="mt-1.5 text-[11px] text-slate-500">
              Click to toggle Active pool filter
            </div>
          </button>

          <button
            type="button"
            onClick={() => onUpdateDirectoryPrefs({ sortBy: 'capital' })}
            className="text-left glass-card hover:border-cyan-500/40 rounded-xl p-4 transition-colors cursor-pointer"
          >
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>Total Capital</span>
              <span className="font-mono-num text-[11px] text-cyan-400 font-semibold">
                Committed Pool AUM
              </span>
            </div>
            <div className="mt-2 flex items-baseline gap-2.5">
              <span className="text-3xl font-bold font-mono-num text-cyan-400">
                ${globalMetrics.totalCapitalM.toFixed(1)}M
              </span>
              <span className="text-xs text-slate-400">Illustrative pool data</span>
            </div>
            <div className="mt-1.5 text-[11px] text-slate-500">
              Click to sort directory by Largest Capital
            </div>
          </button>

          <button
            type="button"
            onClick={() => onUpdateDirectoryPrefs({ sortBy: 'subs' })}
            className="text-left glass-card hover:border-cyan-500/40 rounded-xl p-4 transition-colors cursor-pointer"
          >
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>Linked Accounts</span>
              <span className="font-mono-num text-[11px] text-slate-300">
                {globalMetrics.totalLoadedSleeves} Loaded Sleeves
              </span>
            </div>
            <div className="mt-2 flex items-baseline gap-2.5">
              <span className="text-3xl font-bold font-mono-num text-white">
                {globalMetrics.totalConfiguredSubs}
              </span>
              <span className="text-xs text-slate-400">Configured counts</span>
            </div>
            <div className="mt-1.5 text-[11px] text-slate-500">
              Configured child mandates across {globalMetrics.totalCount} pools
            </div>
          </button>
        </div>

        {/* Secondary Operational Indicators Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          <button
            type="button"
            onClick={() => onUpdateDirectoryPrefs({ sortBy: 'exposure' })}
            className="text-left bg-[#0c1322] hover:bg-[#151f32] border border-[#1e293b] hover:border-cyan-500/40 rounded-xl px-3.5 py-2.5 transition-colors cursor-pointer"
          >
            <div className="text-[11px] text-slate-400">Total Master Exposure</div>
            <div className="mt-1 text-base font-bold font-mono-num text-white">
              {globalMetrics.totalExposureLots.toFixed(1)} Lots
            </div>
            <div className="text-[10.5px] font-mono-num text-slate-500">
              ~${(globalMetrics.totalExposureLots * 0.1).toFixed(1)}M notional eq.
            </div>
          </button>

          <button
            type="button"
            onClick={() => onUpdateDirectoryPrefs({ sortBy: 'pnl' })}
            className="text-left bg-[#0c1322] hover:bg-[#151f32] border border-[#1e293b] hover:border-cyan-500/40 rounded-xl px-3.5 py-2.5 transition-colors cursor-pointer"
          >
            <div className="text-[11px] text-slate-400">Total Unrealised P&amp;L</div>
            <div
              className={`mt-1 text-base font-bold font-mono-num ${
                globalMetrics.totalUnrealisedPnl >= 0 ? 'text-emerald-400' : 'text-rose-400'
              }`}
            >
              {globalMetrics.totalUnrealisedPnl >= 0 ? '+' : ''}$
              {(globalMetrics.totalUnrealisedPnl / 1000).toFixed(1)}K
            </div>
            <div className="text-[10.5px] font-mono-num text-slate-500">
              Live open floating mark-to-market
            </div>
          </button>

          <button
            type="button"
            onClick={() => onUpdateDirectoryPrefs({ sortBy: 'attention' })}
            className="text-left bg-[#0c1322] hover:bg-[#151f32] border border-[#1e293b] hover:border-amber-500/40 rounded-xl px-3.5 py-2.5 transition-colors cursor-pointer"
          >
            <div className="text-[11px] text-slate-400 flex items-center justify-between">
              <span>Requiring Attention</span>
              <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
            </div>
            <div
              className={`mt-1 text-base font-bold font-mono-num ${
                globalMetrics.attentionCount > 0 ? 'text-amber-400' : 'text-emerald-400'
              }`}
            >
              {globalMetrics.attentionCount} Pools
            </div>
            <div className="text-[10.5px] text-slate-500">Prioritize warnings first</div>
          </button>

          <button
            type="button"
            onClick={() =>
              onUpdateDirectoryPrefs({
                healthFilter:
                  directoryPrefs.healthFilter === 'Disconnected' ? 'All' : 'Disconnected',
              })
            }
            className={`text-left bg-[#0c1322] hover:bg-[#151f32] border rounded-xl px-3.5 py-2.5 transition-colors cursor-pointer ${
              directoryPrefs.healthFilter === 'Disconnected'
                ? 'border-rose-500/60 bg-rose-950/20'
                : 'border-[#1e293b] hover:border-rose-500/40'
            }`}
          >
            <div className="text-[11px] text-slate-400 flex items-center justify-between">
              <span>Disconnected Masters</span>
              <WifiOff className="w-3.5 h-3.5 text-rose-400" />
            </div>
            <div
              className={`mt-1 text-base font-bold font-mono-num ${
                globalMetrics.disconnectedCount > 0 ? 'text-rose-400' : 'text-slate-200'
              }`}
            >
              {globalMetrics.disconnectedCount} Disconnected
            </div>
            <div className="text-[10.5px] text-slate-500">Filter by link state</div>
          </button>

          <button
            type="button"
            onClick={() =>
              onUpdateDirectoryPrefs({
                issueFilter:
                  directoryPrefs.issueFilter === 'RiskWarning' ? 'All' : 'RiskWarning',
              })
            }
            className={`text-left bg-[#0c1322] hover:bg-[#151f32] border rounded-xl px-3.5 py-2.5 transition-colors cursor-pointer ${
              directoryPrefs.issueFilter === 'RiskWarning'
                ? 'border-amber-500/60 bg-amber-950/20'
                : 'border-[#1e293b] hover:border-amber-500/40'
            }`}
          >
            <div className="text-[11px] text-slate-400 flex items-center justify-between">
              <span>Approaching Risk Limits</span>
              <ShieldAlert className="w-3.5 h-3.5 text-amber-400" />
            </div>
            <div
              className={`mt-1 text-base font-bold font-mono-num ${
                globalMetrics.riskLimitCount > 0 ? 'text-amber-300' : 'text-emerald-400'
              }`}
            >
              {globalMetrics.riskLimitCount} Flagged
            </div>
            <div className="text-[10.5px] text-slate-500">DD / utilization &ge; 70% cap</div>
          </button>
        </div>
      </section>

      {/* B. Advanced Account Directory Toolbar */}
      <section className="glass-card rounded-xl p-4 space-y-3" aria-label="Directory Filters">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs">
            <SlidersHorizontal className="w-3.5 h-3.5 text-cyan-400" />
            <span className="font-bold text-white">Master Account Directory</span>
            <span className="font-mono-num text-slate-400">
              Showing {filteredAndSorted.length} of {state.masterAccounts.length} pools
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {hasActiveFilters && (
              <button
                type="button"
                onClick={onResetDirectoryPrefs}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-[11px] text-slate-300 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                Reset Filters
              </button>
            )}

            <div
              className="inline-flex rounded-lg bg-[#090e1a] border border-slate-700 p-0.5 text-xs"
              role="group"
              aria-label="Directory view mode"
            >
              <button
                type="button"
                onClick={() => onUpdateDirectoryPrefs({ viewMode: 'card' })}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md font-medium cursor-pointer transition-colors ${
                  directoryPrefs.viewMode === 'card'
                    ? 'bg-cyan-600 text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                Card View
              </button>
              <button
                type="button"
                onClick={() => onUpdateDirectoryPrefs({ viewMode: 'table' })}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md font-medium cursor-pointer transition-colors ${
                  directoryPrefs.viewMode === 'table'
                    ? 'bg-cyan-600 text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <TableIcon className="w-3.5 h-3.5" />
                Table View
              </button>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-8 gap-2.5 text-xs">
          <div ref={directorySearchRef} className="xl:col-span-2 relative">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setDirectoryPopupOpen(true);
              }}
              className="relative flex items-center"
            >
              <button
                type="submit"
                aria-label="Search master directory"
                title="Search Master Pools (Enter)"
                className="absolute left-1.5 top-1/2 -translate-y-1/2 p-1 rounded text-slate-400 hover:text-cyan-300 cursor-pointer"
              >
                <Search className="w-3.5 h-3.5" />
              </button>
              <input
                type="text"
                value={directoryPrefs.search}
                onFocus={() => {
                  if (directoryPrefs.search.trim()) setDirectoryPopupOpen(true);
                }}
                onChange={(e) => {
                  const val = e.target.value;
                  onUpdateDirectoryPrefs({ search: val });
                  setDirectoryPopupOpen(val.trim().length > 0);
                }}
                placeholder="Search ID, pool, entity, LP, region (Enter or 🔍)..."
                className="w-full bg-[#090e1a] border border-slate-700 focus:border-cyan-500/70 focus:outline-none rounded-lg pl-8 pr-8 py-2 text-white placeholder:text-slate-500"
              />
              {directoryPrefs.search && (
                <button
                  type="button"
                  onClick={() => {
                    onUpdateDirectoryPrefs({ search: '' });
                    setDirectoryPopupOpen(false);
                  }}
                  aria-label="Clear directory search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </form>

            {directoryPopupOpen && (
              <div
                role="dialog"
                aria-label="Directory search matches"
                className="absolute left-0 right-0 top-full mt-1.5 z-40 bg-[#0b1019] border border-[#273349] rounded-xl shadow-2xl shadow-black/80 overflow-hidden min-w-[320px]"
              >
                <div className="px-3 py-1.5 bg-[#0f1623] border-b border-[#1e293b] flex items-center justify-between text-[11px] text-slate-300">
                  <span>
                    {directoryPrefs.search.trim()
                      ? `Pool Matches (${directorySearchHits.length})`
                      : 'All Master Pools'}
                  </span>
                  <button
                    type="button"
                    onClick={() => setDirectoryPopupOpen(false)}
                    className="text-slate-400 hover:text-white cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>

                {directorySearchHits.length === 0 ? (
                  <div className="p-3.5 text-center text-[11px] text-slate-400">
                    No master pool or closely similar entity matched "{directoryPrefs.search.trim()}".
                  </div>
                ) : (
                  <div className="max-h-64 overflow-y-auto divide-y divide-[#172033]">
                    {directorySearchHits.map(({ item: { master: m }, match }) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => handleOpenWorkspace(m.id)}
                        className="w-full text-left px-3 py-2 hover:bg-[#141d2e] flex items-center justify-between gap-2 cursor-pointer"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span
                              className={`text-[10px] font-mono-num font-semibold ${
                                match.kind === 'exact' || match.kind === 'prefix'
                                  ? 'text-emerald-400'
                                  : match.kind === 'contains' || match.kind === 'alias'
                                    ? 'text-cyan-400'
                                    : 'text-amber-300'
                              }`}
                            >
                              {match.kind === 'exact' || match.kind === 'prefix'
                                ? 'Exact'
                                : match.kind === 'contains' || match.kind === 'alias'
                                  ? 'Match'
                                  : `Similar · ${match.similarityPct}%`}
                            </span>
                            <span className="font-mono-num text-[11px] text-cyan-300 font-bold">
                              {m.id}
                            </span>
                            <span className="text-xs font-semibold text-white truncate">
                              {m.name}
                            </span>
                          </div>
                          <div className="text-[10.5px] text-slate-400 truncate">
                            {m.entity} · {m.lp} · {m.region}
                          </div>
                        </div>
                        <div className="text-right font-mono-num shrink-0">
                          <div className="text-[11px] text-white font-semibold">
                            ${m.capitalNum.toFixed(1)}M
                          </div>
                          <div
                            className={`text-[10px] ${
                              m.openPnl >= 0 ? 'text-emerald-400' : 'text-rose-400'
                            }`}
                          >
                            {m.openPnl >= 0 ? '+' : ''}${(m.openPnl / 1000).toFixed(1)}K
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          <select
            aria-label="Filter by status"
            value={directoryPrefs.statusFilter}
            onChange={(e) =>
              onUpdateDirectoryPrefs({
                statusFilter: e.target.value as MasterDirectoryPrefs['statusFilter'],
              })
            }
            className="bg-[#090e1a] border border-slate-700 rounded-lg px-2.5 py-2 text-slate-200 cursor-pointer"
          >
            <option value="All">Status: All</option>
            <option value="Active">Active</option>
            <option value="Paused">Paused</option>
            <option value="Halted">Halted</option>
            <option value="Disconnected">Disconnected</option>
          </select>

          <select
            aria-label="Filter by risk tier"
            value={directoryPrefs.riskTierFilter}
            onChange={(e) =>
              onUpdateDirectoryPrefs({
                riskTierFilter: e.target.value as MasterDirectoryPrefs['riskTierFilter'],
              })
            }
            className="bg-[#090e1a] border border-slate-700 rounded-lg px-2.5 py-2 text-slate-200 cursor-pointer"
          >
            <option value="All">Tier: All</option>
            <option value="Tier-1">Tier-1</option>
            <option value="Tier-2">Tier-2</option>
          </select>

          <select
            aria-label="Filter by region"
            value={directoryPrefs.regionFilter}
            onChange={(e) =>
              onUpdateDirectoryPrefs({
                regionFilter: e.target.value as MasterDirectoryPrefs['regionFilter'],
              })
            }
            className="bg-[#090e1a] border border-slate-700 rounded-lg px-2.5 py-2 text-slate-200 cursor-pointer"
          >
            <option value="All">Region: All</option>
            <option value="LD4">LD4 (London)</option>
            <option value="NY4">NY4 (New York)</option>
            <option value="TY3">TY3 (Tokyo)</option>
          </select>

          <select
            aria-label="Filter by Liquidity Provider"
            value={directoryPrefs.lpFilter}
            onChange={(e) => onUpdateDirectoryPrefs({ lpFilter: e.target.value })}
            className="bg-[#090e1a] border border-slate-700 rounded-lg px-2.5 py-2 text-slate-200 cursor-pointer"
          >
            <option value="All">Broker / LP: All</option>
            {uniqueLps.map((lp) => (
              <option key={lp} value={lp}>
                {lp}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by issues or warnings"
            value={directoryPrefs.issueFilter}
            onChange={(e) =>
              onUpdateDirectoryPrefs({
                issueFilter: e.target.value as MasterDirectoryPrefs['issueFilter'],
              })
            }
            className="bg-[#090e1a] border border-slate-700 rounded-lg px-2.5 py-2 text-slate-200 cursor-pointer"
          >
            <option value="All">Alerts: All</option>
            <option value="Reconciliation">Recon Issues</option>
            <option value="RiskWarning">Risk Warnings</option>
          </select>

          <div className="relative">
            <ArrowUpDown className="w-3 h-3 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <select
              aria-label="Sort master accounts"
              value={directoryPrefs.sortBy}
              onChange={(e) =>
                onUpdateDirectoryPrefs({
                  sortBy: e.target.value as MasterDirectoryPrefs['sortBy'],
                })
              }
              className="w-full bg-[#090e1a] border border-slate-700 rounded-lg pl-7 pr-2 py-2 text-cyan-300 font-medium cursor-pointer"
            >
              <option value="capital">Sort: Largest Capital</option>
              <option value="exposure">Sort: Highest Exposure</option>
              <option value="pnl">Sort: Highest P&amp;L</option>
              <option value="subs">Sort: Most Linked Subs</option>
              <option value="drawdown">Sort: Highest Drawdown</option>
              <option value="latency">Sort: Worst Latency</option>
              <option value="attention">Sort: Requiring Attention</option>
            </select>
          </div>
        </div>
      </section>

      {/* C. Directory Content (Card View or Table View) */}
      {filteredAndSorted.length === 0 ? (
        <div className="glass-card rounded-xl p-10 text-center space-y-3">
          <p className="text-sm font-semibold text-white">
            No Master Accounts match your current filters.
          </p>
          <p className="text-xs text-slate-400">
            Clear active search or status filters to inspect all {state.masterAccounts.length} pools.
          </p>
          <button
            type="button"
            onClick={onResetDirectoryPrefs}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset All Filters
          </button>
        </div>
      ) : directoryPrefs.viewMode === 'card' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredAndSorted.map(
            ({
              master: m,
              hydrated,
              loadedSubs,
              latencyMs,
              effectiveHealth,
              openReconCount,
              maxChildDdPct,
              approachingRiskLimit,
              attentionReasons,
            }) => (
              <div
                key={m.id}
                onClick={() => handleOpenWorkspace(m.id)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleOpenWorkspace(m.id);
                  }
                }}
                className="glass-card hover:border-cyan-500/50 rounded-xl p-4 space-y-3 transition-colors cursor-pointer group flex flex-col justify-between"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-[11px] font-mono-num text-cyan-400 font-semibold">
                          {m.id} · {m.entity}
                        </span>
                        <span className="text-[10px] font-mono-num text-slate-400">
                          {m.riskTier}
                        </span>
                      </div>
                      <h3 className="text-sm font-bold text-white mt-0.5 group-hover:text-cyan-300 transition-colors truncate">
                        {m.name}
                      </h3>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <span
                        className={`text-[11px] font-semibold px-2 py-0.5 rounded border ${
                          m.status === 'Active'
                            ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                            : m.status === 'Halted'
                              ? 'bg-red-500/15 text-red-400 border-red-500/30'
                              : 'bg-amber-500/15 text-amber-400 border-amber-500/30'
                        }`}
                      >
                        {m.status}
                      </span>
                    </div>
                  </div>

                  {/* Primary 3-column financial summary matching design language */}
                  <div className="grid grid-cols-3 gap-2 bg-[#0c1322] border border-[#1e293b] rounded-lg p-2.5 font-mono-num text-xs">
                    <div>
                      <div className="text-[10px] font-sans text-slate-500">Capital</div>
                      <div className="text-white font-bold">${m.capitalNum.toFixed(1)}M</div>
                    </div>
                    <div>
                      <div className="text-[10px] font-sans text-slate-500">Net Lots</div>
                      <div className="text-cyan-300 font-bold">{m.netLots.toFixed(1)}</div>
                    </div>
                    <div>
                      <div className="text-[10px] font-sans text-slate-500">Open P&amp;L</div>
                      <div
                        className={`font-bold ${
                          m.openPnl >= 0 ? 'text-emerald-400' : 'text-rose-400'
                        }`}
                      >
                        {m.openPnl >= 0 ? '+' : ''}${(m.openPnl / 1000).toFixed(1)}K
                      </div>
                    </div>
                  </div>

                  {/* Secondary Operational Strip */}
                  <div className="grid grid-cols-3 gap-2 text-[11px] font-mono-num text-slate-300 bg-[#090e1a]/70 border border-[#1e293b]/80 rounded-lg px-2.5 py-2">
                    <div>
                      <div className="text-[10px] font-sans text-slate-500">Broker Equity</div>
                      <div className="text-slate-200 font-semibold">
                        ${(hydrated.accountEquity / 1e6).toFixed(2)}M
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] font-sans text-slate-500">Peak Child DD</div>
                      <div
                        className={`font-semibold ${
                          maxChildDdPct >= hydrated.riskPolicy.maxDailyDdPct * 0.7
                            ? 'text-amber-400'
                            : 'text-emerald-400'
                        }`}
                      >
                        {maxChildDdPct.toFixed(2)}% / {hydrated.riskPolicy.maxDailyDdPct}%
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] font-sans text-slate-500">FIX RTT</div>
                      <div
                        className={`font-semibold ${
                          effectiveHealth === 'Disconnected'
                            ? 'text-rose-400'
                            : latencyMs > 0.6
                              ? 'text-amber-400'
                              : 'text-cyan-300'
                        }`}
                      >
                        {effectiveHealth === 'Disconnected'
                          ? 'OFFLINE'
                          : `${latencyMs.toFixed(2)}ms`}
                      </div>
                    </div>
                  </div>

                  {/* Attention badges if any */}
                  {(attentionReasons.length > 0 || openReconCount > 0 || approachingRiskLimit) && (
                    <div className="flex flex-wrap gap-1.5 text-[10.5px]">
                      {attentionReasons.slice(0, 2).map((reason) => (
                        <span
                          key={reason}
                          className="px-2 py-0.5 rounded bg-amber-500/10 border border-amber-500/30 text-amber-300"
                        >
                          {reason}
                        </span>
                      ))}
                    </div>
                  )}

                  {/* Inline Capital Allocation Slider */}
                  <div className="space-y-1" onClick={(e) => e.stopPropagation()}>
                    <div className="flex justify-between text-[11px] text-slate-400">
                      <span>Pool Capital Allocation</span>
                      <span className="font-mono-num text-white">${m.capitalNum.toFixed(1)}M</span>
                    </div>
                    <input
                      type="range"
                      min="1"
                      max="120"
                      step="0.5"
                      value={m.capitalNum}
                      onChange={(e) => onUpdateCapitalSlider(m.id, parseFloat(e.target.value))}
                      className="w-full accent-cyan-400 cursor-pointer"
                    />
                  </div>
                </div>

                {/* Footer bar */}
                <div className="pt-2.5 border-t border-[#1e293b] flex items-center justify-between gap-2 text-[11px]">
                  <div className="text-slate-400 truncate">
                    <span className="text-white font-semibold font-mono-num">{m.linkedSubs}</span>{' '}
                    configured ({loadedSubs.length} loaded) · {m.region} · {m.lp}
                  </div>
                  <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
                    <button
                      type="button"
                      onClick={() => onToggleMasterStatus(m.id)}
                      title={m.status === 'Active' ? 'Pause Pool' : 'Resume Pool'}
                      className="p-1.5 rounded bg-[#0c1322] hover:bg-slate-800 border border-slate-700 text-slate-300 cursor-pointer"
                    >
                      {m.status === 'Active' ? (
                        <Pause className="w-3 h-3" />
                      ) : (
                        <Play className="w-3 h-3" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenMasterModal(m.id)}
                      title="Edit Master Pool"
                      className="p-1.5 rounded bg-[#0c1322] hover:bg-slate-800 border border-slate-700 text-slate-300 cursor-pointer"
                    >
                      <Pencil className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleOpenWorkspace(m.id)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded bg-cyan-600/20 hover:bg-cyan-600 border border-cyan-500/40 text-cyan-300 hover:text-white font-semibold cursor-pointer transition-colors"
                    >
                      Workspace
                      <ArrowUpRight className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              </div>
            )
          )}
        </div>
      ) : (
        /* Table View */
        <div className="glass-card rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#1e293b] text-slate-400 bg-[#0c1322]">
                  <th className="py-3 px-3.5">Master Pool / Entity</th>
                  <th className="py-3 px-3">LP · Region · FIX</th>
                  <th className="py-3 px-3 text-right">Committed</th>
                  <th className="py-3 px-3 text-right">Broker Equity</th>
                  <th className="py-3 px-3 text-right">Net Lots</th>
                  <th className="py-3 px-3 text-right">Open P&amp;L</th>
                  <th className="py-3 px-3 text-center">Linked Subs</th>
                  <th className="py-3 px-3 text-right">Max DD</th>
                  <th className="py-3 px-3">Health / Status</th>
                  <th className="py-3 px-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1e293b]/70">
                {filteredAndSorted.map(
                  ({
                    master: m,
                    hydrated,
                    loadedSubs,
                    latencyMs,
                    effectiveHealth,
                    openReconCount,
                    maxChildDdPct,
                    approachingRiskLimit,
                  }) => (
                    <tr
                      key={m.id}
                      onClick={() => handleOpenWorkspace(m.id)}
                      className="hover:bg-[#151f32] cursor-pointer transition-colors"
                    >
                      <td className="py-3 px-3.5">
                        <div className="font-mono-num text-[11px] text-cyan-400 font-semibold">
                          {m.id} · {m.riskTier}
                        </div>
                        <div className="font-bold text-white">{m.name}</div>
                        <div className="text-[11px] text-slate-400">{m.entity}</div>
                      </td>
                      <td className="py-3 px-3">
                        <div className="text-slate-200 font-medium">{m.lp}</div>
                        <div className="text-[11px] font-mono-num text-slate-400">
                          {m.region} · {m.fixSession} ({latencyMs.toFixed(2)}ms)
                        </div>
                      </td>
                      <td className="py-3 px-3 text-right font-mono-num font-bold text-white">
                        ${m.capitalNum.toFixed(1)}M
                      </td>
                      <td className="py-3 px-3 text-right font-mono-num text-slate-300">
                        ${(hydrated.accountEquity / 1e6).toFixed(2)}M
                      </td>
                      <td className="py-3 px-3 text-right font-mono-num text-cyan-300 font-semibold">
                        {m.netLots.toFixed(1)}
                      </td>
                      <td
                        className={`py-3 px-3 text-right font-mono-num font-bold ${
                          m.openPnl >= 0 ? 'text-emerald-400' : 'text-rose-400'
                        }`}
                      >
                        {m.openPnl >= 0 ? '+' : ''}${(m.openPnl / 1000).toFixed(1)}K
                      </td>
                      <td className="py-3 px-3 text-center font-mono-num">
                        <span className="text-white font-semibold">{m.linkedSubs}</span>
                        <span className="text-slate-500 text-[10.5px] block">
                          {loadedSubs.length} loaded
                        </span>
                      </td>
                      <td
                        className={`py-3 px-3 text-right font-mono-num font-semibold ${
                          maxChildDdPct >= hydrated.riskPolicy.maxDailyDdPct * 0.7
                            ? 'text-amber-400'
                            : 'text-emerald-400'
                        }`}
                      >
                        {maxChildDdPct.toFixed(2)}%
                      </td>
                      <td className="py-3 px-3">
                        <div className="flex flex-col gap-1">
                          <span
                            className={`text-[11px] font-semibold ${
                              m.status === 'Active'
                                ? 'text-emerald-400'
                                : m.status === 'Halted'
                                  ? 'text-rose-400'
                                  : 'text-amber-400'
                            }`}
                          >
                            {m.status} · {effectiveHealth}
                          </span>
                          {(openReconCount > 0 || approachingRiskLimit) && (
                            <span className="text-[10px] text-amber-300">
                              {openReconCount > 0
                                ? `${openReconCount} Recon Delta`
                                : 'Risk Warning'}
                            </span>
                          )}
                        </div>
                      </td>
                      <td
                        className="py-3 px-3.5 text-right space-x-1 whitespace-nowrap"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          onClick={() => onInspect({ type: 'master-account', id: m.id })}
                          title="Quick Summary Drawer"
                          className="p-1.5 rounded bg-[#0c1322] hover:bg-slate-800 border border-slate-700 text-slate-300 cursor-pointer align-middle"
                        >
                          <Activity className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onOpenMasterModal(m.id)}
                          title="Edit Master Pool"
                          className="p-1.5 rounded bg-[#0c1322] hover:bg-slate-800 border border-slate-700 text-slate-300 cursor-pointer align-middle"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleOpenWorkspace(m.id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded bg-cyan-600/20 hover:bg-cyan-600 border border-cyan-500/40 text-cyan-300 hover:text-white text-[11px] font-semibold cursor-pointer align-middle"
                        >
                          Open
                          <ArrowUpRight className="w-3 h-3" />
                        </button>
                      </td>
                    </tr>
                  )
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export const FixSessionsView: React.FC<
  Pick<
    MasterAccountViewsProps,
    | 'state'
    | 'onSelectSubView'
    | 'onOpenAddFixModal'
    | 'onTestFixPing'
    | 'onToggleFixSession'
    | 'onDeleteFixSession'
    | 'onInspect'
  >
> = ({
  state,
  onSelectSubView,
  onOpenAddFixModal,
  onTestFixPing,
  onToggleFixSession,
  onDeleteFixSession,
  onInspect,
}) => {
  const q = state.searchQuery.toLowerCase();
  const rows = state.fixSessions.filter(
    (s) =>
      !q ||
      s.name.toLowerCase().includes(q) ||
      s.senderCompId.toLowerCase().includes(q) ||
      s.targetCompId.toLowerCase().includes(q) ||
      s.host.toLowerCase().includes(q)
  );

  return (
    <>
      <ModuleHeader
        title="FIX 4.4 / 5.0 Protocol Sessions"
        subtitle="Low-latency institutional prime broker connectivity, SenderCompID/TargetCompID & RTT heartbeat monitoring"
        badgeText={`${rows.length} Sessions`}
        activeSubView={state.activeSubView}
        onSelectSubView={onSelectSubView}
        onInspect={onInspect}
        actions={
          <button
            type="button"
            onClick={onOpenAddFixModal}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            Provision FIX Session
          </button>
        }
      />
      <div className="glass-card rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#1e293b] text-slate-400 bg-[#0c1322]">
                <th className="py-3 px-4">Session ID</th>
                <th className="py-3 px-4">SenderCompID → TargetCompID</th>
                <th className="py-3 px-4">Socket Endpoint</th>
                <th className="py-3 px-4 text-right">RTT Latency</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1e293b]/70 font-mono-num">
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center font-sans text-slate-400">
                    No FIX sessions match active search.
                  </td>
                </tr>
              ) : (
                rows.map((s) => (
                  <tr
                    key={s.id}
                    onClick={() => onInspect({ type: 'fix-session', id: s.id })}
                    className="hover:bg-[#151f32] cursor-pointer"
                  >
                    <td className="py-3 px-4 font-bold text-cyan-400">{s.name}</td>
                    <td className="py-3 px-4 text-slate-200">
                      {s.senderCompId} →{' '}
                      <span className="text-white font-semibold">{s.targetCompId}</span>
                    </td>
                    <td className="py-3 px-4 text-slate-400">{s.host}</td>
                    <td className="py-3 px-4 text-right text-emerald-400">
                      {s.latencyMs.toFixed(2)}ms
                    </td>
                    <td className="py-3 px-4 font-sans">
                      <span
                        className={`text-xs font-semibold ${
                          s.status === 'Connected' ? 'text-emerald-400' : 'text-rose-400'
                        }`}
                      >
                        {s.status}
                      </span>
                    </td>
                    <td
                      className="py-3 px-4 text-right font-sans space-x-1.5 whitespace-nowrap"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        onClick={() => onTestFixPing(s.id)}
                        className="px-2.5 py-1 rounded bg-[#151f32] hover:bg-slate-800 border border-slate-700 text-[11px] text-cyan-400 cursor-pointer"
                      >
                        Ping 35=1
                      </button>
                      <button
                        type="button"
                        onClick={() => onToggleFixSession(s.id)}
                        className="px-2.5 py-1 rounded bg-[#151f32] hover:bg-slate-800 border border-slate-700 text-[11px] text-slate-200 cursor-pointer"
                      >
                        {s.status === 'Connected' ? 'Disconnect' : 'Connect'}
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteFixSession(s.id)}
                        aria-label={`Delete ${s.name}`}
                        className="p-1 text-slate-400 hover:text-rose-400 cursor-pointer align-middle"
                      >
                        <Trash2 className="w-3.5 h-3.5 inline" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
};

export const SignalFeedsView: React.FC<
  Pick<MasterAccountViewsProps, 'state' | 'onSelectSubView' | 'onToggleSignalFeed' | 'onInspect'>
> = ({ state, onSelectSubView, onToggleSignalFeed, onInspect }) => (
  <>
    <ModuleHeader
      title="Master Signal Ingress Feeds"
      subtitle="ZeroMQ IPC sockets, shared-memory MT5 bridges, FIX drop-copies & webhook ingress adapters"
      badgeText="Ingress Pipeline"
      activeSubView={state.activeSubView}
      onSelectSubView={onSelectSubView}
      onInspect={onInspect}
    />
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {state.signalFeeds.map((f) => (
        <div
          key={f.id}
          onClick={() => onInspect({ type: 'signal-feed', id: f.id })}
          className="glass-card hover:border-cyan-500/40 rounded-xl p-5 flex items-center justify-between gap-4 transition-colors cursor-pointer"
        >
          <div className="space-y-1">
            <h3 className="text-sm font-bold text-white">{f.name}</h3>
            <div className="text-xs font-mono-num text-cyan-400">{f.protocol}</div>
            <div className="text-[11px] font-mono-num text-slate-400">
              Throughput: <strong className="text-slate-200">{f.throughput}</strong> · Hop Latency:{' '}
              <strong className="text-emerald-400">{f.latency}</strong>
            </div>
          </div>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleSignalFeed(f.id);
            }}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap ${
              f.active
                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                : 'bg-slate-800 text-slate-400 border border-slate-700'
            }`}
          >
            {f.active ? 'Enabled' : 'Disabled'}
          </button>
        </div>
      ))}
    </div>
  </>
);

export const ClientOnboardingView: React.FC<
  Pick<
    MasterAccountViewsProps,
    | 'state'
    | 'onSelectSubView'
    | 'onSetOnboardingStep'
    | 'onUpdateOnboardingDraft'
    | 'onCompleteOnboarding'
    | 'onInspect'
  >
> = ({
  state,
  onSelectSubView,
  onSetOnboardingStep,
  onUpdateOnboardingDraft,
  onCompleteOnboarding,
  onInspect,
}) => {
  const step = state.onboardingStep;
  const d = state.onboardingDraft;

  return (
    <>
      <ModuleHeader
        title="Institutional Client Onboarding Wizard"
        subtitle="Provision new Master Strategy Pool, FIX sleeve & automated sub-account risk guardrails"
        badgeText={`Step ${step} of 3`}
        activeSubView={state.activeSubView}
        onSelectSubView={onSelectSubView}
        onInspect={onInspect}
      />
      <div className="glass-card rounded-xl p-6 max-w-3xl space-y-5">
        <div className="flex flex-wrap items-center gap-3 text-xs font-semibold">
          <button
            type="button"
            onClick={() => onSetOnboardingStep(1)}
            className={`px-3 py-1.5 rounded-lg cursor-pointer ${
              step === 1 ? 'bg-cyan-600 text-white' : 'bg-slate-800 text-slate-400'
            }`}
          >
            1. Entity &amp; Master Pool
          </button>
          <span className="text-slate-600">→</span>
          <button
            type="button"
            onClick={() => onSetOnboardingStep(2)}
            className={`px-3 py-1.5 rounded-lg cursor-pointer ${
              step === 2 ? 'bg-cyan-600 text-white' : 'bg-slate-800 text-slate-400'
            }`}
          >
            2. Allocation &amp; Risk Guardrails
          </button>
          <span className="text-slate-600">→</span>
          <button
            type="button"
            onClick={() => onSetOnboardingStep(3)}
            className={`px-3 py-1.5 rounded-lg cursor-pointer ${
              step === 3 ? 'bg-cyan-600 text-white' : 'bg-slate-800 text-slate-400'
            }`}
          >
            3. Review &amp; Deploy
          </button>
        </div>

        {step === 1 && (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="block text-slate-400 mb-1">Institutional Client Entity</label>
                <input
                  value={d.entityName}
                  onChange={(e) => onUpdateOnboardingDraft({ entityName: e.target.value })}
                  className="w-full bg-[#090e1a] border border-slate-700 rounded-lg px-3 py-2 text-white"
                />
              </div>
              <div>
                <label className="block text-slate-400 mb-1">Master Pool Name</label>
                <input
                  value={d.poolName}
                  onChange={(e) => onUpdateOnboardingDraft({ poolName: e.target.value })}
                  className="w-full bg-[#090e1a] border border-slate-700 rounded-lg px-3 py-2 text-white"
                />
              </div>
              <div>
                <label className="block text-slate-400 mb-1">Colocation Data Center</label>
                <select
                  value={d.region}
                  onChange={(e) => onUpdateOnboardingDraft({ region: e.target.value })}
                  className="w-full bg-[#090e1a] border border-slate-700 rounded-lg px-3 py-2 text-white"
                >
                  <option value="LD4">Equinix LD4 (London)</option>
                  <option value="NY4">Equinix NY4 (Secaucus)</option>
                  <option value="TY3">Equinix TY3 (Tokyo)</option>
                </select>
              </div>
              <div>
                <label className="block text-slate-400 mb-1">Initial Committed Capital ($M)</label>
                <input
                  type="number"
                  step="0.5"
                  min="1"
                  value={d.capitalM}
                  onChange={(e) =>
                    onUpdateOnboardingDraft({ capitalM: parseFloat(e.target.value) || 10 })
                  }
                  className="w-full bg-[#090e1a] border border-slate-700 rounded-lg px-3 py-2 text-white font-mono-num"
                />
              </div>
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => onSetOnboardingStep(2)}
                className="px-4 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold cursor-pointer"
              >
                Next: Risk &amp; Allocation →
              </button>
            </div>
          </>
        )}

        {step === 2 && (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="block text-slate-400 mb-1">
                  Default Sub-Account Allocation Engine
                </label>
                <select
                  value={d.allocationMode}
                  onChange={(e) => onUpdateOnboardingDraft({ allocationMode: e.target.value })}
                  className="w-full bg-[#090e1a] border border-slate-700 rounded-lg px-3 py-2 text-white"
                >
                  <option value="Proportional Equity">Proportional Equity</option>
                  <option value="Proportional Balance">Proportional Balance</option>
                  <option value="Risk % Per Trade">Risk % Per Trade</option>
                  <option value="MAM Cash Allocation">MAM Cash Allocation</option>
                  <option value="Fixed Lot">Fixed Lot</option>
                </select>
              </div>
              <div>
                <label className="block text-slate-400 mb-1">
                  Hard Daily Drawdown Kill-Switch (%)
                </label>
                <input
                  type="number"
                  step="0.1"
                  min="0.5"
                  value={d.dailyDdLimit}
                  onChange={(e) =>
                    onUpdateOnboardingDraft({ dailyDdLimit: parseFloat(e.target.value) || 3.5 })
                  }
                  className="w-full bg-[#090e1a] border border-slate-700 rounded-lg px-3 py-2 text-white font-mono-num"
                />
              </div>
            </div>
            <div className="flex justify-between">
              <button
                type="button"
                onClick={() => onSetOnboardingStep(1)}
                className="px-4 py-2 rounded-lg bg-slate-800 text-slate-300 text-xs cursor-pointer"
              >
                ← Back
              </button>
              <button
                type="button"
                onClick={() => onSetOnboardingStep(3)}
                className="px-4 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold cursor-pointer"
              >
                Next: Review Summary →
              </button>
            </div>
          </>
        )}

        {step === 3 && (
          <>
            <div className="bg-[#0c1322] border border-[#1e293b] rounded-lg p-4 space-y-2 text-xs font-mono-num">
              <div className="flex justify-between">
                <span className="text-slate-400">Client Entity:</span>
                <span className="text-white">{d.entityName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Master Pool:</span>
                <span className="text-cyan-400">
                  {d.poolName} ({d.region})
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Committed AUM:</span>
                <span className="text-emerald-400">${d.capitalM.toFixed(1)}M</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Allocation Mode:</span>
                <span className="text-white">{d.allocationMode}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Daily DD Kill-Switch:</span>
                <span className="text-amber-400">{d.dailyDdLimit}%</span>
              </div>
            </div>
            <div className="flex justify-between">
              <button
                type="button"
                onClick={() => onSetOnboardingStep(2)}
                className="px-4 py-2 rounded-lg bg-slate-800 text-slate-300 text-xs cursor-pointer"
              >
                ← Back
              </button>
              <button
                type="button"
                onClick={onCompleteOnboarding}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer"
              >
                <Check className="w-4 h-4" />
                Deploy Master Pool &amp; Sub-Sleeve
              </button>
            </div>
          </>
        )}
      </div>
    </>
  );
};

export const AllocationNodeView: React.FC<
  Pick<MasterAccountViewsProps, 'state' | 'onSelectSubView' | 'onUpdateNodeWeight' | 'onInspect'>
> = ({ state, onSelectSubView, onUpdateNodeWeight, onInspect }) => (
  <>
    <ModuleHeader
      title="Colocated Allocation Compute Nodes"
      subtitle="Bare-metal Equinix LD4 & NY4 execution workers, CPU/RAM load & traffic routing weights"
      badgeText={`${state.nodes.length} Nodes`}
      activeSubView={state.activeSubView}
      onSelectSubView={onSelectSubView}
      onInspect={onInspect}
    />
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {state.nodes.map((n) => (
        <div
          key={n.id}
          onClick={() => onInspect({ type: 'compute-node', id: n.id })}
          className="glass-card hover:border-cyan-500/40 rounded-xl p-5 space-y-3 transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold font-mono-num text-white">{n.id}</h3>
              <p className="text-xs text-slate-400">
                {n.region} · {n.role}
              </p>
            </div>
            <span
              className={`text-xs font-semibold ${
                n.status === 'Online' ? 'text-emerald-400' : 'text-amber-400'
              }`}
            >
              {n.status}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-3 text-xs font-mono-num">
            <div className="bg-[#0c1322] p-2.5 rounded border border-[#1e293b]">
              CPU Load: <strong className="text-emerald-400">{n.cpu}%</strong>
            </div>
            <div className="bg-[#0c1322] p-2.5 rounded border border-[#1e293b]">
              RAM Load: <strong className="text-cyan-400">{n.ram}%</strong>
            </div>
          </div>
          <div onClick={(e) => e.stopPropagation()}>
            <div className="flex justify-between text-xs text-slate-400 mb-1">
              <span>Routing Traffic Weight</span>
              <span className="font-mono-num text-white">{n.weight}%</span>
            </div>
            <input
              type="range"
              min="0"
              max="100"
              value={n.weight}
              onChange={(e) => onUpdateNodeWeight(n.id, parseInt(e.target.value, 10))}
              className="w-full accent-cyan-400 cursor-pointer"
            />
          </div>
        </div>
      ))}
    </div>
  </>
);
