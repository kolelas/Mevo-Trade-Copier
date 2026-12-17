import React, { useState } from 'react';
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
}) => {
  const [selectedAgentForControl, setSelectedAgentForControl] = useState<AgentId>('execution');

  const TABS: { id: SubViewId; label: string; icon: React.ReactNode; isNew?: boolean }[] = [
    {
      id: 'ai-dashboard',
      label: 'Dashboard',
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

  return (
    <div className="space-y-5">
      {/* Platform Workspace Navigation Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1e293b] pb-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-cyan-600 via-blue-600 to-indigo-600 flex items-center justify-center text-white shadow-lg shadow-cyan-950/50">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-base font-bold text-white tracking-wide">
                MEVO AI AGENT PLATFORM
              </h1>
              <span className="px-2 py-0.5 rounded bg-cyan-500/15 border border-cyan-500/30 text-cyan-300 text-[10px] font-mono-num font-bold">
                Institutional v2.4
              </span>
            </div>
            <p className="text-xs text-slate-400">
              Autonomous multi-agent intelligence, risk governance, and execution forensics
            </p>
          </div>
        </div>

        {/* Navigation Tabs matching screenshot */}
        <div className="flex flex-wrap items-center gap-1.5 bg-[#090e1a] border border-[#1e293b] rounded-xl p-1 text-xs">
          {TABS.map((tab) => {
            const isActive = currentTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onSelectSubView('ai-agent-platform', tab.id)}
                className={`px-3 py-1.5 rounded-lg font-semibold flex items-center gap-1.5 transition-all cursor-pointer relative ${
                  isActive
                    ? 'bg-cyan-600 text-white shadow-md shadow-cyan-950/40'
                    : 'text-slate-400 hover:text-white hover:bg-[#141d31]'
                }`}
              >
                {tab.icon}
                <span>{tab.label}</span>
                {tab.isNew && (
                  <span className="ml-0.5 px-1 py-0.2 rounded bg-cyan-400 text-[8.5px] font-bold text-[#070b14] leading-none">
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
            onSelectSubView('ai-agent-platform', 'ai-control');
          }}
          onApproveRecommendation={(rec) => {
            onApproveRecommendation(rec);
            onShowToast(`Approved recommendation ${rec.id}. Action dispatched.`, 'success');
          }}
          onOpenGlobalAiChat={onOpenGlobalAiChat}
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
          onUpdateAgentConfig={onUpdateAgentConfig}
          onSaveNotification={(msg) => onShowToast(msg, 'success')}
        />
      )}
    </div>
  );
};
