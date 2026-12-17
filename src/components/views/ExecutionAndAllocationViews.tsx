import React from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import type { InspectionTarget } from '../InspectionDrawer';
import { ModuleHeader } from '../ModuleHeader';
import type { AppState, SectionId, SlippageShorteners, SubViewId } from '../../types/copier';

interface ExecutionAllocationProps {
  state: AppState;
  onSelectSubView: (s: SectionId, v: SubViewId) => void;
  onUpdateRoutingMode: (id: string, mode: string) => void;
  onRetryDlq: (id: string) => void;
  onDismissDlq: (id: string) => void;
  onClearDlq: () => void;
  onUpdateSlippageCfg: <K extends keyof SlippageShorteners>(
    key: K,
    val: SlippageShorteners[K]
  ) => void;
  onOpenSymbolModal: (id?: number) => void;
  onToggleSymbolMapping: (id: number) => void;
  onDeleteSymbolMapping: (id: number) => void;
  onInspect: (target: InspectionTarget) => void;
}

export const OrderRoutingMatrixView: React.FC<
  Pick<
    ExecutionAllocationProps,
    | 'state'
    | 'onSelectSubView'
    | 'onUpdateRoutingMode'
    | 'onRetryDlq'
    | 'onDismissDlq'
    | 'onClearDlq'
    | 'onInspect'
  >
> = ({
  state,
  onSelectSubView,
  onUpdateRoutingMode,
  onRetryDlq,
  onDismissDlq,
  onClearDlq,
  onInspect,
}) => (
  <>
    <ModuleHeader
      title="Smart Order Routing (SOR) Matrix & Dead-Letter Queue"
      subtitle="Master-to-LP execution routing rules, partial-fill pro-rata distribution & failed order recovery"
      badgeText="SOR Engine"
      activeSubView={state.activeSubView}
      onSelectSubView={onSelectSubView}
      onInspect={onInspect}
    />

    <div className="glass-card rounded-xl overflow-hidden">
      <div className="px-4 py-3 border-b border-[#1e293b] bg-[#131d31] text-xs font-bold text-white">
        Active Institutional Routing Paths
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-[#1e293b] text-slate-400 bg-[#0c1322]">
              <th className="py-2.5 px-4">Route ID</th>
              <th className="py-2.5 px-4">Master Pool</th>
              <th className="py-2.5 px-4">Liquidity Provider</th>
              <th className="py-2.5 px-4">Protocol</th>
              <th className="py-2.5 px-4">Partial-Fill Allocation</th>
              <th className="py-2.5 px-4 text-right">Retry (ms)</th>
              <th className="py-2.5 px-4 text-right">Max Slippage</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#1e293b]/70 font-mono-num">
            {state.routingMatrix.map((r) => (
              <tr
                key={r.id}
                onClick={() => onInspect({ type: 'routing-rule', id: r.id })}
                className="hover:bg-[#151f32] cursor-pointer"
              >
                <td className="py-2.5 px-4 text-cyan-400 font-bold">{r.id}</td>
                <td className="py-2.5 px-4 text-white">{r.masterId}</td>
                <td className="py-2.5 px-4 font-sans text-slate-200">{r.lp}</td>
                <td className="py-2.5 px-4 text-emerald-400">{r.protocol}</td>
                <td className="py-2.5 px-4 font-sans" onClick={(e) => e.stopPropagation()}>
                  <select
                    aria-label={`Partial fill mode for ${r.id}`}
                    value={r.partialFillMode}
                    onChange={(e) => onUpdateRoutingMode(r.id, e.target.value)}
                    className="bg-[#0c1322] border border-slate-700 rounded px-2 py-1 text-xs text-white cursor-pointer"
                  >
                    {['Proportional Pro-Rata', 'Fill-or-Kill Sweep', 'Sequential Waterfall'].map(
                      (m) => (
                        <option key={m} value={m}>
                          {m}
                        </option>
                      )
                    )}
                  </select>
                </td>
                <td className="py-2.5 px-4 text-right text-slate-300">{r.retryMs}ms</td>
                <td className="py-2.5 px-4 text-right text-amber-400">{r.maxSlippagePips} pips</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>

    <div className="glass-card rounded-xl overflow-hidden">
      <div className="px-4 py-3 border-b border-[#1e293b] bg-[#131d31] flex items-center justify-between">
        <span className="text-xs font-bold text-white">
          Dead-Letter Retry Queue ({state.deadLetterQueue.length} pending)
        </span>
        {state.deadLetterQueue.length > 0 && (
          <button
            type="button"
            onClick={onClearDlq}
            className="text-xs text-slate-400 hover:text-white cursor-pointer"
          >
            Purge Queue
          </button>
        )}
      </div>
      <div className="p-4 text-xs">
        {state.deadLetterQueue.length === 0 ? (
          <div className="text-slate-400 py-4 text-center">
            Dead-Letter Queue is clean. Zero rejected or timed-out slave executions.
          </div>
        ) : (
          <div className="space-y-2">
            {state.deadLetterQueue.map((d) => (
              <div
                key={d.id}
                onClick={() => onInspect({ type: 'dlq-order', id: d.id })}
                className="flex flex-wrap items-center justify-between gap-3 bg-[#0c1322] hover:bg-[#151f32] border border-amber-500/30 rounded-lg p-3 font-mono-num cursor-pointer transition-colors"
              >
                <div>
                  <span className="text-amber-400 font-bold">{d.id}</span> · {d.time} ·{' '}
                  <span className="text-cyan-400">{d.subId}</span> · {d.side} {d.lots} {d.symbol}
                  <span className="font-sans text-rose-400 ml-2">({d.reason})</span>
                </div>
                <div className="font-sans space-x-2" onClick={(e) => e.stopPropagation()}>
                  <button
                    type="button"
                    onClick={() => onRetryDlq(d.id)}
                    className="px-3 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white font-semibold cursor-pointer"
                  >
                    Retry Now
                  </button>
                  <button
                    type="button"
                    onClick={() => onDismissDlq(d.id)}
                    className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
                  >
                    Dismiss
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  </>
);

export const LatencyMonitorView: React.FC<
  Pick<ExecutionAllocationProps, 'state' | 'onSelectSubView' | 'onInspect'>
> = ({ state, onSelectSubView, onInspect }) => {
  const hops = [
    { stage: '1. Master Broker Fill → Local IPC / FIX Ingress', p50: '0.08ms', p99: '0.14ms', status: 'Optimal' },
    { stage: '2. Lot Normalization & Symbol Multiplier Engine', p50: '0.03ms', p99: '0.06ms', status: 'Optimal' },
    { stage: '3. Pre-Trade Drawdown & Blackout Compliance Check', p50: '0.04ms', p99: '0.09ms', status: 'Optimal' },
    { stage: '4. Parallel Async Fan-Out to 248 Sub-Accounts', p50: '0.23ms', p99: '0.41ms', status: 'Optimal' },
  ];
  return (
    <>
      <ModuleHeader
        title="Sub-Millisecond Hop Latency Monitor"
        subtitle="End-to-end execution pipeline telemetry from master fill detection to slave order acknowledgement"
        badgeText={`Total P50: ${state.latency.toFixed(2)}ms`}
        activeSubView={state.activeSubView}
        onSelectSubView={onSelectSubView}
        onInspect={onInspect}
      />
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {hops.map((h) => (
          <button
            key={h.stage}
            type="button"
            onClick={() =>
              onInspect({
                type: 'latency-hop',
                stage: h.stage,
                p50: h.p50,
                p99: h.p99,
                status: h.status,
              })
            }
            className="text-left glass-card hover:border-cyan-500/40 rounded-xl p-4 space-y-2 transition-colors cursor-pointer"
          >
            <div className="flex justify-between items-center gap-2">
              <span className="text-xs font-bold text-white">{h.stage}</span>
              <span className="text-[11px] font-semibold text-emerald-400">{h.status}</span>
            </div>
            <div className="flex gap-6 font-mono-num text-xs pt-1">
              <div>
                <span className="text-slate-400">Median (P50):</span>{' '}
                <strong className="text-cyan-400">{h.p50}</strong>
              </div>
              <div>
                <span className="text-slate-400">Tail (P99):</span>{' '}
                <strong className="text-emerald-400">{h.p99}</strong>
              </div>
            </div>
          </button>
        ))}
      </div>
    </>
  );
};

export const SlippageShortenersView: React.FC<
  Pick<ExecutionAllocationProps, 'state' | 'onSelectSubView' | 'onUpdateSlippageCfg' | 'onInspect'>
> = ({ state, onSelectSubView, onUpdateSlippageCfg, onInspect }) => {
  const s = state.slippageShorteners;
  return (
    <>
      <ModuleHeader
        title="Slippage Shorteners & Anti-Toxicity Controls"
        subtitle="Iceberg order slicing, passive limit pegging & spread-spike circuit breakers"
        badgeText="Active"
        activeSubView={state.activeSubView}
        onSelectSubView={onSelectSubView}
        onInspect={onInspect}
      />
      <div className="glass-card rounded-xl p-5 max-w-3xl space-y-4 text-xs">
        <div className="flex items-center justify-between bg-[#0c1322] border border-[#1e293b] hover:border-cyan-500/40 rounded-lg p-3.5">
          <button
            type="button"
            onClick={() =>
              onInspect({
                type: 'risk-rule',
                id: 'iceberg-slicing',
                title: 'Institutional Iceberg Child Slicing',
                description: `Automatically splits block orders above ${s.sliceThresholdLots} lots into randomized child clips across LPs to minimize market footprint and adverse spread widening.`,
                statusText: s.icebergSlicing
                  ? `Active (Threshold ${s.sliceThresholdLots} Lots)`
                  : 'Disabled',
              })
            }
            className="text-left cursor-pointer pr-2"
          >
            <div className="font-bold text-white hover:text-cyan-400">
              Institutional Iceberg Child Slicing
            </div>
            <div className="text-slate-400">
              Split block orders above threshold into randomized child clips
            </div>
          </button>
          <input
            type="checkbox"
            aria-label="Institutional Iceberg Child Slicing"
            checked={s.icebergSlicing}
            onChange={(e) => onUpdateSlippageCfg('icebergSlicing', e.target.checked)}
            className="accent-cyan-400 w-4 h-4 cursor-pointer"
          />
        </div>
        <div>
          <label className="block text-slate-400 mb-1">
            Iceberg Slice Threshold:{' '}
            <strong className="font-mono-num text-cyan-400">{s.sliceThresholdLots} Lots</strong>
          </label>
          <input
            type="range"
            min="5"
            max="100"
            step="5"
            value={s.sliceThresholdLots}
            onChange={(e) =>
              onUpdateSlippageCfg('sliceThresholdLots', parseInt(e.target.value, 10))
            }
            className="w-full accent-cyan-400 cursor-pointer"
          />
        </div>
        <div>
          <label className="block text-slate-400 mb-1">
            Spread-Spike Circuit Breaker:{' '}
            <strong className="font-mono-num text-amber-400">
              {s.spreadCircuitBreakerPips} Pips
            </strong>
          </label>
          <input
            type="range"
            min="0.5"
            max="10"
            step="0.1"
            value={s.spreadCircuitBreakerPips}
            onChange={(e) =>
              onUpdateSlippageCfg('spreadCircuitBreakerPips', parseFloat(e.target.value))
            }
            className="w-full accent-cyan-400 cursor-pointer"
          />
        </div>
      </div>
    </>
  );
};

export const SymbolMappingTableView: React.FC<
  Pick<
    ExecutionAllocationProps,
    | 'state'
    | 'onSelectSubView'
    | 'onOpenSymbolModal'
    | 'onToggleSymbolMapping'
    | 'onDeleteSymbolMapping'
    | 'onInspect'
  >
> = ({
  state,
  onSelectSubView,
  onOpenSymbolModal,
  onToggleSymbolMapping,
  onDeleteSymbolMapping,
  onInspect,
}) => {
  const q = state.searchQuery.toLowerCase();
  const rows = state.symbolMappings.filter(
    (m) =>
      !q ||
      m.masterSymbol.toLowerCase().includes(q) ||
      m.slaveSymbol.toLowerCase().includes(q) ||
      m.slaveBroker.toLowerCase().includes(q)
  );

  return (
    <>
      <ModuleHeader
        title="Cross-Broker Symbol & Contract Translation Table"
        subtitle="Map master ticker symbols to broker-specific suffixes, contract multipliers & volume step sizes"
        badgeText={`${rows.length} Mappings`}
        activeSubView={state.activeSubView}
        onSelectSubView={onSelectSubView}
        onInspect={onInspect}
        actions={
          <button
            type="button"
            onClick={() => onOpenSymbolModal()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Symbol Mapping
          </button>
        }
      />

      <div className="glass-card rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#1e293b] text-slate-400 bg-[#0c1322]">
                <th className="py-3 px-4">Master Symbol</th>
                <th className="py-3 px-4">Slave Broker</th>
                <th className="py-3 px-4">Translated Ticker</th>
                <th className="py-3 px-4 text-right">Multiplier</th>
                <th className="py-3 px-4 text-right">Lot Step</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1e293b]/70 font-mono-num">
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center font-sans text-slate-400">
                    No symbol mappings match active search.
                  </td>
                </tr>
              ) : (
                rows.map((m) => (
                  <tr
                    key={m.id}
                    onClick={() => onInspect({ type: 'symbol-mapping', id: m.id })}
                    className="hover:bg-[#151f32] cursor-pointer"
                  >
                    <td className="py-2.5 px-4 font-bold text-white">{m.masterSymbol}</td>
                    <td className="py-2.5 px-4 font-sans text-slate-300">{m.slaveBroker}</td>
                    <td className="py-2.5 px-4 font-bold text-cyan-400">{m.slaveSymbol}</td>
                    <td className="py-2.5 px-4 text-right text-slate-200">
                      {m.contractMult.toFixed(2)}x
                    </td>
                    <td className="py-2.5 px-4 text-right text-slate-200">
                      {m.lotStep.toFixed(2)}
                    </td>
                    <td className="py-2.5 px-4 font-sans" onClick={(e) => e.stopPropagation()}>
                      <button
                        type="button"
                        onClick={() => onToggleSymbolMapping(m.id)}
                        className={`cursor-pointer text-[11px] font-semibold hover:underline ${
                          m.active ? 'text-emerald-400' : 'text-slate-400'
                        }`}
                      >
                        {m.active ? 'Active' : 'Disabled'}
                      </button>
                    </td>
                    <td
                      className="py-2.5 px-4 text-right font-sans whitespace-nowrap"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        onClick={() => onOpenSymbolModal(m.id)}
                        aria-label={`Edit ${m.masterSymbol}`}
                        className="p-1 text-slate-400 hover:text-cyan-400 cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5 inline" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteSymbolMapping(m.id)}
                        aria-label={`Delete ${m.masterSymbol}`}
                        className="p-1 text-slate-400 hover:text-rose-400 cursor-pointer ml-1"
                      >
                        <Trash2 className="w-3.5 h-3.5 inline" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
};
