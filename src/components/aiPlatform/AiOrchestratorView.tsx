import React, { useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Bot,
  CheckCircle2,
  Clock,
  Cpu,
  GitBranch,
  Layers,
  Play,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  Zap,
} from 'lucide-react';
import type { AgentConfig, AgentId, OrchestratorPipeline } from '../../types/aiAgentPlatform';
import type { AppState } from '../../types/copier';

interface AiOrchestratorViewProps {
  state: AppState;
  agents: AgentConfig[];
  pipelines: OrchestratorPipeline[];
  onTriggerPipeline: (pipelineId: string) => void;
}

export const AiOrchestratorView: React.FC<AiOrchestratorViewProps> = ({
  state,
  agents,
  pipelines,
  onTriggerPipeline,
}) => {
  const [activePipelineId, setActivePipelineId] = useState<string>(pipelines[0]?.id || '');
  const [runningPipelineId, setRunningPipelineId] = useState<string | null>(null);

  const activePipeline = pipelines.find((p) => p.id === activePipelineId) || pipelines[0];

  const handleRun = (id: string) => {
    setRunningPipelineId(id);
    setTimeout(() => {
      onTriggerPipeline(id);
      setRunningPipelineId(null);
    }, 1800);
  };

  const AGENT_ICON_MAP: Record<AgentId, React.ReactNode> = {
    fundamental: <Activity className="w-3.5 h-3.5 text-blue-400" />,
    sentiment: <Activity className="w-3.5 h-3.5 text-purple-400" />,
    technical: <Activity className="w-3.5 h-3.5 text-cyan-400" />,
    'risk-manager': <ShieldAlert className="w-3.5 h-3.5 text-rose-400" />,
    execution: <Zap className="w-3.5 h-3.5 text-emerald-400" />,
  };

  return (
    <div className="space-y-5">
      {/* Top Orchestration Overview Banner */}
      <div className="glass-card rounded-xl p-5 bg-[#090e1a] border border-[#1e293b] flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-gradient-to-tr from-amber-500/20 to-cyan-500/20 border border-amber-500/40 flex items-center justify-center text-amber-300">
            <GitBranch className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-white leading-tight">
              AI Multi-Agent Orchestrator
            </h2>
            <div className="text-[11px] text-slate-400">
              Coordinated parallel execution pipelines, task routing, and policy triggers across 5 specialised agents
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs font-mono-num">
          <span className="bg-[#111827] px-3 py-1.5 rounded-lg border border-[#1e293b] text-slate-300">
            Active Pipelines: <strong className="text-white">{pipelines.length}</strong>
          </span>
          <span className="bg-[#111827] px-3 py-1.5 rounded-lg border border-[#1e293b] text-slate-300">
            Orchestration Mode: <strong className="text-emerald-400">Deterministic Handoff</strong>
          </span>
        </div>
      </div>

      {/* 2-Column Layout: Pipeline Selector on left, Visual Workflow on right */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Left: Pipelines List */}
        <div className="glass-card rounded-xl p-4 bg-[#090e1a] border border-[#1e293b] space-y-3">
          <div className="text-xs font-bold text-white flex items-center justify-between">
            <span>Orchestration Pipelines</span>
            <span className="text-[10px] text-slate-400 font-mono-num">
              {pipelines.length} configured
            </span>
          </div>

          <div className="space-y-2.5">
            {pipelines.map((pipe) => {
              const isSelected = pipe.id === activePipeline?.id;
              const isRunning = runningPipelineId === pipe.id;
              return (
                <div
                  key={pipe.id}
                  onClick={() => setActivePipelineId(pipe.id)}
                  className={`p-3 rounded-lg border transition-all cursor-pointer space-y-2 ${
                    isSelected
                      ? 'bg-[#0f172a] border-cyan-500/50 shadow-md'
                      : 'bg-[#070b14] border-[#1e293b] hover:bg-[#0c1220]'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-xs text-white leading-tight">
                      {pipe.name}
                    </span>
                    <span
                      className={`text-[9.5px] font-mono-num font-bold px-1.5 py-0.2 rounded uppercase ${
                        pipe.status === 'Completed'
                          ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                          : pipe.status === 'Running' || isRunning
                            ? 'bg-cyan-500/15 text-cyan-300 border border-cyan-500/30 animate-pulse'
                            : 'bg-slate-800 text-slate-400'
                      }`}
                    >
                      {isRunning ? 'Running' : pipe.status}
                    </span>
                  </div>

                  <p className="text-[11px] text-slate-400 line-clamp-2">{pipe.description}</p>

                  <div className="flex items-center justify-between pt-1 border-t border-[#1e293b]/60 text-[10px] font-mono-num text-slate-500">
                    <span>{pipe.trigger}</span>
                    <button
                      type="button"
                      disabled={isRunning}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleRun(pipe.id);
                      }}
                      className="px-2 py-0.5 rounded bg-cyan-600 hover:bg-cyan-500 text-white font-bold cursor-pointer transition-colors flex items-center gap-1 disabled:opacity-50"
                    >
                      {isRunning ? (
                        <RefreshCw className="w-2.5 h-2.5 animate-spin" />
                      ) : (
                        <Play className="w-2.5 h-2.5 fill-current" />
                      )}
                      Run Now
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right: Active Visual Workflow Diagram */}
        {activePipeline && (
          <div className="lg:col-span-2 glass-card rounded-xl p-5 bg-[#090e1a] border border-[#1e293b] space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1e293b] pb-3">
              <div>
                <h3 className="text-sm font-bold text-white">{activePipeline.name}</h3>
                <div className="text-[11px] text-slate-400">
                  Trigger: <span className="font-mono-num text-cyan-300">{activePipeline.trigger}</span>{' '}
                  · Frequency: <span className="text-slate-300">{activePipeline.frequency}</span>
                </div>
              </div>

              <div className="flex items-center gap-2 font-mono-num text-xs">
                <span className="text-slate-400">
                  Runs: <strong className="text-white">{activePipeline.runCount}</strong>
                </span>
                <span>•</span>
                <span className="text-slate-400">
                  Last: <strong className="text-emerald-400">{activePipeline.lastRun}</strong>
                </span>
              </div>
            </div>

            {/* Visual Step-by-Step Flow Nodes */}
            <div className="space-y-3">
              <div className="text-xs font-bold text-white flex items-center gap-2">
                <Layers className="w-4 h-4 text-cyan-400" />
                Pipeline Orchestration Sequence ({activePipeline.steps.length} Stages)
              </div>

              <div className="space-y-3">
                {activePipeline.steps.map((step, idx) => {
                  const agentCfg = agents.find((a) => a.id === step.agentId);
                  const isRunning = runningPipelineId === activePipeline.id && idx === 1;
                  return (
                    <div key={idx} className="relative">
                      {idx > 0 && (
                        <div className="absolute -top-3 left-6 w-0.5 h-3 bg-cyan-500/40" />
                      )}
                      <div className="p-4 rounded-xl bg-[#070b14] border border-[#1e293b] space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2.5">
                            <span className="w-6 h-6 rounded-full bg-cyan-500/20 text-cyan-300 font-bold font-mono-num flex items-center justify-center text-xs">
                              {idx + 1}
                            </span>
                            <div className="flex items-center gap-1.5 font-bold text-white text-xs">
                              {AGENT_ICON_MAP[step.agentId]}
                              <span>{agentCfg?.name || step.agentId}</span>
                            </div>
                          </div>

                          <span
                            className={`text-[10px] font-mono-num font-bold px-2 py-0.5 rounded uppercase flex items-center gap-1 ${
                              isRunning
                                ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 animate-pulse'
                                : step.status === 'Completed'
                                  ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                                  : 'bg-slate-800 text-slate-400'
                            }`}
                          >
                            {isRunning ? (
                              <>
                                <RefreshCw className="w-3 h-3 animate-spin" />
                                Processing
                              </>
                            ) : (
                              <>
                                <CheckCircle2 className="w-3 h-3" />
                                {step.status}
                              </>
                            )}
                          </span>
                        </div>

                        <div className="text-[11.5px] text-slate-300 pl-8">
                          Role: <span className="text-slate-200 font-medium">{step.role}</span>
                        </div>

                        {step.outputSummary && (
                          <div className="ml-8 p-2 rounded bg-[#0c1322] border border-[#1e293b] text-[11px] font-mono-num text-cyan-300">
                            Artifact: {step.outputSummary}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Downstream Actions & Recommendations Engine Link */}
            <div className="p-4 rounded-xl bg-gradient-to-r from-amber-500/10 via-amber-500/5 to-transparent border border-amber-500/25 space-y-1.5">
              <div className="text-xs font-bold text-amber-300 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                Autonomous Downstream Synthesis
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                When all stages complete, the MEVO AI Recommendation Engine cross-validates evidence coverage, enforces consensus rules, and passes any validated action parameters directly to administrator approval queues.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
