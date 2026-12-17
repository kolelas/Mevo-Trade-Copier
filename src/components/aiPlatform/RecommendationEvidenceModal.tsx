import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Database,
  ExternalLink,
  FileCheck,
  ShieldAlert,
  X,
} from 'lucide-react';
import type { Recommendation } from '../../types/aiAgentPlatform';

interface RecommendationEvidenceModalProps {
  recommendation: Recommendation | null;
  onClose: () => void;
  onApproveAction?: (recommendation: Recommendation) => void;
}

export const RecommendationEvidenceModal: React.FC<RecommendationEvidenceModalProps> = ({
  recommendation,
  onClose,
  onApproveAction,
}) => {
  if (!recommendation) return null;

  const sevColors: Record<string, string> = {
    'SEV-0': 'bg-rose-500/20 text-rose-300 border-rose-500/40',
    'SEV-1': 'bg-amber-500/20 text-amber-300 border-amber-500/40',
    'SEV-2': 'bg-yellow-500/20 text-yellow-300 border-yellow-500/40',
    'SEV-3': 'bg-blue-500/20 text-blue-300 border-blue-500/40',
    INFO: 'bg-slate-500/20 text-slate-300 border-slate-500/40',
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="bg-[#0b111f] border border-[#1e293b] rounded-2xl w-full max-w-4xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-5 border-b border-[#1e293b] bg-[#070b14] flex items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono-num font-bold text-amber-400 text-sm">
                {recommendation.id}
              </span>
              <span
                className={`px-2 py-0.5 rounded text-[10.5px] font-mono-num font-bold border uppercase ${
                  sevColors[recommendation.severity] || 'text-slate-300'
                }`}
              >
                {recommendation.severity}
              </span>
              <span className="px-2 py-0.5 rounded bg-cyan-500/15 border border-cyan-500/30 text-cyan-300 text-[10.5px] font-medium">
                {recommendation.category}
              </span>
              <span className="px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-[10.5px] font-medium">
                Consensus: {recommendation.consensus}
              </span>
            </div>
            <h2 className="text-base font-bold text-white leading-snug">
              {recommendation.title}
            </h2>
            <div className="text-xs text-slate-400 flex flex-wrap items-center gap-3 font-mono-num pt-1">
              <span>Created: {recommendation.createdAt}</span>
              <span>•</span>
              <span>Reviewer: {recommendation.assignedReviewer}</span>
              <span>•</span>
              <span className="text-emerald-400">
                Calibrated Confidence: {recommendation.calibratedConfidence}%
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 space-y-6 overflow-y-auto flex-1 text-xs">
          {/* Summary & Description */}
          <div className="glass-card rounded-xl p-4 space-y-2 bg-[#090e1a]">
            <div className="font-bold text-white flex items-center gap-2">
              <FileCheck className="w-4 h-4 text-cyan-400" />
              Incident &amp; Problem Overview
            </div>
            <p className="text-slate-300 leading-relaxed">
              {recommendation.problemDescription}
            </p>
          </div>

          {/* Evidence Coverage & Validator */}
          <div className="glass-card rounded-xl p-4 space-y-3 bg-[#090e1a]">
            <div className="flex items-center justify-between">
              <div className="font-bold text-white flex items-center gap-2">
                <Database className="w-4 h-4 text-emerald-400" />
                Verified Evidence Ledger (Traceable Provenance)
              </div>
              <div className="flex items-center gap-2 font-mono-num">
                <span className="text-slate-400 text-[11px]">Evidence Coverage:</span>
                <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-bold text-xs border border-emerald-500/30">
                  {recommendation.evidenceCoveragePct}% ({recommendation.evidenceCoverageRating})
                </span>
              </div>
            </div>

            <div className="divide-y divide-[#1e293b] border border-[#1e293b] rounded-lg overflow-hidden bg-[#070b14]">
              {recommendation.evidenceLedger.map((ev) => (
                <div
                  key={ev.sourceId}
                  className="p-3 flex flex-wrap items-center justify-between gap-3 text-xs hover:bg-[#0d1424] transition-colors"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 font-mono-num">
                      <span className="text-cyan-400 font-bold">{ev.sourceId}</span>
                      <span className="text-slate-400">·</span>
                      <span className="text-white font-semibold">{ev.sourceType}</span>
                      <span className="text-slate-400">·</span>
                      <span className="text-slate-300 font-medium">{ev.ref}</span>
                    </div>
                    <div className="text-slate-400 text-[11px]">{ev.findingRef}</div>
                  </div>
                  <div className="flex items-center gap-3 font-mono-num text-[11px] shrink-0">
                    <span className="text-slate-500 flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {ev.freshness}
                    </span>
                    <span className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 font-semibold flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3" />
                      {ev.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Participating Agent Findings */}
          <div className="glass-card rounded-xl p-4 space-y-3 bg-[#090e1a]">
            <div className="font-bold text-white flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-amber-400" />
              Specialist Agent Findings &amp; Consensus Breakdown
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {recommendation.agentFindings.map((af) => (
                <div
                  key={af.agentId}
                  className="p-3 rounded-lg bg-[#070b14] border border-[#1e293b] space-y-1.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-white">{af.agentName}</span>
                    <span className="text-[10px] font-mono-num px-1.5 py-0.5 rounded bg-[#141d31] text-cyan-300 border border-cyan-500/30">
                      {af.verdict}
                    </span>
                  </div>
                  <p className="text-slate-300 text-[11px] leading-relaxed">{af.summary}</p>
                  {af.keyMetrics && (
                    <div className="flex flex-wrap gap-2 pt-1 font-mono-num text-[10px] text-amber-300">
                      {Object.entries(af.keyMetrics).map(([k, v]) => (
                        <span key={k} className="bg-[#111827] px-1.5 py-0.5 rounded">
                          {k}: {String(v)}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Root Causes & Proposed Action */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="glass-card rounded-xl p-4 space-y-2 bg-[#090e1a]">
              <div className="font-bold text-white">Root-Cause Hypotheses</div>
              <ul className="space-y-1.5 text-slate-300 list-disc list-inside">
                {recommendation.rootCauseHypotheses.map((h, i) => (
                  <li key={i}>{h}</li>
                ))}
              </ul>
            </div>

            <div className="glass-card rounded-xl p-4 space-y-2 bg-[#090e1a]">
              <div className="font-bold text-white">Recommended Next Step</div>
              <p className="text-emerald-300 font-medium leading-relaxed">
                {recommendation.recommendedNextStep}
              </p>
              {recommendation.proposedActionParams && (
                <div className="mt-2 p-2.5 rounded-lg bg-[#070b14] border border-amber-500/30 space-y-1">
                  <div className="text-[11px] font-bold text-white">
                    Proposed Action: {recommendation.proposedActionParams.actionType}
                  </div>
                  <div className="text-[10.5px] text-slate-400">
                    Impact: {recommendation.proposedActionParams.impact}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="p-4 border-t border-[#1e293b] bg-[#070b14] flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="text-slate-400 font-mono-num">
            Workflow State:{' '}
            <span className="text-amber-400 font-semibold font-mono">
              {recommendation.workflowState}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold cursor-pointer"
            >
              Close
            </button>
            {onApproveAction && recommendation.workflowState !== 'Executed' && (
              <button
                type="button"
                onClick={() => {
                  onApproveAction(recommendation);
                  onClose();
                }}
                className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold cursor-pointer shadow-lg shadow-emerald-950/40"
              >
                Approve &amp; Dispatch Proposed Action
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
