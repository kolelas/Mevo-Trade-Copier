import React from 'react';
import { ArrowLeft } from 'lucide-react';
import type { SectionId, SubViewId } from '../types/copier';
import type { InspectionTarget } from './InspectionDrawer';

interface ModuleHeaderProps {
  title: string;
  subtitle: string;
  badgeText?: string;
  activeSubView: SubViewId;
  onSelectSubView: (section: SectionId, subView: SubViewId) => void;
  onInspect?: (target: InspectionTarget) => void;
  actions?: React.ReactNode;
}

export const ModuleHeader: React.FC<ModuleHeaderProps> = ({
  title,
  subtitle,
  badgeText = 'Active',
  activeSubView,
  onSelectSubView,
  onInspect,
  actions,
}) => {
  return (
    <div className="glass-card rounded-xl p-4 lg:p-5 flex flex-wrap items-center justify-between gap-4">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="text-base lg:text-lg font-bold text-white tracking-wide text-balance">
            {title}
          </h1>
          <button
            type="button"
            onClick={() =>
              onInspect?.({
                type: 'module-status',
                title,
                badgeText,
                subtitle,
                subView: activeSubView,
              })
            }
            title="Inspect module status & engine telemetry"
            className="text-xs font-mono-num text-cyan-400 hover:text-cyan-300 hover:underline cursor-pointer"
          >
            · {badgeText}
          </button>
        </div>
        <p className="text-xs text-slate-400 mt-1">{subtitle}</p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {actions}
        {activeSubView !== 'live-overview' && (
          <button
            type="button"
            onClick={() => onSelectSubView('dashboard', 'live-overview')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#151f32] hover:bg-slate-800 border border-slate-700 text-xs font-medium text-slate-200 cursor-pointer whitespace-nowrap"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Live Overview
          </button>
        )}
      </div>
    </div>
  );
};
