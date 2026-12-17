import React, { useEffect, useState } from 'react';
import {
  Activity,
  Bot,
  Compass,
  GitBranch,
  LayoutDashboard,
  MessageSquare,
  Sliders,
  Sparkles,
} from 'lucide-react';
import type {
  AgentConfig,
  AgentId,
  AnalysisRun,
  CopierRealtimeMetrics,
  OrchestratorPipeline,
  Recommendation,
} from '../../types/aiAgentPlatform';
import type { AppState, SectionId, SubViewId } from '../../types/copier';
import { AiAnalysisCentreView } from './AiAnalysisCentreView';
import { AiAgentChatView } from './AiAgentChatView';
import { AiAgentControlView } from './AiAgentControlView';
import { AiDashboardView } from './AiDashboardView';
import { AiOrchestratorView } from './AiOrchestratorView';

interface AiAgentPlatformWorkspaceProps {
  state: AppState;
  activeSubView: SubViewId;
  agents: AgentConfig[];
  recommendations: Recommendation[];
  analysisRuns: AnalysisRun[];
  pipelines: OrchestratorPipeline[];
  metrics: CopierRealtimeMetrics;
  onSelectSubView: (s: SectionId, v: SubViewId) => void;
  onUpdateAgentConfig: (id: AgentId, patch: Partial<AgentConfig>) => void;
  onAddAnalysisRun: (run: AnalysisRun) => void;
  onTriggerPipeline: (pipelineId: string) => void;
  onApproveRecommendation: (rec: Recommendation) => void;
  onOpenGlobalAiChat: () => void;
  onShowToast: (msg: string, type?: 'success' | 'warning' | 'error' | 'info') => void;
  onSelectAgentContext?: (agentId: AgentId) => void;
  onInspectRecommendation?: (rec: Recommendation | null) => void;
}

export const AiAgentPlatformWorkspace: React.FC<AiAgentPlatformWorkspaceProps> = ({
  state,
  activeSubView,
  agents,
  recommendations,
  analysisRuns,
  pipelines,
  metrics,
  onSelectSubView,
  onUpdateAgentConfig,
  onAddAnalysisRun,
  onTriggerPipeline,
  onApproveRecommendation,
  onOpenGlobalAiChat,
  onShowToast,
  onSelectAgentContext,
  onInspectRecommendation,
}) => {
  const [selectedAgentForControl, setSelectedAgentForControl] = useState<AgentId>('execution');
  const [timeStr, setTimeStr] = useState('15:42:17');

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setTimeStr(now.toTimeString().slice(0, 8));
    };
    updateTime();
    const timer = setInterval(updateTime, 1000);
    return () => clearInterval(timer);
  }, []);

  const TABS: { id: SubViewId; label: string; icon: React.ReactNode; isNew?: boolean }[] = [
    {
      id: 'ai-dashboard',
      label: 'AI Intelligence Dashboard',
      icon: <LayoutDashboard className="w-3.5 h-3.5" />,
    },
    {
      id: 'ai-analysis',
      label: 'Analysis Centre',
      icon: <Compass className="w-3.5 h-3.5" />,
    },
    {
      id: 'ai-chat',
      label: 'Agent Chat',
      icon: <MessageSquare className="w-3.5 h-3.5" />,
      isNew: true,
    },
    {
      id: 'ai-orchestrator',
      label: 'Orchestrator',
      icon: <GitBranch className="w-3.5 h-3.5" />,
      isNew: true,
    },
    {
      id: 'ai-control',
      label: 'Agent Control',
      icon: <Sliders className="w-3.5 h-3.5" />,
    },
  ];

  const currentTab = TABS.some((t) => t.id === activeSubView) ? activeSubView : 'ai-dashboard';
  const activeTabMeta = TABS.find((t) => t.id === currentTab) || TABS[0];

  return (
    <div className="space-y-4">
      {/* Top Breadcrumb & Live Clock Strip matching reference image */}
      <div className="flex flex-wrap items-center justify-between gap-3 text-xs border-b border-[#1c2942] pb-2">
        <div className="flex items-center gap-2 text-slate-400">
          <span className="font-semibold text-slate-300">AI Agent Platform</span>
          <span className="text-slate-600">›</span>
          <span className="text-cyan-300 font-bold">{activeTabMeta.label}</span>
        </div>

        {/* Center Live Capsule matching reference image */}
        <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-[#0a1e24] border border-cyan-500/40 text-cyan-300 text-[11px] font-mono-num font-bold shadow-[0_0_12px_rgba(6,182,212,0.18)]">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          <span>Live - {timeStr}</span>
        </div>

        {/* Navigation Tabs matching reference */}
        <div className="flex flex-wrap items-center gap-1 bg-[#0c1424] border border-[#1e2a42] rounded-xl p-1 text-xs">
          {TABS.map((tab) => {
            const isActive = currentTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onSelectSubView('ai-agent-platform', tab.id)}
                className={`px-3 py-1 rounded-lg font-semibold flex items-center gap-1.5 transition-all cursor-pointer relative ${
                  isActive
                    ? 'bg-cyan-600 text-white shadow-md shadow-cyan-950/40'
                    : 'text-slate-400 hover:text-white hover:bg-[#141d31]'
                }`}
              >
                {tab.icon}
                <span>{tab.label.replace('AI Intelligence ', '')}</span>
                {tab.isNew && (
                  <span className="ml-0.5 px-1 py-0.2 rounded bg-cyan-400 text-[8px] font-bold text-[#070b14] leading-none">
                    NEW
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* View Switcher */}
      {currentTab === 'ai-dashboard' && (
        <AiDashboardView
          state={state}
          agents={agents}
          recommendations={recommendations}
          metrics={metrics}
          onSelectSubView={onSelectSubView}
          onSelectAgent={(id) => {
            setSelectedAgentForControl(id);
            onSelectAgentContext?.(id);
            onSelectSubView('ai-agent-platform', 'ai-control');
          }}
          onApproveRecommendation={(rec) => {
            onApproveRecommendation(rec);
            onShowToast(`Approved recommendation ${rec.id}. Action dispatched.`, 'success');
          }}
          onOpenGlobalAiChat={onOpenGlobalAiChat}
          onInspectRecommendation={onInspectRecommendation}
        />
      )}

      {currentTab === 'ai-analysis' && (
        <AiAnalysisCentreView
          state={state}
          agents={agents}
          analysisRuns={analysisRuns}
          onAddAnalysisRun={(run) => {
            onAddAnalysisRun(run);
            onShowToast(`Multi-agent investigation ${run.id} completed.`, 'success');
          }}
        />
      )}

      {currentTab === 'ai-chat' && (
        <AiAgentChatView
          state={state}
          agents={agents}
          selectedAgentId={selectedAgentForControl}
        />
      )}

      {currentTab === 'ai-orchestrator' && (
        <AiOrchestratorView
          state={state}
          agents={agents}
          pipelines={pipelines}
          onTriggerPipeline={(id) => {
            onTriggerPipeline(id);
            onShowToast(`Pipeline execution completed. Downstream artifacts verified.`, 'success');
          }}
        />
      )}

      {currentTab === 'ai-control' && (
        <AiAgentControlView
          state={state}
          agents={agents}
          selectedAgentId={selectedAgentForControl}
          onSelectAgentContext={onSelectAgentContext}
          onUpdateAgentConfig={onUpdateAgentConfig}
          onSaveNotification={(msg) => onShowToast(msg, 'success')}
        />
      )}
    </div>
  );
};
