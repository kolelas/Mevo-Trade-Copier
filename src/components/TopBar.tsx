import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  Menu,
  Search,
  Sparkles,
  UserCheck,
  X,
} from 'lucide-react';
import type { AppState, SectionId, SubViewId } from '../types/copier';
import {
  searchGlobalPlatform,
  type GlobalSearchHit,
  type MatchKind,
} from '../utils/smartSearch';

interface TopBarProps {
  state: AppState;
  searchQuery: string;
  globalCopying: boolean;
  emergencyHalted: boolean;
  mevoAlertCount?: number;
  onOpenMobileSidebar: () => void;
  onSearchChange: (val: string) => void;
  onSelectSearchHit: (hit: GlobalSearchHit) => void;
  onToggleMasterExecution: () => void;
  onOpenEmergencyModal: () => void;
  onSelectSubView: (section: SectionId, subView: SubViewId) => void;
  onRearmSystem: () => void;
  onOpenMevo: () => void;
}

function GlobalMatchBadge({ kind, pct }: { kind: MatchKind; pct: number }) {
  if (kind === 'exact' || kind === 'prefix') {
    return (
      <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/35 text-[10px] font-mono-num text-emerald-300 font-semibold">
        Exact
      </span>
    );
  }
  if (kind === 'contains' || kind === 'alias') {
    return (
      <span className="px-1.5 py-0.5 rounded bg-cyan-500/15 border border-cyan-500/35 text-[10px] font-mono-num text-cyan-300 font-semibold">
        Match
      </span>
    );
  }
  return (
    <span className="px-1.5 py-0.5 rounded bg-amber-500/15 border border-amber-500/35 text-[10px] font-mono-num text-amber-300 font-semibold">
      Similar · {pct}%
    </span>
  );
}

const CATEGORY_STYLE: Record<string, string> = {
  'Master Pool': 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30',
  'Sub-Account': 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30',
  Position: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  Order: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
  'FIX Session': 'bg-violet-500/15 text-violet-300 border-violet-500/30',
  Symbol: 'bg-slate-500/20 text-slate-200 border-slate-600',
  Node: 'bg-teal-500/15 text-teal-300 border-teal-500/30',
  Reconciliation: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  'Signal Feed': 'bg-blue-500/15 text-blue-300 border-blue-500/30',
  Report: 'bg-slate-600/20 text-slate-300 border-slate-600',
  Operator: 'bg-purple-500/15 text-purple-300 border-purple-500/30',
  Trade: 'bg-emerald-500/10 text-emerald-300 border-emerald-500/25',
  Module: 'bg-amber-400/10 text-amber-200 border-amber-500/30',
};

const QUICK_SEARCH_PRESETS = ['MA-77401', 'XAUUSD', 'LMAX', 'Rejected', 'Orphan', 'GOLD'];

export const TopBar: React.FC<TopBarProps> = ({
  state,
  searchQuery,
  globalCopying,
  emergencyHalted,
  mevoAlertCount = 0,
  onOpenMobileSidebar,
  onSearchChange,
  onSelectSearchHit,
  onToggleMasterExecution,
  onOpenEmergencyModal,
  onSelectSubView,
  onRearmSystem,
  onOpenMevo,
}) => {
  const [searchPopupOpen, setSearchPopupOpen] = useState(false);
  const searchWrapRef = useRef<HTMLDivElement>(null);

  const hits = useMemo(
    () => searchGlobalPlatform(searchQuery, state, 16),
    [searchQuery, state]
  );

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (searchWrapRef.current && !searchWrapRef.current.contains(e.target as Node)) {
        setSearchPopupOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSearchPopupOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSearchPopupOpen(true);
  };

  const handlePickHit = (hit: GlobalSearchHit) => {
    onSelectSearchHit(hit);
    setSearchPopupOpen(false);
  };

  const hasExactHits = hits.some(
    (h) => h.match.kind === 'exact' || h.match.kind === 'prefix' || h.match.kind === 'contains'
  );

  return (
    <>
      <header className="sticky top-0 z-30 bg-[#0b111f]/95 backdrop-blur-md border-b border-[#1e293b] px-4 lg:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
        {/* Left: Mobile Hamburger + Interactive Global Search */}
        <div className="flex items-center gap-3 flex-1 min-w-[260px] max-w-xl">
          <button
            type="button"
            onClick={onOpenMobileSidebar}
            aria-label="Open navigation menu"
            className="lg:hidden p-2 rounded-lg bg-[#111827] border border-[#1e293b] text-slate-300 hover:text-white cursor-pointer"
          >
            <Menu className="w-5 h-5" />
          </button>

          <div ref={searchWrapRef} className="relative flex-1">
            <form onSubmit={handleSearchSubmit} className="relative flex items-center">
              <button
                type="submit"
                aria-label="Execute global search"
                title="Search platform (Enter)"
                className="absolute left-2 top-1/2 -translate-y-1/2 p-1.5 rounded-md text-slate-400 hover:text-cyan-300 hover:bg-[#1a2438] transition-colors cursor-pointer"
              >
                <Search className="w-4 h-4" />
              </button>
              <input
                type="text"
                value={searchQuery}
                onFocus={() => {
                  if (searchQuery.trim()) setSearchPopupOpen(true);
                }}
                onChange={(e) => {
                  const val = e.target.value;
                  onSearchChange(val);
                  if (val.trim().length >= 1) {
                    setSearchPopupOpen(true);
                  } else {
                    setSearchPopupOpen(false);
                  }
                }}
                placeholder="Search pools, orders, positions, FIX, symbols, trades (Enter or 🔍)..."
                className="w-full bg-[#111827] border border-[#1e293b] focus:border-cyan-500/70 focus:outline-none rounded-lg pl-10 pr-16 py-2 text-xs text-slate-200 placeholder-slate-500 transition-colors"
              />
              {searchQuery ? (
                <button
                  type="button"
                  onClick={() => {
                    onSearchChange('');
                    setSearchPopupOpen(false);
                  }}
                  aria-label="Clear search"
                  className="absolute right-11 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-white text-xs cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              ) : null}
              <button
                type="submit"
                aria-label="Submit search"
                className="absolute right-1.5 top-1/2 -translate-y-1/2 px-2 py-1 rounded bg-[#182235] hover:bg-cyan-600/25 border border-[#2a364d] text-[10px] font-mono-num text-cyan-300 cursor-pointer transition-colors"
              >
                Go
              </button>
            </form>

            {/* Floating Global Search Results Popup */}
            {searchPopupOpen && (
              <div
                role="dialog"
                aria-label="Global search results"
                className="absolute left-0 right-0 top-full mt-2 z-50 bg-[#0b1019] border border-[#273349] rounded-xl shadow-2xl shadow-black/80 overflow-hidden"
              >
                <div className="px-3.5 py-2 bg-[#0f1623] border-b border-[#1e293b] flex items-center justify-between gap-2 text-[11px]">
                  <div className="flex items-center gap-2 text-slate-300 min-w-0">
                    <Search className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                    {searchQuery.trim() ? (
                      <span className="truncate">
                        Results for <strong className="text-white">"{searchQuery.trim()}"</strong>{' '}
                        <span className="font-mono-num text-slate-400">({hits.length})</span>
                      </span>
                    ) : (
                      <span>Quick Platform Search</span>
                    )}
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {searchQuery.trim() && hits.length > 0 && !hasExactHits && (
                      <span className="text-[10px] text-amber-300 font-medium">
                        Closest similar matches
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => setSearchPopupOpen(false)}
                      aria-label="Close search popup"
                      className="text-slate-400 hover:text-white cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {!searchQuery.trim() ? (
                  <div className="p-3.5 space-y-2.5">
                    <div className="text-[11px] text-slate-400">
                      Type an account ID, ticker, order ID, FIX target, status, or keyword (e.g.{' '}
                      <span className="text-slate-200">gold</span>,{' '}
                      <span className="text-slate-200">rej</span>,{' '}
                      <span className="text-slate-200">orphan</span>) and press Enter or click{' '}
                      <span className="text-cyan-300">🔍</span>.
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {QUICK_SEARCH_PRESETS.map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => {
                            onSearchChange(preset);
                            setSearchPopupOpen(true);
                          }}
                          className="px-2.5 py-1 rounded-md bg-[#131b2b] hover:bg-[#1b263d] border border-[#243045] text-[11px] font-mono-num text-cyan-300 cursor-pointer"
                        >
                          {preset}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : hits.length === 0 ? (
                  <div className="p-4 text-center space-y-2">
                    <div className="text-xs font-semibold text-slate-200">
                      No exact or closely related records matched "{searchQuery.trim()}".
                    </div>
                    <div className="text-[11px] text-slate-400">
                      Try a master ID (<span className="font-mono-num text-cyan-300">MA-77401</span>
                      ), ticker (<span className="font-mono-num text-cyan-300">XAUUSD</span>,{' '}
                      <span className="font-mono-num text-cyan-300">BTC</span>), order status (
                      <span className="font-mono-num text-cyan-300">Rejected</span>), or module name.
                    </div>
                  </div>
                ) : (
                  <div className="max-h-[380px] overflow-y-auto divide-y divide-[#172033]">
                    {hits.map((hit) => (
                      <button
                        key={hit.uid}
                        type="button"
                        onClick={() => handlePickHit(hit)}
                        className="w-full text-left px-3.5 py-2.5 hover:bg-[#141d2e] transition-colors flex items-center justify-between gap-3 cursor-pointer group"
                      >
                        <div className="min-w-0 space-y-0.5">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span
                              className={`px-1.5 py-0.5 rounded border text-[10px] font-semibold ${
                                CATEGORY_STYLE[hit.category] ??
                                'bg-slate-700/30 text-slate-300 border-slate-600'
                              }`}
                            >
                              {hit.category}
                            </span>
                            <GlobalMatchBadge kind={hit.match.kind} pct={hit.match.similarityPct} />
                            <span className="text-xs font-semibold text-white group-hover:text-cyan-300 truncate">
                              {hit.title}
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-400 truncate">{hit.subtitle}</div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <span className="text-[11px] font-mono-num text-slate-300">
                            {hit.meta}
                          </span>
                          <ArrowUpRight className="w-3.5 h-3.5 text-slate-500 group-hover:text-cyan-300" />
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Right: MEVO AI + Master Execution Switch + Emergency Flatten + Admin Profile */}
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onOpenMevo}
            title="Open MEVO AI Operations Intelligence (Ctrl/Cmd + J)"
            className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-[#0c1424] hover:bg-cyan-500/15 border border-cyan-500/40 text-xs font-semibold text-cyan-300 transition-colors cursor-pointer whitespace-nowrap shrink-0 shadow-sm shadow-cyan-500/10"
          >
            <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
            <span>MEVO AI</span>
            {mevoAlertCount > 0 && (
              <span className="px-1.5 py-0.5 rounded bg-cyan-400 text-[#090e1a] font-mono-num text-[10px] font-bold leading-none">
                {mevoAlertCount}
              </span>
            )}
          </button>

          <div className="flex items-center gap-2.5 bg-[#111827] border border-[#1e293b] rounded-lg px-3 py-1.5">
            <button
              type="button"
              onClick={onToggleMasterExecution}
              role="switch"
              aria-checked={globalCopying && !emergencyHalted}
              aria-label="Master Execution Switch"
              className={`relative inline-flex h-5 w-10 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 ${
                emergencyHalted
                  ? 'bg-red-600'
                  : globalCopying
                    ? 'bg-emerald-500'
                    : 'bg-amber-500'
              }`}
            >
              <span
                className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                  globalCopying && !emergencyHalted ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
            <div className="leading-tight whitespace-nowrap">
              <div className="text-[11px] font-semibold text-slate-200">
                Master Execution Switch
              </div>
              <div
                className={`text-[10px] font-mono-num font-bold ${
                  emergencyHalted
                    ? 'text-red-400'
                    : globalCopying
                      ? 'text-emerald-400'
                      : 'text-amber-400'
                }`}
              >
                {emergencyHalted
                  ? 'GLOBAL COPYING: HALTED'
                  : globalCopying
                    ? 'GLOBAL COPYING: ACTIVE'
                    : 'GLOBAL COPYING: PAUSED'}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenEmergencyModal}
            className="flex items-center gap-2 bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 active:scale-[0.99] text-white font-bold text-xs px-4 py-2.5 rounded-lg shadow-lg shadow-red-950/50 border border-red-400/40 transition-all cursor-pointer whitespace-nowrap shrink-0"
          >
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>GLOBAL EMERGENCY FLATTEN</span>
          </button>

          <button
            type="button"
            onClick={() => onSelectSubView('system-settings', 'user-roles')}
            title="Manage RBAC & Permissions"
            className="hidden sm:flex items-center gap-2.5 pl-2 border-l border-[#1e293b] cursor-pointer hover:opacity-90 text-left"
          >
            <div className="w-8 h-8 rounded-full bg-slate-800 border border-cyan-500/40 flex items-center justify-center text-cyan-400 shrink-0">
              <UserCheck className="w-4 h-4" />
            </div>
            <div className="leading-tight whitespace-nowrap">
              <div className="text-xs font-semibold text-slate-200">Institutional Admin</div>
              <div className="text-[10px] text-cyan-400/80">Tier-1 Desk</div>
            </div>
          </button>
        </div>
      </header>

      {emergencyHalted && (
        <div className="bg-red-950/90 border-b border-red-500/50 px-6 py-2.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-xs text-red-200">
            <AlertTriangle className="w-4 h-4 text-red-400 shrink-0" />
            <span className="font-bold uppercase tracking-wider text-red-400">
              CRITICAL HALT ACTIVE:
            </span>
            <span>
              All linked sub-accounts flattened. Outbound FIX & MT5 bridge order routing suspended
              by operator kill-switch.
            </span>
          </div>
          <button
            type="button"
            onClick={onRearmSystem}
            className="bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold px-3.5 py-1.5 rounded-md transition-colors cursor-pointer whitespace-nowrap"
          >
            Re-Arm Execution Engine
          </button>
        </div>
      )}
    </>
  );
};
