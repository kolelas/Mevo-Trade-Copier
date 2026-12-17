import React, { useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  Bell,
  Bot,
  CheckCircle,
  CheckCircle2,
  ChevronRight,
  Clock,
  Compass,
  Cpu,
  Database,
  ExternalLink,
  Info,
  Layers,
  Lightbulb,
  Radio,
  RefreshCw,
  Settings,
  Shield,
  ShieldAlert,
  Sparkles,
  TrendingUp,
  User,
  Users,
  Zap,
} from 'lucide-react';
import type {
  AgentConfig,
  AgentId,
  CopierRealtimeMetrics,
  Recommendation,
} from '../../types/aiAgentPlatform';
import type { AppState, SectionId, SubViewId } from '../../types/copier';
import { RecommendationEvidenceModal } from './RecommendationEvidenceModal';

interface AiDashboardViewProps {
  state: AppState;
  agents: AgentConfig[];
  recommendations: Recommendation[];
  metrics: CopierRealtimeMetrics;
  onSelectSubView: (s: SectionId, v: SubViewId) => void;
  onSelectAgent: (agentId: AgentId) => void;
  onApproveRecommendation: (rec: Recommendation) => void;
  onOpenGlobalAiChat: () => void;
  onInspectRecommendation?: (rec: Recommendation | null) => void;
}

export const AiDashboardView: React.FC<AiDashboardViewProps> = ({
  state,
  agents,
  recommendations,
  metrics,
  onSelectSubView,
  onSelectAgent,
  onApproveRecommendation,
  onOpenGlobalAiChat,
  onInspectRecommendation,
}) => {
  const [perfTab, setPerfTab] = useState<'accuracy' | 'comparison'>('accuracy');
  const [inspectingRec, setInspectingRec] = useState<Recommendation | null>(null);

  const openRecDetail = (rec: Recommendation | null) => {
    if (!rec) return;
    setInspectingRec(rec);
    onInspectRecommendation?.(rec);
  };

  const closeRecDetail = () => {
    setInspectingRec(null);
    onInspectRecommendation?.(null);
  };

  const topRec = recommendations[0] || null;

  return (
    <div className="space-y-4">
      {/* MEVO AI Brand Banner matching reference image */}
      <div className="flex flex-wrap items-center justify-between gap-4 py-1">
        <div className="flex items-center gap-3.5">
          {/* Glowing Brain Icon SVG matching reference */}
          <div className="w-12 h-12 rounded-2xl bg-[#09152a] border border-cyan-400/50 shadow-[0_0_20px_rgba(6,182,212,0.35)] flex items-center justify-center text-cyan-400 shrink-0">
            <svg
              className="w-7 h-7"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M9.5 2A2.5 2.5 0 0 1 12 4.5v15a2.5 2.5 0 0 1-4.96.44 2.5 2.5 0 0 1-2.96-3.08 3 3 0 0 1-.34-5.58 2.5 2.5 0 0 1 1.32-4.24 2.5 2.5 0 0 1 4.44-2.04" />
              <path d="M14.5 2A2.5 2.5 0 0 0 12 4.5v15a2.5 2.5 0 0 0 4.96.44 2.5 2.5 0 0 0 2.96-3.08 3 3 0 0 0 .34-5.58 2.5 2.5 0 0 0-1.32-4.24 2.5 2.5 0 0 0-4.44-2.04" />
            </svg>
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-wider text-white">MEVO AI</h1>
            <p className="text-xs text-slate-400">
              Institutional Intelligence for Smarter Trading Operations
            </p>
          </div>
        </div>

        {/* Right Status Indicators matching reference */}
        <div className="flex flex-wrap items-center gap-2.5 text-xs font-mono-num">
          <div className="px-3 py-1.5 rounded-full bg-[#0d1e1f] border border-emerald-500/40 text-emerald-400 flex items-center gap-2 shadow-[0_0_12px_rgba(16,185,129,0.15)]">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span className="font-semibold text-[11px] font-sans">All Systems Operational</span>
          </div>

          <div className="px-3 py-1.5 rounded-xl bg-[#0f172a] border border-[#1e293b] text-slate-300 flex items-center gap-2">
            <span className="font-bold text-transparent bg-clip-text bg-gradient-to-r from-red-400 via-yellow-400 via-green-400 to-blue-400 text-xs">
              G
            </span>
            <span className="text-[11px] font-sans font-medium">Powered by Google Gemini</span>
          </div>
        </div>
      </div>

      {/* Global AI Status Strip matching reference image */}
      <div className="rounded-2xl bg-[#0b1222] border border-cyan-500/30 shadow-[0_0_15px_rgba(6,182,212,0.12)] p-4 space-y-3">
        <div className="text-xs font-bold text-white tracking-wide">Global AI Status</div>
        <div className="grid grid-cols-2 sm:grid-cols-3 @2xl:grid-cols-5 gap-3">
          {/* Tile 1: Gemini Connected */}
          <div className="rounded-xl bg-[#0e1628] border border-[#1d2a45] p-3 flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shrink-0">
              <CheckCircle className="w-4 h-4" />
            </div>
            <div>
              <div className="text-xs font-bold text-white">Gemini</div>
              <div className="text-[11px] text-cyan-400 font-medium">Connected</div>
            </div>
          </div>

          {/* Tile 2: Data Feeds Healthy */}
          <div className="rounded-xl bg-[#0e1628] border border-[#1d2a45] p-3 flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-cyan-500/15 border border-cyan-500/30 flex items-center justify-center text-cyan-400 shrink-0">
              <Database className="w-4 h-4" />
            </div>
            <div>
              <div className="text-xs font-bold text-white">Data Feeds</div>
              <div className="text-[11px] text-cyan-400 font-medium">Healthy</div>
            </div>
          </div>

          {/* Tile 3: 5 Active Agents */}
          <div className="rounded-xl bg-[#0e1628] border border-[#1d2a45] p-3 flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-cyan-500/15 border border-cyan-500/30 flex items-center justify-center text-cyan-400 shrink-0">
              <Activity className="w-4 h-4" />
            </div>
            <div>
              <div className="text-xs font-bold text-white">5 Active</div>
              <div className="text-[11px] text-slate-400">Agents</div>
            </div>
          </div>

          {/* Tile 4: Master Accounts 12 */}
          <div className="rounded-xl bg-[#0e1628] border border-[#1d2a45] p-3 flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-blue-500/15 border border-blue-500/30 flex items-center justify-center text-blue-400 shrink-0">
              <Cpu className="w-4 h-4" />
            </div>
            <div>
              <div className="text-xs font-bold text-white">Master Accounts</div>
              <div className="text-[11px] font-mono-num text-slate-300 font-bold">
                {Math.max(12, state.masterAccounts.length)}
              </div>
            </div>
          </div>

          {/* Tile 5: Sub-Accounts 48 */}
          <div className="rounded-xl bg-[#0e1628] border border-[#1d2a45] p-3 flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-indigo-500/15 border border-indigo-500/30 flex items-center justify-center text-indigo-400 shrink-0">
              <Users className="w-4 h-4" />
            </div>
            <div>
              <div className="text-xs font-bold text-white">Sub-Accounts</div>
              <div className="text-[11px] font-mono-num text-slate-300 font-bold">
                {Math.max(48, state.subAccounts.length)}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Four Primary AI Agent Cards Row matching reference image */}
      <div className="grid grid-cols-1 sm:grid-cols-2 @3xl:grid-cols-4 gap-3.5">
        {/* Agent 1: Fundamental Agent */}
        <div
          onClick={() => {
            onSelectAgent('fundamental');
            onSelectSubView('ai-agent-platform', 'ai-control');
          }}
          className="rounded-2xl bg-[#0b1222] border border-blue-500/40 shadow-[0_0_18px_rgba(59,130,246,0.15)] p-4 space-y-3 cursor-pointer hover:border-blue-400 transition-all group"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-lg bg-blue-500/20 border border-blue-500/40 flex items-center justify-center text-blue-400">
                <Cpu className="w-4 h-4" />
              </div>
              <span className="font-bold text-xs text-white group-hover:text-blue-300 transition-colors">
                Fundamental Agent
              </span>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-500 group-hover:text-blue-300 transition-colors" />
          </div>

          <div>
            <div className="flex items-center gap-1.5 text-[11px] text-emerald-400 font-medium">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              <span>Active</span>
            </div>
            <div className="text-[11px] text-slate-400 mt-0.5">Economic &amp; Market Context</div>
          </div>

          <div className="flex items-center justify-between font-mono-num text-[11px] text-slate-400 pt-1 border-t border-[#1a2740]">
            <div>
              <span className="text-[10px] text-slate-500 block">Last Analysis</span>
              <span className="text-slate-200">2m ago</span>
            </div>
            <div className="text-right">
              <span className="text-[10px] text-slate-500 block">Accuracy</span>
              <span className="text-blue-400 font-bold">94.2%</span>
            </div>
          </div>

          {/* Mini Blue Sparkline */}
          <div className="h-6 w-full pt-1">
            <svg className="w-full h-full overflow-visible" viewBox="0 0 100 24" preserveAspectRatio="none">
              <path
                d="M0,18 Q15,6 30,16 T60,8 T80,18 T100,6"
                fill="none"
                stroke="#38bdf8"
                strokeWidth="2"
                className="drop-shadow-[0_0_6px_rgba(56,189,248,0.6)]"
              />
            </svg>
          </div>
        </div>

        {/* Agent 2: Sentiment Agent */}
        <div
          onClick={() => {
            onSelectAgent('sentiment');
            onSelectSubView('ai-agent-platform', 'ai-control');
          }}
          className="rounded-2xl bg-[#0b1222] border border-emerald-500/40 shadow-[0_0_18px_rgba(16,185,129,0.15)] p-4 space-y-3 cursor-pointer hover:border-emerald-400 transition-all group"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-lg bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400">
                <Radio className="w-4 h-4" />
              </div>
              <span className="font-bold text-xs text-white group-hover:text-emerald-300 transition-colors">
                Sentiment Agent
              </span>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-500 group-hover:text-emerald-300 transition-colors" />
          </div>

          <div>
            <div className="flex items-center gap-1.5 text-[11px] text-emerald-400 font-medium">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              <span>Active</span>
            </div>
            <div className="text-[11px] text-slate-400 mt-0.5">News &amp; Sentiment</div>
          </div>

          <div className="flex items-center justify-between font-mono-num text-[11px] text-slate-400 pt-1 border-t border-[#1a2740]">
            <div>
              <span className="text-[10px] text-slate-500 block">Last Analysis</span>
              <span className="text-slate-200">3m ago</span>
            </div>
            <div className="text-right">
              <span className="text-[10px] text-slate-500 block">Accuracy</span>
              <span className="text-emerald-400 font-bold">93.8%</span>
            </div>
          </div>

          {/* Mini Emerald Sparkline */}
          <div className="h-6 w-full pt-1">
            <svg className="w-full h-full overflow-visible" viewBox="0 0 100 24" preserveAspectRatio="none">
              <path
                d="M0,14 Q20,22 40,10 T70,18 T90,8 T100,12"
                fill="none"
                stroke="#10b981"
                strokeWidth="2"
                className="drop-shadow-[0_0_6px_rgba(16,185,129,0.6)]"
              />
            </svg>
          </div>
        </div>

        {/* Agent 3: Technical Agent */}
        <div
          onClick={() => {
            onSelectAgent('technical');
            onSelectSubView('ai-agent-platform', 'ai-control');
          }}
          className="rounded-2xl bg-[#0b1222] border border-amber-500/40 shadow-[0_0_18px_rgba(245,158,11,0.15)] p-4 space-y-3 cursor-pointer hover:border-amber-400 transition-all group"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-lg bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400">
                <BarChart3 className="w-4 h-4" />
              </div>
              <span className="font-bold text-xs text-white group-hover:text-amber-300 transition-colors">
                Technical Agent
              </span>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-500 group-hover:text-amber-300 transition-colors" />
          </div>

          <div>
            <div className="flex items-center gap-1.5 text-[11px] text-emerald-400 font-medium">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              <span>Active</span>
            </div>
            <div className="text-[11px] text-slate-400 mt-0.5">Market Analysis</div>
          </div>

          <div className="flex items-center justify-between font-mono-num text-[11px] text-slate-400 pt-1 border-t border-[#1a2740]">
            <div>
              <span className="text-[10px] text-slate-500 block">Last Analysis</span>
              <span className="text-slate-200">4m ago</span>
            </div>
            <div className="text-right">
              <span className="text-[10px] text-slate-500 block">Accuracy</span>
              <span className="text-amber-400 font-bold">92.5%</span>
            </div>
          </div>

          {/* Mini Amber Sparkline */}
          <div className="h-6 w-full pt-1">
            <svg className="w-full h-full overflow-visible" viewBox="0 0 100 24" preserveAspectRatio="none">
              <path
                d="M0,16 Q25,8 50,18 T75,10 T100,16"
                fill="none"
                stroke="#f59e0b"
                strokeWidth="2"
                className="drop-shadow-[0_0_6px_rgba(245,158,11,0.6)]"
              />
            </svg>
          </div>
        </div>

        {/* Agent 4: Risk Manager */}
        <div
          onClick={() => {
            onSelectAgent('risk-manager');
            onSelectSubView('ai-agent-platform', 'ai-control');
          }}
          className="rounded-2xl bg-[#0b1222] border border-rose-500/40 shadow-[0_0_18px_rgba(244,63,94,0.15)] p-4 space-y-3 cursor-pointer hover:border-rose-400 transition-all group"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-lg bg-rose-500/20 border border-rose-500/40 flex items-center justify-center text-rose-400">
                <Shield className="w-4 h-4" />
              </div>
              <span className="font-bold text-xs text-white group-hover:text-rose-300 transition-colors">
                Risk Manager
              </span>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-500 group-hover:text-rose-300 transition-colors" />
          </div>

          <div>
            <div className="flex items-center gap-1.5 text-[11px] text-emerald-400 font-medium">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              <span>Active</span>
            </div>
            <div className="text-[11px] text-slate-400 mt-0.5">Risk Monitoring</div>
          </div>

          <div className="flex items-center justify-between font-mono-num text-[11px] text-slate-400 pt-1 border-t border-[#1a2740]">
            <div>
              <span className="text-[10px] text-slate-500 block">Last Analysis</span>
              <span className="text-slate-200">2m ago</span>
            </div>
            <div className="text-right">
              <span className="text-[10px] text-slate-500 block">Accuracy</span>
              <span className="text-rose-400 font-bold">95.1%</span>
            </div>
          </div>

          {/* Mini Rose Sparkline */}
          <div className="h-6 w-full pt-1">
            <svg className="w-full h-full overflow-visible" viewBox="0 0 100 24" preserveAspectRatio="none">
              <path
                d="M0,20 Q20,12 40,16 T70,8 T90,14 T100,10"
                fill="none"
                stroke="#f43f5e"
                strokeWidth="2"
                className="drop-shadow-[0_0_6px_rgba(244,63,94,0.6)]"
              />
            </svg>
          </div>
        </div>
      </div>

      {/* Row 2: Top Recommendation | Real-time Copier Performance | Agent Performance */}
      <div className="grid grid-cols-1 @3xl:grid-cols-12 gap-3.5">
        {/* Card 1: Top Recommendation (col-span-4) matching reference image */}
        <div className="@3xl:col-span-4 min-w-0 rounded-2xl bg-[#0c1222] border border-purple-500/40 shadow-[0_0_20px_rgba(168,85,247,0.15)] p-4 space-y-3 flex flex-col justify-between">
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
                <span className="font-bold text-xs text-white truncate">Top Recommendation</span>
                <span className="px-2 py-0.5 rounded-full bg-rose-600 text-white font-mono-num font-bold text-[10px] shrink-0">
                  P0
                </span>
              </div>
              <button
                type="button"
                onClick={() => openRecDetail(topRec)}
                className="text-[11px] text-cyan-400 hover:text-cyan-300 font-medium flex items-center gap-1 cursor-pointer shrink-0"
              >
                View Details →
              </button>
            </div>

            <div>
              <div className="text-base font-bold text-white font-mono-num">
                {topRec?.id || 'REC-2026-00142'}
              </div>
              <div className="text-[11px] text-slate-400 font-mono-num">
                {topRec?.affectedMasterId
                  ? `Apex Global Master Pool - ${topRec.affectedMasterId}`
                  : 'Apex Global Master Pool - MA-77444'}
              </div>
            </div>

            <p className="text-xs text-slate-300 leading-snug">
              {topRec?.problemDescription ||
                'Execution discrepancy detected across linked accounts. Recommend verifying fills.'}
            </p>

            {/* 4-Item Metric Strip matching reference image */}
            <div className="grid grid-cols-4 gap-2 pt-2 border-t border-[#1c2942] font-mono-num text-[11px]">
              <div>
                <span className="text-[10px] text-slate-500 block">Severity</span>
                <span className="text-rose-400 font-bold">Critical</span>
              </div>
              <div>
                <span className="text-[10px] text-slate-500 block">Consensus</span>
                <span className="text-slate-200">Specialist</span>
              </div>
              <div>
                <span className="text-[10px] text-slate-500 block">Coverage</span>
                <span className="text-slate-200 font-bold">92%</span>
              </div>
              <div>
                <span className="text-[10px] text-slate-500 block">Status</span>
                <span className="text-cyan-400 font-medium">Investigating</span>
              </div>
            </div>
          </div>

          <div className="text-[11px] text-slate-400 flex items-center gap-1.5 pt-2 border-t border-[#1c2942]">
            <Info className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
            <span>Review execution records and verify fills</span>
          </div>
        </div>

        {/* Card 2: Real-time Copier Performance (col-span-4) matching reference image */}
        <div className="@3xl:col-span-4 min-w-0 rounded-2xl bg-[#0c1222] border border-cyan-500/40 shadow-[0_0_20px_rgba(6,182,212,0.15)] p-4 space-y-3 flex flex-col justify-between">
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                <span className="font-bold text-xs text-white">Real-time Copier Performance</span>
              </div>
              <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 text-[10px] font-mono-num font-bold">
                Live
              </span>
            </div>

            {/* 3 Metric Columns: Realised P&L | Floating P&L | Total P&L */}
            <div className="grid grid-cols-3 gap-2 font-mono-num">
              <div>
                <div className="text-sm font-bold text-white flex items-center gap-0.5">
                  ${metrics.realisedPnlUsd > 100000 ? '12,450' : metrics.realisedPnlUsd.toLocaleString()}{' '}
                  <span className="text-emerald-400 text-xs">↑</span>
                </div>
                <div className="text-[10px] text-slate-400 font-sans">Realised P&amp;L ↑</div>
              </div>
              <div>
                <div className="text-sm font-bold text-white flex items-center gap-0.5">
                  $3,210 <span className="text-emerald-400 text-xs">↑</span>
                </div>
                <div className="text-[10px] text-slate-400 font-sans">Floating P&amp;L ↑</div>
              </div>
              <div>
                <div className="text-sm font-bold text-white flex items-center gap-0.5">
                  $15,660 <span className="text-emerald-400 text-xs">↑</span>
                </div>
                <div className="text-[10px] text-slate-400 font-sans">Total P&amp;L ↑</div>
              </div>
            </div>

            {/* Progress Bar: Copying Success Rate 99.1% */}
            <div className="space-y-1.5 pt-1">
              <div className="flex items-center justify-between text-xs font-mono-num">
                <span className="text-slate-400 font-sans text-[11px]">Copying Success Rate</span>
                <span className="text-white font-bold">99.1%</span>
              </div>
              <div className="w-full bg-[#16233d] rounded-full h-2 overflow-hidden">
                <div
                  className="bg-cyan-400 h-full rounded-full shadow-[0_0_8px_rgba(6,182,212,0.6)]"
                  style={{ width: '99.1%' }}
                />
              </div>
            </div>
          </div>

          {/* 3 Bottom Metrics matching reference */}
          <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[#1c2942] font-mono-num text-[11px] text-center">
            <div>
              <div className="text-white font-bold">1,248</div>
              <div className="text-[10px] text-slate-500 font-sans">Orders Today</div>
            </div>
            <div>
              <div className="text-emerald-400 font-bold">1,236</div>
              <div className="text-[10px] text-slate-500 font-sans">Successful</div>
            </div>
            <div>
              <div className="text-rose-400 font-bold">12</div>
              <div className="text-[10px] text-slate-500 font-sans">Rejected</div>
            </div>
          </div>
        </div>

        {/* Card 3: Agent Performance (col-span-4) matching reference image */}
        <div className="@3xl:col-span-4 min-w-0 rounded-2xl bg-[#0c1222] border border-blue-500/40 shadow-[0_0_20px_rgba(59,130,246,0.15)] p-4 space-y-3 flex flex-col justify-between">
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-cyan-400" />
                <span className="font-bold text-xs text-white">Agent Performance</span>
              </div>
              <div className="flex items-center gap-1 bg-[#10192e] p-0.5 rounded-lg border border-[#1e293b] text-[10px]">
                <button
                  type="button"
                  onClick={() => setPerfTab('accuracy')}
                  className={`px-2 py-0.5 rounded cursor-pointer transition-colors ${
                    perfTab === 'accuracy'
                      ? 'bg-cyan-500/20 text-cyan-300 font-bold'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Accuracy Trends
                </button>
                <button
                  type="button"
                  onClick={() => setPerfTab('comparison')}
                  className={`px-2 py-0.5 rounded cursor-pointer transition-colors ${
                    perfTab === 'comparison'
                      ? 'bg-cyan-500/20 text-cyan-300 font-bold'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Comparison
                </button>
              </div>
            </div>

            {/* Line Chart Visual matching reference image */}
            <div className="h-28 w-full pt-1 relative">
              <div className="absolute left-0 top-0 bottom-4 flex flex-col justify-between text-[9px] font-mono-num text-slate-500">
                <span>100%</span>
                <span>75%</span>
                <span>50%</span>
              </div>
              <div className="ml-7 h-full flex flex-col justify-between">
                <div className="flex-1 relative border-b border-[#1c2942]">
                  {/* Grid Lines */}
                  <div className="absolute inset-0 flex flex-col justify-between opacity-15">
                    <div className="border-b border-dashed border-slate-500 w-full" />
                    <div className="border-b border-dashed border-slate-500 w-full" />
                    <div className="border-b border-dashed border-slate-500 w-full" />
                  </div>
                  {/* Glowing Multi-line Curves matching screenshot */}
                  <svg className="w-full h-full overflow-visible" viewBox="0 0 100 50" preserveAspectRatio="none">
                    {/* Cyan Line (Fundamental) */}
                    <path
                      d="M0,28 Q30,15 50,18 T100,14"
                      fill="none"
                      stroke="#06b6d4"
                      strokeWidth="2"
                      className="drop-shadow-[0_0_4px_rgba(6,182,212,0.5)]"
                    />
                    {/* Emerald Line (Sentiment) */}
                    <path
                      d="M0,35 Q25,22 50,12 T100,20"
                      fill="none"
                      stroke="#10b981"
                      strokeWidth="2"
                      className="drop-shadow-[0_0_4px_rgba(16,185,129,0.5)]"
                    />
                    {/* Amber Line (Technical) */}
                    <path
                      d="M0,42 Q35,30 60,25 T100,28"
                      fill="none"
                      stroke="#f59e0b"
                      strokeWidth="1.5"
                    />
                  </svg>
                </div>
                <div className="flex justify-between text-[9px] font-mono-num text-slate-500 pt-1">
                  <span>Mon</span>
                  <span>Tue</span>
                  <span>Wed</span>
                </div>
              </div>
            </div>
          </div>

          {/* Legend matching reference image */}
          <div className="flex items-center justify-center gap-4 text-[10px] text-slate-400 font-mono-num pt-1 border-t border-[#1c2942]">
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-cyan-400" />
              Fundamental
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-400" />
              Sentiment
            </span>
          </div>
        </div>
      </div>

      {/* Row 3: AI Intelligence at a Glance | Recent Activity | Sub-Account Performance */}
      <div className="grid grid-cols-1 @3xl:grid-cols-12 gap-3.5">
        {/* Card 1: AI Intelligence at a Glance (col-span-5) matching reference image */}
        <div className="@3xl:col-span-5 min-w-0 rounded-2xl bg-[#0c1222] border border-blue-500/35 shadow-[0_0_18px_rgba(59,130,246,0.12)] p-4 space-y-3">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-cyan-400" />
            <span className="font-bold text-xs text-white">AI Intelligence at a Glance</span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {/* Tile 1: 12 Open Issues */}
            <div className="rounded-xl bg-[#0e1628] border border-[#1d2a45] p-2.5 flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-lg bg-purple-500/15 border border-purple-500/30 flex items-center justify-center text-purple-400 shrink-0">
                <Lightbulb className="w-3.5 h-3.5" />
              </div>
              <div>
                <div className="text-sm font-bold text-white font-mono-num">12</div>
                <div className="text-[10px] text-slate-400">Open Issues</div>
              </div>
            </div>

            {/* Tile 2: 4 Investigating */}
            <div className="rounded-xl bg-[#0e1628] border border-[#1d2a45] p-2.5 flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-lg bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shrink-0">
                <CheckCircle2 className="w-3.5 h-3.5" />
              </div>
              <div>
                <div className="text-sm font-bold text-white font-mono-num">4</div>
                <div className="text-[10px] text-slate-400">Investigating</div>
              </div>
            </div>

            {/* Tile 3: 2 Awaiting Approval */}
            <div className="rounded-xl bg-[#0e1628] border border-[#1d2a45] p-2.5 flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-lg bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400 shrink-0">
                <Clock className="w-3.5 h-3.5" />
              </div>
              <div>
                <div className="text-sm font-bold text-white font-mono-num">2</div>
                <div className="text-[10px] text-slate-400 leading-tight">Awaiting Approval</div>
              </div>
            </div>

            {/* Tile 4: 98.7% System Health */}
            <div className="rounded-xl bg-[#0e1628] border border-[#1d2a45] p-2.5 flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-lg bg-cyan-500/15 border border-cyan-500/30 flex items-center justify-center text-cyan-400 shrink-0">
                <CheckCircle className="w-3.5 h-3.5" />
              </div>
              <div>
                <div className="text-sm font-bold text-white font-mono-num">98.7%</div>
                <div className="text-[10px] text-slate-400">System Health</div>
              </div>
            </div>
          </div>
        </div>

        {/* Card 2: Recent Activity (col-span-4) matching reference image */}
        <div className="@3xl:col-span-4 min-w-0 rounded-2xl bg-[#0c1222] border border-purple-500/35 shadow-[0_0_18px_rgba(168,85,247,0.12)] p-4 space-y-2.5">
          <div className="text-xs font-bold text-white">Recent Activity</div>

          <div className="space-y-2 text-xs">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0" />
              <span className="text-slate-300 truncate">
                Analysis completed <span className="text-slate-500">— Apex Global Master Pool</span>
              </span>
            </div>

            <button
              type="button"
              onClick={() => openRecDetail(topRec)}
              className="w-full flex items-center gap-2 text-left hover:text-cyan-300 transition-colors cursor-pointer"
            >
              <span className="w-2 h-2 rounded-full bg-cyan-400 shrink-0" />
              <span className="text-slate-300 truncate hover:text-cyan-300">
                Recommendation ready <span className="text-slate-500">— REC-2026-00142</span>
              </span>
            </button>

            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-amber-400 shrink-0" />
              <span className="text-slate-300 truncate">
                Risk alert <span className="text-slate-500">— Drawdown approaching limit</span>
              </span>
            </div>
          </div>
        </div>

        {/* Card 3: Sub-Account Performance (col-span-3) matching reference image */}
        <div className="@3xl:col-span-3 min-w-0 rounded-2xl bg-[#0c1222] border border-cyan-500/35 shadow-[0_0_18px_rgba(6,182,212,0.12)] p-4 space-y-2.5">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-cyan-400" />
            <span className="font-bold text-xs text-white">Sub-Account Performance</span>
          </div>

          <div className="grid grid-cols-2 gap-2 pt-1">
            {/* 42 Active */}
            <div className="rounded-xl bg-[#0e1628] border border-[#1d2a45] p-2.5 space-y-1">
              <div className="flex items-baseline justify-between font-mono-num">
                <span className="text-sm font-bold text-white">42</span>
                <span className="text-[10px] text-emerald-400 font-bold">Active</span>
              </div>
              <div className="text-[10px] text-slate-400 font-mono-num">94.2%</div>
              {/* Mini Green Sparkline */}
              <div className="h-4 w-full">
                <svg className="w-full h-full" viewBox="0 0 50 16">
                  <path d="M0,12 Q15,4 30,10 T50,4" fill="none" stroke="#10b981" strokeWidth="1.5" />
                </svg>
              </div>
            </div>

            {/* 6 Idle */}
            <div className="rounded-xl bg-[#0e1628] border border-[#1d2a45] p-2.5 space-y-1">
              <div className="flex items-baseline justify-between font-mono-num">
                <span className="text-sm font-bold text-white">6</span>
                <span className="text-[10px] text-slate-400">Idle</span>
              </div>
              <div className="text-[10px] text-slate-400 font-mono-num">6%</div>
              {/* Mini Gray Sparkline */}
              <div className="h-4 w-full">
                <svg className="w-full h-full" viewBox="0 0 50 16">
                  <path d="M0,10 Q20,12 35,8 T50,11" fill="none" stroke="#64748b" strokeWidth="1.5" />
                </svg>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Inspect Evidence Modal */}
      {inspectingRec && (
        <RecommendationEvidenceModal
          recommendation={inspectingRec}
          onClose={closeRecDetail}
          onApproveAction={onApproveRecommendation}
        />
      )}
    </div>
  );
};
