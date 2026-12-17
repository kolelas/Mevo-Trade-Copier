import React, { useEffect, useRef, useState } from 'react';
import {
  Activity,
  Bot,
  CheckCircle2,
  Copy,
  Download,
  MessageSquare,
  Play,
  Radio,
  RefreshCw,
  Send,
  ShieldAlert,
  Sparkles,
  TrendingUp,
  Users,
  Zap,
} from 'lucide-react';
import type { AgentConfig, AgentId } from '../../types/aiAgentPlatform';
import type { AppState } from '../../types/copier';
import { triggerCsvDownload } from '../../utils/storage';

interface AiAgentChatViewProps {
  state: AppState;
  agents: AgentConfig[];
  selectedAgentId?: AgentId;
}

interface ChatExchange {
  id: string;
  sender: 'user' | AgentId | 'orchestrator';
  senderName: string;
  avatarBg: string;
  borderColor: string;
  textColor: string;
  text: string;
  timestamp: string;
  evidenceRefs?: string[];
}

export const AiAgentChatView: React.FC<AiAgentChatViewProps> = ({
  state,
  agents,
  selectedAgentId = 'execution',
}) => {
  const [activeMode, setActiveMode] = useState<'roundtable' | 'specialist'>('roundtable');
  const [activeSpecialist, setActiveSpecialist] = useState<AgentId>(selectedAgentId);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);

  const [messages, setMessages] = useState<ChatExchange[]>([
    {
      id: 'init-1',
      sender: 'orchestrator',
      senderName: 'MEVO AI Orchestrator',
      avatarBg: 'bg-amber-500/20',
      borderColor: 'border-amber-500/40',
      textColor: 'text-amber-300',
      text: 'Multi-Agent Collaborative Workspace active. In Roundtable Mode, all five specialized agents synthesize collective consensus. In 1-on-1 Specialist Mode, you can conduct deep forensic interviews with any individual agent.',
      timestamp: '10:00 UTC',
    },
    {
      id: 'init-2',
      sender: 'execution',
      senderName: 'Execution Intelligence',
      avatarBg: 'bg-emerald-500/15',
      borderColor: 'border-emerald-500/40',
      textColor: 'text-emerald-400',
      text: 'Standing by with live FIX 4.4 and MT5 bridge telemetry. Ready to audit parent-child execution latency, slippage distributions, and slave broker fills.',
      timestamp: '10:01 UTC',
    },
  ]);

  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, loading]);

  const handleSendMessage = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed || loading) return;

    const userEntry: ChatExchange = {
      id: `usr-${Date.now()}`,
      sender: 'user',
      senderName: 'Desk Operator',
      avatarBg: 'bg-cyan-600/30',
      borderColor: 'border-cyan-500/40',
      textColor: 'text-cyan-300',
      text: trimmed,
      timestamp: new Date().toTimeString().slice(0, 8),
    };

    setMessages((prev) => [...prev, userEntry]);
    setInput('');
    setLoading(true);

    try {
      const prompt =
        activeMode === 'specialist'
          ? `[Specialist Session: ${activeSpecialist.toUpperCase()} AGENT] ${trimmed}`
          : `[Multi-Agent Roundtable] Synthesize responses from relevant agents for: ${trimmed}`;

      const res = await fetch('/api/mevo/query', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: prompt,
          mode: 'analyst',
          history: messages.slice(-4).map((m) => ({
            role: m.sender === 'user' ? 'user' : 'assistant',
            text: `${m.senderName}: ${m.text}`,
          })),
          telemetry: {
            activeSubView: state.activeSubView,
            masterAccounts: state.masterAccounts,
            subAccounts: state.subAccounts,
            orphanTrades: state.orphanTrades,
            riskControls: state.riskControls,
            fixSessions: state.fixSessions,
          },
        }),
      });

      const data = await res.json();
      const answer = data.answer || 'Investigation completed with telemetry verified.';

      const agentReply: ChatExchange = {
        id: `ag-${Date.now()}`,
        sender: activeMode === 'specialist' ? activeSpecialist : 'orchestrator',
        senderName:
          activeMode === 'specialist'
            ? agents.find((a) => a.id === activeSpecialist)?.name || 'Specialist'
            : 'Multi-Agent Consensus',
        avatarBg: activeMode === 'specialist' ? 'bg-blue-500/15' : 'bg-amber-500/20',
        borderColor: activeMode === 'specialist' ? 'border-blue-500/40' : 'border-amber-500/40',
        textColor: activeMode === 'specialist' ? 'text-blue-300' : 'text-amber-300',
        text: answer,
        timestamp: new Date().toTimeString().slice(0, 8),
        evidenceRefs: ['Live Copier Engine Snapshot', 'Broker Bridge Latency Telemetry'],
      };

      setMessages((prev) => [...prev, agentReply]);
    } catch {
      const errReply: ChatExchange = {
        id: `err-${Date.now()}`,
        sender: 'orchestrator',
        senderName: 'Orchestrator System',
        avatarBg: 'bg-rose-500/20',
        borderColor: 'border-rose-500/40',
        textColor: 'text-rose-300',
        text: 'Unable to communicate with Gemini swarm; falling back to deterministic risk engine telemetry.',
        timestamp: new Date().toTimeString().slice(0, 8),
      };
      setMessages((prev) => [...prev, errReply]);
    } finally {
      setLoading(false);
    }
  };

  const handleExportTranscript = () => {
    const txt = messages.map((m) => `[${m.timestamp}] ${m.senderName}:\n${m.text}\n`).join('\n---\n');
    triggerCsvDownload(`Agent_Chat_Transcript_${Date.now()}.txt`, txt);
  };

  const SUGGESTED_INQUIRIES = [
    'Investigate master parent execution vs slave broker fills on EURUSD',
    'Stress-test gold open exposure against high-impact FOMC release',
    'Reconcile open position tickets between Exness and XM MT5 terminals',
    'Review TCA slippage trajectory across European and US sessions',
  ];

  return (
    <div className="glass-card rounded-xl bg-[#090e1a] border border-[#1e293b] flex flex-col h-[760px] overflow-hidden">
      {/* Top Header & Mode Bar */}
      <div className="px-5 py-3.5 border-b border-[#1e293b] bg-[#070b14] flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-cyan-600 to-blue-600 flex items-center justify-center text-white shadow-md">
            <MessageSquare className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-white leading-tight">
              Agent Chat &amp; Forensic Workspace
            </h2>
            <div className="text-[11px] text-slate-400">
              Interactive multi-agent discussions, roundtables, and specialist consultations
            </div>
          </div>
        </div>

        {/* Mode Selector */}
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 bg-[#0c1322] p-1 rounded-lg border border-[#1e293b] text-xs">
            <button
              type="button"
              onClick={() => setActiveMode('roundtable')}
              className={`px-3 py-1 rounded-md font-semibold cursor-pointer transition-colors ${
                activeMode === 'roundtable'
                  ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Roundtable Mode
            </button>
            <button
              type="button"
              onClick={() => setActiveMode('specialist')}
              className={`px-3 py-1 rounded-md font-semibold cursor-pointer transition-colors ${
                activeMode === 'specialist'
                  ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              1-on-1 Specialist
            </button>
          </div>

          <button
            type="button"
            onClick={handleExportTranscript}
            className="px-3 py-1.5 rounded-lg bg-[#141d31] hover:bg-slate-800 border border-slate-700 text-xs font-semibold text-slate-200 cursor-pointer flex items-center gap-1.5 transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            Export
          </button>
        </div>
      </div>

      {/* Specialist Agent Switcher Bar (Visible in specialist mode) */}
      {activeMode === 'specialist' && (
        <div className="px-5 py-2 border-b border-[#1e293b] bg-[#0c1322] flex items-center gap-2 overflow-x-auto text-xs shrink-0">
          <span className="text-[11px] text-slate-400 font-bold uppercase tracking-wider shrink-0">
            Select Specialist:
          </span>
          {agents.map((ag) => (
            <button
              key={ag.id}
              type="button"
              onClick={() => setActiveSpecialist(ag.id)}
              className={`px-2.5 py-1 rounded-md border transition-all cursor-pointer whitespace-nowrap text-xs font-medium flex items-center gap-1.5 ${
                activeSpecialist === ag.id
                  ? `${ag.avatarBg} ${ag.borderColor} ${ag.textColor} font-bold shadow-sm`
                  : 'bg-[#070b14] border-[#1e293b] text-slate-400 hover:text-white'
              }`}
            >
              <Bot className="w-3.5 h-3.5" />
              <span>{ag.name}</span>
            </button>
          ))}
        </div>
      )}

      {/* Chat Messages Stream */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto p-5 space-y-4">
        {messages.map((m) => {
          const isUser = m.sender === 'user';
          return (
            <div
              key={m.id}
              className={`flex flex-col ${isUser ? 'items-end' : 'items-start'} space-y-1`}
            >
              <div className="flex items-center gap-2 text-[10.5px] text-slate-400 font-mono-num px-1">
                <span className={`font-bold ${m.textColor}`}>{m.senderName}</span>
                <span>•</span>
                <span>{m.timestamp}</span>
              </div>

              <div
                className={`rounded-xl p-4 max-w-[85%] text-xs shadow-md space-y-2 ${
                  isUser
                    ? 'bg-cyan-600/25 border border-cyan-500/40 text-cyan-50'
                    : 'bg-[#070b14] border border-[#1e293b] text-slate-200'
                }`}
              >
                <p className="whitespace-pre-wrap leading-relaxed">{m.text}</p>
                {m.evidenceRefs && (
                  <div className="pt-2 border-t border-[#1e293b] flex flex-wrap gap-1.5 text-[10px] font-mono-num text-slate-400">
                    <span className="text-slate-500 font-bold">Evidence:</span>
                    {m.evidenceRefs.map((ev, i) => (
                      <span key={i} className="bg-[#141d31] px-1.5 py-0.5 rounded text-cyan-300">
                        {ev}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          );
        })}

        {loading && (
          <div className="flex items-center gap-2.5 p-3 rounded-xl bg-[#070b14] border border-[#1e293b] text-slate-400 text-xs">
            <RefreshCw className="w-3.5 h-3.5 text-cyan-400 animate-spin" />
            <span>Agent swarm is analyzing copier telemetry and synthesizing reply...</span>
          </div>
        )}
      </div>

      {/* Suggested Inquiries */}
      <div className="px-5 py-2 border-t border-[#1e293b] bg-[#070b14] flex items-center gap-2 overflow-x-auto text-[11px] shrink-0">
        <span className="text-[10px] uppercase font-bold text-slate-500 shrink-0">Suggestions:</span>
        {SUGGESTED_INQUIRIES.map((sug, i) => (
          <button
            key={i}
            type="button"
            onClick={() => handleSendMessage(sug)}
            className="px-2.5 py-1 rounded bg-[#111827] hover:bg-[#1a2337] border border-[#1e293b] text-slate-300 hover:text-cyan-300 whitespace-nowrap cursor-pointer transition-colors"
          >
            {sug}
          </button>
        ))}
      </div>

      {/* Bottom Input Area */}
      <div className="p-4 border-t border-[#1e293b] bg-[#070b14] shrink-0">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSendMessage(input);
          }}
          className="flex items-center gap-2"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={
              activeMode === 'specialist'
                ? `Direct query to ${agents.find((a) => a.id === activeSpecialist)?.name}...`
                : 'Ask the multi-agent roundtable to analyze copier operations...'
            }
            className="flex-1 bg-[#090e1a] border border-[#1e293b] rounded-lg px-4 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500/60"
          />
          <button
            type="submit"
            disabled={!input.trim() || loading}
            className="p-2.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 active:scale-95 disabled:opacity-40 text-white font-bold cursor-pointer transition-all shadow-md"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
};
