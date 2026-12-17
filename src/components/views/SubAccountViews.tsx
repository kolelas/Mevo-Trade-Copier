import React from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import type { InspectionTarget } from '../InspectionDrawer';
import { ModuleHeader } from '../ModuleHeader';
import type { AppState, SectionId, SubSettings, SubViewId } from '../../types/copier';

interface SubAccountViewsProps {
  state: AppState;
  onSelectSubView: (s: SectionId, v: SubViewId) => void;
  onOpenSubModal: (id?: string) => void;
  onUpdateSubMode: (id: string, mode: string) => void;
  onToggleSubStatus: (id: string) => void;
  onDeleteSubAccount: (id: string) => void;
  onUpdateSubSetting: <K extends keyof SubSettings>(key: K, val: SubSettings[K]) => void;
  onInspect: (target: InspectionTarget) => void;
}

export const AllocationRulesView: React.FC<
  Pick<
    SubAccountViewsProps,
    | 'state'
    | 'onSelectSubView'
    | 'onOpenSubModal'
    | 'onUpdateSubMode'
    | 'onToggleSubStatus'
    | 'onDeleteSubAccount'
    | 'onInspect'
  >
> = ({
  state,
  onSelectSubView,
  onOpenSubModal,
  onUpdateSubMode,
  onToggleSubStatus,
  onDeleteSubAccount,
  onInspect,
}) => {
  const q = state.searchQuery.toLowerCase();
  const rows = state.subAccounts.filter(
    (s) =>
      !q ||
      s.id.toLowerCase().includes(q) ||
      s.client.toLowerCase().includes(q) ||
      s.masterId.toLowerCase().includes(q) ||
      s.broker.toLowerCase().includes(q)
  );

  return (
    <>
      <ModuleHeader
        title="Sub-Account Allocation Rules & Multipliers"
        subtitle="Per-sleeve lot sizing models (Proportional Equity, Risk %, MAM Cash, Fixed Lot) & equity telemetry"
        badgeText={`${rows.length} Sleeves`}
        activeSubView={state.activeSubView}
        onSelectSubView={onSelectSubView}
        onInspect={onInspect}
        actions={
          <button
            type="button"
            onClick={() => onOpenSubModal()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            Link Sub-Account
          </button>
        }
      />

      <div className="glass-card rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#1e293b] text-slate-400 bg-[#0c1322]">
                <th className="py-3 px-3">Sub ID</th>
                <th className="py-3 px-3">Client Sleeve</th>
                <th className="py-3 px-3">Master Pool</th>
                <th className="py-3 px-3">Allocation Model</th>
                <th className="py-3 px-3 text-right">Multiplier</th>
                <th className="py-3 px-3 text-right">Equity ($)</th>
                <th className="py-3 px-3 text-right">Open Lots</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1e293b]/70">
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-8 text-center text-slate-400">
                    No sub-accounts match active search.
                  </td>
                </tr>
              ) : (
                rows.map((s) => (
                  <tr
                    key={s.id}
                    onClick={() => onInspect({ type: 'sub-account', id: s.id })}
                    className="hover:bg-[#151f32] cursor-pointer"
                  >
                    <td className="py-2.5 px-3 font-mono-num font-bold text-cyan-400">{s.id}</td>
                    <td className="py-2.5 px-3 font-medium text-white">
                      {s.client}
                      <span className="text-[10.5px] text-slate-500 block">{s.broker}</span>
                    </td>
                    <td className="py-2.5 px-3 font-mono-num text-slate-300">{s.masterId}</td>
                    <td className="py-2.5 px-3" onClick={(e) => e.stopPropagation()}>
                      <select
                        aria-label={`Allocation model for ${s.id}`}
                        value={s.mode}
                        onChange={(e) => onUpdateSubMode(s.id, e.target.value)}
                        className="bg-[#0c1322] border border-slate-700 rounded px-2 py-1 text-[11px] text-slate-200 cursor-pointer"
                      >
                        {[
                          'Proportional Equity',
                          'Proportional Balance',
                          'Risk % Per Trade',
                          'Fixed Lot',
                          'MAM Cash Allocation',
                        ].map((m) => (
                          <option key={m} value={m}>
                            {m}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-2.5 px-3 font-mono-num text-right text-cyan-300">
                      {s.multiplier}
                    </td>
                    <td className="py-2.5 px-3 font-mono-num text-right text-white font-semibold">
                      ${s.equity.toLocaleString()}
                    </td>
                    <td className="py-2.5 px-3 font-mono-num text-right text-slate-200">
                      {s.openLots.toFixed(2)}
                    </td>
                    <td className="py-2.5 px-3" onClick={(e) => e.stopPropagation()}>
                      <button
                        type="button"
                        onClick={() => onToggleSubStatus(s.id)}
                        className={`cursor-pointer text-[11px] font-semibold hover:underline ${
                          s.status === 'Active'
                            ? 'text-emerald-400'
                            : s.status === 'Halted'
                              ? 'text-red-400'
                              : 'text-amber-400'
                        }`}
                      >
                        {s.status}
                      </button>
                    </td>
                    <td
                      className="py-2.5 px-3 text-right whitespace-nowrap"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        onClick={() => onOpenSubModal(s.id)}
                        aria-label={`Edit ${s.id}`}
                        className="p-1 text-slate-400 hover:text-cyan-400 cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5 inline" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteSubAccount(s.id)}
                        aria-label={`Delete ${s.id}`}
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

export const ClientFeedsView: React.FC<
  Pick<SubAccountViewsProps, 'state' | 'onSelectSubView' | 'onInspect'>
> = ({ state, onSelectSubView, onInspect }) => (
  <>
    <ModuleHeader
      title="Sub-Account Broker & Bridge Feeds"
      subtitle="Outbound MT5 Manager API, cTrader OpenAPI & Prime Broker FIX execution endpoints"
      badgeText="Outbound Healthy"
      activeSubView={state.activeSubView}
      onSelectSubView={onSelectSubView}
      onInspect={onInspect}
    />
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      {state.subAccounts.map((s) => (
        <div
          key={s.id}
          onClick={() => onInspect({ type: 'sub-account', id: s.id })}
          className="glass-card hover:border-cyan-500/40 rounded-xl p-4 space-y-2.5 transition-colors cursor-pointer"
        >
          <div className="flex justify-between items-center">
            <span className="font-mono-num text-xs font-bold text-cyan-400">{s.id}</span>
            <span
              className={`text-[10.5px] font-mono-num font-semibold ${
                s.status === 'Active' ? 'text-emerald-400' : 'text-amber-400'
              }`}
            >
              {s.status === 'Active' ? 'HEARTBEAT OK' : s.status.toUpperCase()}
            </span>
          </div>
          <div className="text-sm font-bold text-white">{s.client}</div>
          <div className="text-xs text-slate-400">
            Prime Endpoint: <strong className="text-slate-200">{s.broker}</strong>
          </div>
          <div className="text-[11px] font-mono-num text-slate-400 pt-1 border-t border-[#1e293b] flex justify-between">
            <span>Master: {s.masterId}</span>
            <span>
              Daily DD:{' '}
              <strong className={s.dailyDd > 1 ? 'text-amber-400' : 'text-emerald-400'}>
                {s.dailyDd}%
              </strong>
            </span>
          </div>
        </div>
      ))}
    </div>
  </>
);

export const SubAccountSettingsView: React.FC<
  Pick<SubAccountViewsProps, 'state' | 'onSelectSubView' | 'onUpdateSubSetting' | 'onInspect'>
> = ({ state, onSelectSubView, onUpdateSubSetting, onInspect }) => {
  const cfg = state.subSettings;
  return (
    <>
      <ModuleHeader
        title="Global Sub-Account Normalization & Stealth Settings"
        subtitle="Minimum volume rounding fallbacks, local stealth SL/TP execution & pending order mirroring"
        badgeText="Saved"
        activeSubView={state.activeSubView}
        onSelectSubView={onSelectSubView}
        onInspect={onInspect}
      />
      <div className="glass-card rounded-xl p-5 max-w-3xl space-y-4 text-xs">
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="block text-slate-400 font-semibold">
              Minimum Lot Step Fallback Rule (SYMBOL_VOLUME_MIN)
            </label>
            <button
              type="button"
              onClick={() =>
                onInspect({
                  type: 'risk-rule',
                  id: 'min-lot-fallback',
                  title: 'Minimum Lot Step Fallback Rule',
                  description:
                    'Determines how fractional scaled sub-account volumes below the destination broker SYMBOL_VOLUME_MIN are normalized or buffered.',
                  statusText: cfg.minLotFallback,
                })
              }
              className="text-[11px] text-cyan-400 hover:underline cursor-pointer"
            >
              Inspect Policy →
            </button>
          </div>
          <select
            value={cfg.minLotFallback}
            onChange={(e) => onUpdateSubSetting('minLotFallback', e.target.value)}
            className="w-full bg-[#090e1a] border border-slate-700 rounded-lg px-3 py-2 text-white"
          >
            {[
              'Round Up to Broker Min (0.01)',
              'Skip Trade When Below Min',
              'Accumulate Fractional Remainder',
            ].map((o) => (
              <option key={o} value={o}>
                {o}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="flex items-center justify-between bg-[#0c1322] border border-[#1e293b] hover:border-cyan-500/40 rounded-lg p-3">
            <button
              type="button"
              onClick={() =>
                onInspect({
                  type: 'risk-rule',
                  id: 'stealth-sl-tp',
                  title: 'Stealth Local SL / TP Mode',
                  description:
                    'Monitors Stop Loss & Take Profit thresholds locally inside Equinix LD4/NY4 memory without exposing resting bracket levels on broker order books.',
                  statusText: cfg.stealthSlTp ? 'Enabled (Stealth Active)' : 'Broker-Hosted SL/TP',
                })
              }
              className="text-left cursor-pointer pr-2"
            >
              <div className="font-semibold text-white hover:text-cyan-400">
                Stealth Local SL / TP Mode
              </div>
              <div className="text-[11px] text-slate-400">
                Hold stops on copier node rather than broker book
              </div>
            </button>
            <input
              type="checkbox"
              aria-label="Stealth Local SL / TP Mode"
              checked={cfg.stealthSlTp}
              onChange={(e) => onUpdateSubSetting('stealthSlTp', e.target.checked)}
              className="accent-cyan-400 w-4 h-4 cursor-pointer"
            />
          </div>

          <div className="flex items-center justify-between bg-[#0c1322] border border-[#1e293b] hover:border-cyan-500/40 rounded-lg p-3">
            <button
              type="button"
              onClick={() =>
                onInspect({
                  type: 'risk-rule',
                  id: 'pending-order-mirror',
                  title: 'Mirror Pending Limit/Stop Orders',
                  description:
                    'Propagates resting Buy/Sell Limit and Stop entries from Master Pools across all subscribed client sleeves with deterministic expiration syncing.',
                  statusText: cfg.copyPendingOrders ? 'Mirroring Active' : 'Market Fills Only',
                })
              }
              className="text-left cursor-pointer pr-2"
            >
              <div className="font-semibold text-white hover:text-cyan-400">
                Mirror Pending Limit/Stop Orders
              </div>
              <div className="text-[11px] text-slate-400">
                Sync Buy/Sell Limit &amp; Stop entries immediately
              </div>
            </button>
            <input
              type="checkbox"
              aria-label="Mirror Pending Limit/Stop Orders"
              checked={cfg.copyPendingOrders}
              onChange={(e) => onUpdateSubSetting('copyPendingOrders', e.target.checked)}
              className="accent-cyan-400 w-4 h-4 cursor-pointer"
            />
          </div>
        </div>

        <div>
          <label className="block text-slate-400 mb-1">
            Max Open Lots Cap Per Sub-Account:{' '}
            <strong className="font-mono-num text-cyan-400">{cfg.maxOpenLotsPerSub} Lots</strong>
          </label>
          <input
            type="range"
            min="5"
            max="200"
            step="5"
            value={cfg.maxOpenLotsPerSub}
            onChange={(e) => onUpdateSubSetting('maxOpenLotsPerSub', parseInt(e.target.value, 10))}
            className="w-full accent-cyan-400 cursor-pointer"
          />
        </div>
      </div>
    </>
  );
};
