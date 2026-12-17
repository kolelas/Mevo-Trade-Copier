import React from 'react';
import {
  Activity,
  BarChart3,
  Bot,
  ChevronDown,
  Cpu,
  GitBranch,
  Layers,
  LayoutGrid,
  RefreshCw,
  Settings,
  ShieldCheck,
  Sparkles,
  Users,
  X,
  Zap,
} from 'lucide-react';
import { NAV_SECTIONS } from '../data/defaults';
import type { SectionId, SubViewId } from '../types/copier';

interface SidebarProps {
  activeSection: SectionId;
  activeSubView: SubViewId;
  expandedGroups: Record<SectionId, boolean>;
  globalCopying: boolean;
  emergencyHalted: boolean;
  latency: number;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onToggleGroup: (id: SectionId) => void;
  onSelectSubView: (sectionId: SectionId, subViewId: SubViewId) => void;
  onRequestReset: () => void;
  onOpenAiChat?: () => void;
}

const SECTION_ICONS: Record<SectionId, React.ReactNode> = {
  dashboard: <LayoutGrid className="w-4 h-4" />,
  'master-accounts': <Users className="w-4 h-4" />,
  'sub-accounts': <Layers className="w-4 h-4" />,
  'execution-engine': <Zap className="w-4 h-4" />,
  'allocation-engine': <GitBranch className="w-4 h-4" />,
  'risk-compliance': <ShieldCheck className="w-4 h-4" />,
  reconciliation: <RefreshCw className="w-4 h-4" />,
  'reporting-analytics': <BarChart3 className="w-4 h-4" />,
  'system-settings': <Settings className="w-4 h-4" />,
  'ai-agent-platform': <Bot className="w-4 h-4" />,
};

export const Sidebar: React.FC<SidebarProps> = ({
  activeSection,
  activeSubView,
  expandedGroups,
  globalCopying,
  emergencyHalted,
  latency,
  mobileOpen,
  onCloseMobile,
  onToggleGroup,
  onSelectSubView,
  onRequestReset,
  onOpenAiChat,
}) => {
  const statusText = emergencyHalted
    ? 'SYSTEM STATUS: HALTED'
    : globalCopying
      ? 'SYSTEM STATUS: OPERATIONAL'
      : 'SYSTEM STATUS: STANDBY';
  const statusTextClass = emergencyHalted
    ? 'text-red-400'
    : globalCopying
      ? 'text-emerald-400'
      : 'text-amber-400';
  const dotClass = emergencyHalted
    ? 'bg-red-500 animate-ping'
    : globalCopying
      ? 'bg-emerald-400 animate-pulse-dot'
      : 'bg-amber-400';

  return (
    <>
      {mobileOpen && (
        <div
          onClick={onCloseMobile}
          className="fixed inset-0 bg-black/75 z-30 lg:hidden"
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed lg:static inset-y-0 left-0 z-40 w-72 shrink-0 bg-[#0b111f] border-r border-[#1e293b] flex flex-col transform transition-transform duration-200 ease-out ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        {/* Brand Header */}
        <div className="p-4 border-b border-[#1e293b] flex items-center justify-between">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-cyan-500/20 to-blue-600/20 border border-cyan-400/40 flex items-center justify-center shadow-inner shrink-0">
              <Cpu className="w-5 h-5 text-cyan-400" />
            </div>
            <div className="min-w-0">
              <div className="text-sm font-bold tracking-wider text-white truncate">
                MEVO TRADE COPIER
              </div>
              <div className="text-[10.5px] font-medium text-slate-400 truncate">
                Institutional Suite
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation menu"
            className="lg:hidden p-1.5 text-slate-400 hover:text-white rounded-md cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* MEVO AI Quick Ribbon at top of open navigation */}
        <div className="p-2 border-b border-[#1e293b] bg-gradient-to-r from-amber-500/10 via-amber-500/5 to-cyan-500/10">
          <button
            type="button"
            onClick={() => {
              if (mobileOpen) onCloseMobile();
              onOpenAiChat?.();
            }}
            className="w-full flex items-center justify-between px-3 py-2 rounded-lg bg-[#141a29] hover:bg-amber-500/15 border border-amber-500/35 hover:border-amber-400 text-amber-300 transition-all cursor-pointer shadow-sm group text-left"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-6 h-6 rounded-md bg-amber-400/20 border border-amber-400/40 flex items-center justify-center shrink-0">
                <Sparkles className="w-3.5 h-3.5 text-amber-300 group-hover:scale-110 transition-transform" />
              </div>
              <div className="min-w-0">
                <div className="text-[11px] font-bold text-amber-200 leading-tight">
                  MEVO AI Assistant
                </div>
                <div className="text-[9.5px] text-slate-400 truncate">Right-panel operations chat</div>
              </div>
            </div>
            <span className="text-[9px] font-mono-num font-bold px-1.5 py-0.5 rounded bg-amber-400/20 text-amber-300 border border-amber-400/30 uppercase shrink-0">
              OPEN
            </span>
          </button>
        </div>

        {/* Live Telemetry Connection Indicator */}
        <div className="px-4 py-3 border-b border-[#1e293b] bg-[#090e1a]/70">
          <div className="flex items-center gap-2">
            <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${dotClass}`} />
            <span className={`text-[11px] font-bold tracking-wide ${statusTextClass}`}>
              {statusText}
            </span>
          </div>
          <div className="text-[11px] text-slate-400 font-mono-num mt-0.5 pl-4 flex items-center justify-between">
            <span>({latency.toFixed(2)}ms avg latency)</span>
            <span className="text-[10px] text-cyan-400/80 flex items-center gap-1">
              <Activity className="w-3 h-3" />
              {emergencyHalted ? 'HALTED' : globalCopying ? 'SYNCED' : 'PAUSED'}
            </span>
          </div>
        </div>

        {/* Navigation Menu Label */}
        <div className="px-4 pt-3 pb-1.5 text-[11px] font-semibold text-slate-500 flex items-center justify-between">
          <span>Navigation Menu</span>
          <span className="text-[10px] text-slate-600 font-mono-num">10 Modules</span>
        </div>

        {/* Collapsible Menu */}
        <nav className="flex-1 overflow-y-auto px-2 pb-4 space-y-1 text-xs" aria-label="Copier modules">
          {NAV_SECTIONS.map((sec) => {
            const isExpanded = expandedGroups[sec.id];
            const isSectionActive = activeSection === sec.id;
            return (
              <div key={sec.id} className="rounded-lg overflow-hidden">
                <button
                  type="button"
                  onClick={() => onToggleGroup(sec.id)}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-md text-left transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 ${
                    isSectionActive
                      ? 'text-cyan-400 bg-cyan-500/10 font-semibold'
                      : 'text-slate-300 hover:bg-[#111827] hover:text-white font-medium'
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <span className={isSectionActive ? 'text-cyan-400' : 'text-slate-400'}>
                      {SECTION_ICONS[sec.id]}
                    </span>
                    <span className="text-[11.5px] truncate">{sec.label}</span>
                  </span>
                  <ChevronDown
                    className={`w-3.5 h-3.5 text-slate-500 transition-transform duration-150 shrink-0 ${
                      isExpanded ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {isExpanded && (
                  <div className="mt-0.5 ml-3 pl-3 border-l border-[#1e293b] space-y-0.5 py-1">
                    {sec.items.map((item) => {
                      const active = activeSubView === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => onSelectSubView(sec.id, item.id)}
                          className={`w-full text-left px-3 py-1.5 rounded-r-md text-[11.5px] transition-all cursor-pointer block focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-cyan-500 ${
                            active
                              ? 'nav-item-active font-semibold'
                              : 'text-slate-400 hover:text-slate-200 hover:bg-[#111827]/70'
                          }`}
                        >
                          {item.label}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </nav>

        {/* Bottom Node & Reset Footer */}
        <div className="p-3 border-t border-[#1e293b] bg-[#080c17] text-[11px] text-slate-400 flex items-center justify-between">
          <span className="font-mono-num text-slate-400">FIX 4.4 · LD4-CORE</span>
          <button
            type="button"
            onClick={onRequestReset}
            className="text-[11px] text-slate-400 hover:text-cyan-400 underline cursor-pointer"
          >
            Reset Demo
          </button>
        </div>
      </aside>
    </>
  );
};
