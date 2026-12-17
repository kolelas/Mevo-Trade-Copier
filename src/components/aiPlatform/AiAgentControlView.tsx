import React, { useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Bot,
  CheckCircle2,
  Cpu,
  DollarSign,
  Radio,
  Save,
  ShieldAlert,
  ShieldCheck,
  Sliders,
  TrendingUp,
  Wrench,
  Zap,
} from 'lucide-react';
import type { AgentConfig, AgentId, AutonomyLevel } from '../../types/aiAgentPlatform';
import type { AppState } from '../../types/copier';

interface AiAgentControlViewProps {
  state: AppState;
  agents: AgentConfig[];
  selectedAgentId?: AgentId;
  onSelectAgentContext?: (id: AgentId) => void;
  onUpdateAgentConfig: (id: AgentId, patch: Partial<AgentConfig>) => void;
  onSaveNotification?: (msg: string) => void;
}

export const AiAgentControlView: React.FC<AiAgentControlViewProps> = ({
  state,
  agents,
  selectedAgentId = 'risk-manager',
  onSelectAgentContext,
  onUpdateAgentConfig,
  onSaveNotification,
}) => {
  const [activeId, setActiveId] = useState<AgentId>(selectedAgentId);

  React.useEffect(() => {
    setActiveId(selectedAgentId);
    const target = agents.find((a) => a.id === selectedAgentId);
    if (target) {
      setFormModel(target.model);
      setFormAutonomy(target.autonomyLevel);
      setFormInstructions(target.instructions);
      setFormBudgetCap(target.budgetCapUsd);
      setFormScope(target.monitoringScope);
      setFormFreq(target.analysisFrequency);
      setFormAlert(target.alertThreshold);
      setFormEnabled(target.enabled);
    }
  }, [selectedAgentId, agents]);

  const activeAgent = agents.find((a) => a.id === activeId) || agents[0];

  const [formModel, setFormModel] = useState(activeAgent.model);
  const [formAutonomy, setFormAutonomy] = useState<AutonomyLevel>(activeAgent.autonomyLevel);
  const [formInstructions, setFormInstructions] = useState(activeAgent.instructions);
  const [formBudgetCap, setFormBudgetCap] = useState(activeAgent.budgetCapUsd);
  const [formScope, setFormScope] = useState(activeAgent.monitoringScope);
  const [formFreq, setFormFreq] = useState(activeAgent.analysisFrequency);
  const [formAlert, setFormAlert] = useState(activeAgent.alertThreshold);
  const [formEnabled, setFormEnabled] = useState(activeAgent.enabled);

  // Sync form when activeId changes
  const handleSelectAgent = (id: AgentId) => {
    setActiveId(id);
    onSelectAgentContext?.(id);
    const target = agents.find((a) => a.id === id) || agents[0];
    setFormModel(target.model);
    setFormAutonomy(target.autonomyLevel);
    setFormInstructions(target.instructions);
    setFormBudgetCap(target.budgetCapUsd);
    setFormScope(target.monitoringScope);
    setFormFreq(target.analysisFrequency);
    setFormAlert(target.alertThreshold);
    setFormEnabled(target.enabled);
  };

  const handleSave = () => {
    onUpdateAgentConfig(activeId, {
      model: formModel,
      autonomyLevel: formAutonomy,
      instructions: formInstructions,
      budgetCapUsd: formBudgetCap,
      monitoringScope: formScope,
      analysisFrequency: formFreq,
      alertThreshold: formAlert,
      enabled: formEnabled,
    });
    onSaveNotification?.(`Updated configuration for ${activeAgent.name}.`);
  };

  const AGENT_ICON_MAP: Record<AgentId, React.ReactNode> = {
    fundamental: <TrendingUp className="w-4 h-4 text-blue-400" />,
    sentiment: <Radio className="w-4 h-4 text-purple-400" />,
    technical: <Activity className="w-4 h-4 text-cyan-400" />,
    'risk-manager': <ShieldAlert className="w-4 h-4 text-rose-400" />,
    execution: <Zap className="w-4 h-4 text-emerald-400" />,
  };

  const AUTONOMY_LEVELS: { level: AutonomyLevel; title: string; desc: string }[] = [
    {
      level: 1,
      title: 'Level 1 — OBSERVE',
      desc: 'Agents monitor live copier telemetry and report observations only. No actions proposed.',
    },
    {
      level: 2,
      title: 'Level 2 — ANALYSE & RECOMMEND',
      desc: 'Agents analyze cross-account data and formulate evidence-backed recommendations for review.',
    },
    {
      level: 3,
      title: 'Level 3 — PREPARE & REQUEST APPROVAL',
      desc: 'Agents prepare executable action parameters (e.g. pause sub, heal orphan) requiring one-click operator signoff.',
    },
    {
      level: 4,
      title: 'Level 4 — RESTRICTED AUTOMATION',
      desc: 'Explicitly authorized, low-impact policy actions (e.g. routine sync) execute automatically. Hard risk guards never bypassed.',
    },
  ];

  return (
    <div className="space-y-5">
      {/* Top Banner */}
      <div className="glass-card rounded-xl p-5 bg-[#090e1a] border border-[#1e293b] flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-gradient-to-tr from-cyan-600 to-blue-600 flex items-center justify-center text-white shadow-md">
            <Sliders className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-white leading-tight">
              Agent Control &amp; Governance Centre
            </h2>
            <div className="text-[11px] text-slate-400">
              Granular administrative control over Gemini model selection, autonomy levels, system prompts, and budgets
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={handleSave}
          className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 active:scale-95 text-white font-bold text-xs cursor-pointer shadow-lg shadow-emerald-950/40 flex items-center gap-2 transition-all"
        >
          <Save className="w-4 h-4" />
          Save Changes
        </button>
      </div>

      {/* 2-Column: Agent Selector Sidebar on Left, Detailed Config on Right */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
        {/* Left Column: Agent Selector List */}
        <div className="glass-card rounded-xl p-4 bg-[#090e1a] border border-[#1e293b] space-y-2">
          <div className="text-xs font-bold text-slate-400 uppercase tracking-wider px-1">
            Agents ({agents.length})
          </div>

          <div className="space-y-1.5">
            {agents.map((ag) => {
              const active = ag.id === activeId;
              return (
                <button
                  key={ag.id}
                  type="button"
                  onClick={() => handleSelectAgent(ag.id)}
                  className={`w-full text-left p-3 rounded-lg border transition-all cursor-pointer space-y-1 ${
                    active
                      ? `${ag.avatarBg} ${ag.borderColor} shadow-md`
                      : 'bg-[#070b14] border-[#1e293b] hover:bg-[#0c1220]'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      {AGENT_ICON_MAP[ag.id]}
                      <span className="font-bold text-xs text-white">{ag.name}</span>
                    </div>
                    <span
                      className={`w-2 h-2 rounded-full ${
                        ag.enabled ? 'bg-emerald-400' : 'bg-slate-600'
                      }`}
                    />
                  </div>
                  <div className="flex items-center justify-between text-[10.5px] font-mono-num text-slate-400">
                    <span>{ag.model}</span>
                    <span className="text-cyan-300">Lvl {ag.autonomyLevel}</span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right 3 Columns: Configuration Form */}
        <div className="lg:col-span-3 glass-card rounded-xl p-6 bg-[#090e1a] border border-[#1e293b] space-y-6 text-xs">
          {/* Agent Header & Status Toggle */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#1e293b] pb-4">
            <div className="flex items-center gap-3">
              <div
                className={`w-10 h-10 rounded-xl ${activeAgent.avatarBg} border ${activeAgent.borderColor} flex items-center justify-center`}
              >
                {AGENT_ICON_MAP[activeAgent.id]}
              </div>
              <div>
                <h3 className="text-base font-bold text-white leading-tight">
                  {activeAgent.name}
                </h3>
                <div className="text-xs text-slate-400 font-mono-num">{activeAgent.role}</div>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <label className="flex items-center gap-2 cursor-pointer">
                <span className="text-xs text-slate-300 font-semibold">Agent Status:</span>
                <input
                  type="checkbox"
                  checked={formEnabled}
                  onChange={(e) => setFormEnabled(e.target.checked)}
                  className="w-4 h-4 text-emerald-600 rounded bg-[#070b14] border-[#1e293b]"
                />
                <span
                  className={`text-xs font-mono-num font-bold ${
                    formEnabled ? 'text-emerald-400' : 'text-slate-500'
                  }`}
                >
                  {formEnabled ? 'ENABLED' : 'PAUSED'}
                </span>
              </label>
            </div>
          </div>

          {/* Model Selection & Budget */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="font-bold text-white flex items-center gap-1.5">
                <Cpu className="w-3.5 h-3.5 text-cyan-400" />
                Underlying Gemini Model
              </label>
              <select
                value={formModel}
                onChange={(e) =>
                  setFormModel(
                    e.target.value as 'gemini-flash-lite-latest' | 'gemini-3.5-flash-lite' | 'gemini-3.5-pro'
                  )
                }
                className="w-full rounded-lg bg-[#070b14] border border-[#1e293b] p-2.5 text-white focus:outline-none focus:border-cyan-500"
              >
                <option value="gemini-flash-lite-latest">
                  gemini-flash-lite-latest (Ultra Low Latency · Routine Telemetry)
                </option>
                <option value="gemini-3.5-flash-lite">
                  gemini-3.5-flash-lite (Recommended · Fast Structured Analysis)
                </option>
                <option value="gemini-3.5-pro">
                  gemini-3.5-pro (Deep Quantitative Reasoning · Risk Audit)
                </option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="font-bold text-white flex items-center gap-1.5">
                <DollarSign className="w-3.5 h-3.5 text-emerald-400" />
                Monthly API Budget Cap (USD)
              </label>
              <input
                type="number"
                value={formBudgetCap}
                onChange={(e) => setFormBudgetCap(Number(e.target.value))}
                className="w-full rounded-lg bg-[#070b14] border border-[#1e293b] p-2.5 text-white font-mono-num focus:outline-none focus:border-cyan-500"
              />
              <div className="text-[10.5px] font-mono-num text-slate-400">
                Currently used: ${activeAgent.budgetUsedUsd.toFixed(2)} (
                {((activeAgent.budgetUsedUsd / formBudgetCap) * 100).toFixed(1)}%)
              </div>
            </div>
          </div>

          {/* Autonomy Level Matrix */}
          <div className="space-y-2">
            <label className="font-bold text-white flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-amber-400" />
              Autonomy Level Configuration
            </label>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {AUTONOMY_LEVELS.map((lvl) => (
                <div
                  key={lvl.level}
                  onClick={() => setFormAutonomy(lvl.level)}
                  className={`p-3 rounded-xl border transition-all cursor-pointer space-y-1 ${
                    formAutonomy === lvl.level
                      ? 'bg-cyan-500/15 border-cyan-500/50 text-white'
                      : 'bg-[#070b14] border-[#1e293b] text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <div className="font-bold text-xs flex items-center justify-between">
                    <span>{lvl.title}</span>
                    {formAutonomy === lvl.level && (
                      <span className="text-[10px] text-cyan-300 font-mono-num font-bold">
                        ACTIVE
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] leading-relaxed text-slate-300">{lvl.desc}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Instructions & System Prompt */}
          <div className="space-y-1.5">
            <label className="font-bold text-white flex items-center gap-1.5">
              <Bot className="w-3.5 h-3.5 text-cyan-400" />
              Agent Specialized Instructions &amp; Directive
            </label>
            <textarea
              rows={4}
              value={formInstructions}
              onChange={(e) => setFormInstructions(e.target.value)}
              className="w-full rounded-lg bg-[#070b14] border border-[#1e293b] p-3 text-white text-xs font-mono leading-relaxed focus:outline-none focus:border-cyan-500"
            />
          </div>

          {/* Monitoring Scope & Trigger Thresholds */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <label className="font-bold text-white">Monitoring Scope</label>
              <input
                type="text"
                value={formScope}
                onChange={(e) => setFormScope(e.target.value)}
                className="w-full rounded-lg bg-[#070b14] border border-[#1e293b] p-2.5 text-white text-xs focus:outline-none focus:border-cyan-500"
              />
            </div>

            <div className="space-y-1.5">
              <label className="font-bold text-white">Analysis Frequency</label>
              <input
                type="text"
                value={formFreq}
                onChange={(e) => setFormFreq(e.target.value)}
                className="w-full rounded-lg bg-[#070b14] border border-[#1e293b] p-2.5 text-white text-xs focus:outline-none focus:border-cyan-500"
              />
            </div>

            <div className="space-y-1.5">
              <label className="font-bold text-white">Alert Threshold</label>
              <input
                type="text"
                value={formAlert}
                onChange={(e) => setFormAlert(e.target.value)}
                className="w-full rounded-lg bg-[#070b14] border border-[#1e293b] p-2.5 text-white text-xs focus:outline-none focus:border-cyan-500"
              />
            </div>
          </div>

          {/* Permitted Tools Matrix */}
          <div className="space-y-2 pt-2 border-t border-[#1e293b]">
            <label className="font-bold text-white flex items-center gap-1.5">
              <Wrench className="w-3.5 h-3.5 text-cyan-400" />
              Permitted Tools &amp; Data Access
            </label>
            <div className="flex flex-wrap gap-2 font-mono-num text-[11px]">
              {activeAgent.permittedTools.map((t) => (
                <span
                  key={t}
                  className="px-2.5 py-1 rounded bg-[#070b14] border border-[#1e293b] text-cyan-300 font-semibold"
                >
                  {t}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
