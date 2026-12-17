import React, { useEffect } from 'react';
import { AlertTriangle, X } from 'lucide-react';
import type { MasterAccount, SubAccount, SymbolMapping } from '../types/copier';

export type ActiveModal =
  | { type: 'emergency' }
  | { type: 'reset-demo' }
  | { type: 'master-form'; editId?: string }
  | { type: 'sub-form'; editId?: string; defaultMasterId?: string }
  | { type: 'add-fix' }
  | { type: 'symbol-form'; editId?: number }
  | { type: 'add-news' }
  | { type: 'create-report' }
  | { type: 'add-user' }
  | null;

interface ModalsProps {
  modal: ActiveModal;
  masterAccounts: MasterAccount[];
  subAccounts: SubAccount[];
  symbolMappings: SymbolMapping[];
  onClose: () => void;
  onExecuteEmergencyFlatten: () => void;
  onConfirmResetDemo: () => void;
  onSubmitMaster: (data: {
    editId?: string;
    name: string;
    entity: string;
    capitalNum: number;
    linkedSubs: number;
    region: string;
    riskTier: string;
    lp?: string;
    brokerServer?: string;
    fixSession?: string;
    fixVersion?: 'FIX 4.4' | 'FIX 5.0 SP2';
    status?: 'Active' | 'Paused' | 'Halted';
    accountBalance?: number;
    accountEquity?: number;
    maxDailyDdPct?: number;
    maxOpenLots?: number;
  }) => void;
  onSubmitSub: (data: {
    editId?: string;
    client: string;
    masterId: string;
    broker: string;
    mode: string;
    multiplier: string;
    equity: number;
  }) => void;
  onSubmitFixSession: (data: {
    name: string;
    host: string;
    sender: string;
    target: string;
  }) => void;
  onSubmitSymbolMapping: (data: {
    editId?: number;
    masterSymbol: string;
    slaveSymbol: string;
    slaveBroker: string;
    contractMult: number;
    lotStep: number;
  }) => void;
  onSubmitNewsBlackout: (data: {
    event: string;
    currency: string;
    preMin: number;
    postMin: number;
    action: 'Pause Entries' | 'Flatten All';
  }) => void;
  onSubmitReport: (data: { name: string; type: string; frequency: string }) => void;
  onSubmitUser: (data: { name: string; email: string; role: string }) => void;
}

export const Modals: React.FC<ModalsProps> = ({
  modal,
  masterAccounts,
  subAccounts,
  symbolMappings,
  onClose,
  onExecuteEmergencyFlatten,
  onConfirmResetDemo,
  onSubmitMaster,
  onSubmitSub,
  onSubmitFixSession,
  onSubmitSymbolMapping,
  onSubmitNewsBlackout,
  onSubmitReport,
  onSubmitUser,
}) => {
  useEffect(() => {
    if (!modal) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [modal, onClose]);

  if (!modal) return null;

  const totalAum = masterAccounts.reduce((s, m) => s + m.capitalNum, 0).toFixed(1);
  const totalSubs = masterAccounts.reduce((s, m) => s + m.linkedSubs, 0);

  const existingMaster =
    modal.type === 'master-form' && modal.editId
      ? masterAccounts.find((m) => m.id === modal.editId)
      : undefined;
  const existingSub =
    modal.type === 'sub-form' && modal.editId
      ? subAccounts.find((s) => s.id === modal.editId)
      : undefined;
  const existingSymbol =
    modal.type === 'symbol-form' && modal.editId
      ? symbolMappings.find((m) => m.id === modal.editId)
      : undefined;

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="glass-card-elevated rounded-xl w-full max-w-xl border border-slate-700 overflow-hidden max-h-[90vh] overflow-y-auto">
        {modal.type === 'emergency' && (
          <>
            <div className="p-5 border-b border-red-500/30 bg-red-950/30 flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-red-500/20 border border-red-500/50 flex items-center justify-center text-red-400 shrink-0">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-base font-bold text-white">Confirm Global Emergency Flatten</h3>
                <p className="text-xs text-red-300">Immediate liquidation &amp; FIX session kill-switch</p>
              </div>
            </div>
            <div className="p-5 space-y-4 text-xs text-slate-300">
              <p>
                Executing this kill-switch will immediately transmit{' '}
                <span className="font-mono-num font-semibold text-white">
                  MARKET CLOSE (35=D / Side=Close)
                </span>{' '}
                instructions across all{' '}
                <span className="font-mono-num font-semibold text-cyan-400">
                  {totalSubs} linked sub-accounts
                </span>{' '}
                and{' '}
                <span className="font-mono-num font-semibold text-cyan-400">
                  {masterAccounts.length} master pools
                </span>
                .
              </p>
              <div className="bg-[#090e1a] border border-slate-800 rounded-lg p-3 space-y-1.5 font-mono-num text-[11px]">
                <div className="flex justify-between">
                  <span className="text-slate-400">Aggregated Pool Capital:</span>
                  <span className="text-white">${totalAum}M</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-400">Routing Nodes Affected:</span>
                  <span className="text-amber-400 text-right">
                    LD4-Node_01, LD4-Node_02, LD4-Node_03, NVA-Node_01
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Post-Flatten State:</span>
                  <span className="text-red-400 font-bold">
                    SYSTEM HALTED (Manual Re-Arm Required)
                  </span>
                </div>
              </div>
              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-medium cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={onExecuteEmergencyFlatten}
                  className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-500 text-white font-bold shadow-lg shadow-red-950/60 cursor-pointer"
                >
                  EXECUTE FLATTEN NOW
                </button>
              </div>
            </div>
          </>
        )}

        {modal.type === 'reset-demo' && (
          <>
            <div className="p-5 border-b border-slate-700 flex items-center justify-between">
              <h3 className="text-base font-bold text-white">Reset Institutional Demo State?</h3>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close modal"
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-4 text-xs text-slate-300">
              <p>
                This will clear all local changes in{' '}
                <span className="font-mono-num text-cyan-400">localStorage</span> and restore the
                default 6 Master Pools, linked Sub-Accounts, Symbol Mappings, and FIX 4.4 sessions.
              </p>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-lg bg-slate-800 text-slate-300 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={onConfirmResetDemo}
                  className="px-4 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white font-semibold cursor-pointer"
                >
                  Restore Default State
                </button>
              </div>
            </div>
          </>
        )}

        {modal.type === 'master-form' && (
          <>
            <div className="p-5 border-b border-slate-700 flex items-center justify-between">
              <h3 className="text-base font-bold text-white">
                {existingMaster
                  ? `Configure Master Pool (${existingMaster.id})`
                  : '+ Provision Master Account'}
              </h3>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close modal"
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const fd = new FormData(e.currentTarget);
                const capM = parseFloat(String(fd.get('capitalNum'))) || 10.0;
                onSubmitMaster({
                  editId: existingMaster?.id,
                  name: String(fd.get('name') || ''),
                  entity: String(fd.get('entity') || ''),
                  capitalNum: capM,
                  linkedSubs: parseInt(String(fd.get('linkedSubs')), 10) || 10,
                  region: String(fd.get('region') || 'LD4'),
                  riskTier: String(fd.get('riskTier') || 'Tier-1'),
                  lp: String(fd.get('lp') || 'LMAX Prime'),
                  brokerServer: String(fd.get('brokerServer') || 'LMAX-LD4-PROD'),
                  fixSession: String(fd.get('fixSession') || 'FIX44-LD4-NEW01'),
                  fixVersion:
                    String(fd.get('fixVersion')) === 'FIX 5.0 SP2' ? 'FIX 5.0 SP2' : 'FIX 4.4',
                  status: (String(fd.get('status') || 'Active') as 'Active' | 'Paused' | 'Halted'),
                  accountBalance:
                    parseFloat(String(fd.get('accountBalance'))) || Math.round(capM * 960000),
                  accountEquity:
                    parseFloat(String(fd.get('accountEquity'))) || Math.round(capM * 960000),
                  maxDailyDdPct: parseFloat(String(fd.get('maxDailyDdPct'))) || 2.5,
                  maxOpenLots: parseFloat(String(fd.get('maxOpenLots'))) || Math.round(capM * 4.5),
                });
              }}
              className="p-5 space-y-3 text-xs"
            >
              <div>
                <label className="block text-slate-400 mb-1">Master Pool Name</label>
                <input
                  name="name"
                  defaultValue={existingMaster?.name ?? ''}
                  required
                  placeholder="e.g., Citadel Macro Alpha Pool"
                  className="w-full bg-[#090e1a] border border-slate-700 rounded-lg px-3 py-2 text-white"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 mb-1">Client Entity</label>
                  <input
                    name="entity"
                    defaultValue={existingMaster?.entity ?? ''}
                    required
                    placeholder="e.g., Citadel Advisors"
                    className="w-full bg-[#090e1a] border border-slate-700 rounded-lg px-3 py-2 text-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Liquidity Provider / Broker</label>
                  <input
                    name="lp"
                    defaultValue={existingMaster?.lp ?? 'LMAX Prime'}
                    required
                    className="w-full bg-[#090e1a] border border-slate-700 rounded-lg px-3 py-2 text-white"
                  />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-slate-400 mb-1">Committed Capital ($M)</label>
                  <input
                    name="capitalNum"
                    type="number"
                    step="0.1"
                    min="0.5"
                    defaultValue={existingMaster?.capitalNum ?? 15.0}
                    required
                    className="w-full bg-[#090e1a] border border-slate-700 rounded-lg px-3 py-2 text-white font-mono-num"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Account Balance ($)</label>
                  <input
                    name="accountBalance"
                    type="number"
                    step="1000"
                    defaultValue={
                      existingMaster?.accountBalance ??
                      Math.round((existingMaster?.capitalNum ?? 15.0) * 960000)
                    }
                    className="w-full bg-[#090e1a] border border-slate-700 rounded-lg px-3 py-2 text-white font-mono-num"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Broker Equity ($)</label>
                  <input
                    name="accountEquity"
                    type="number"
                    step="1000"
                    defaultValue={
                      existingMaster?.accountEquity ??
                      Math.round((existingMaster?.capitalNum ?? 15.0) * 960000) +
                        (existingMaster?.openPnl ?? 0)
                    }
                    className="w-full bg-[#090e1a] border border-slate-700 rounded-lg px-3 py-2 text-white font-mono-num"
                  />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-slate-400 mb-1">FIX Session ID</label>
                  <input
                    name="fixSession"
                    defaultValue={existingMaster?.fixSession ?? 'FIX44-LD4-NEW01'}
                    className="w-full bg-[#090e1a] border border-slate-700 rounded-lg px-3 py-2 text-white font-mono-num"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Broker Server</label>
                  <input
                    name="brokerServer"
                    defaultValue={
                      existingMaster?.config?.brokerServer ??
                      `${(existingMaster?.lp ?? 'LMAXPrime').replace(/\s+/g, '')}-${existingMaster?.region ?? 'LD4'}-PROD`
                    }
                    className="w-full bg-[#090e1a] border border-slate-700 rounded-lg px-3 py-2 text-white font-mono-num"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">FIX Protocol</label>
                  <select
                    name="fixVersion"
                    defaultValue={existingMaster?.config?.fixVersion ?? 'FIX 4.4'}
                    className="w-full bg-[#090e1a] border border-slate-700 rounded-lg px-3 py-2 text-white"
                  >
                    <option value="FIX 4.4">FIX 4.4</option>
                    <option value="FIX 5.0 SP2">FIX 5.0 SP2</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-slate-400 mb-1">Configured Sub Count</label>
                  <input
                    name="linkedSubs"
                    type="number"
                    min="1"
                    defaultValue={existingMaster?.linkedSubs ?? 18}
                    required
                    className="w-full bg-[#090e1a] border border-slate-700 rounded-lg px-3 py-2 text-white font-mono-num"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Region</label>
                  <select
                    name="region"
                    defaultValue={existingMaster?.region ?? 'LD4'}
                    className="w-full bg-[#090e1a] border border-slate-700 rounded-lg px-3 py-2 text-white"
                  >
                    <option value="LD4">LD4</option>
                    <option value="NY4">NY4</option>
                    <option value="TY3">TY3</option>
                  </select>
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Risk Tier</label>
                  <select
                    name="riskTier"
                    defaultValue={existingMaster?.riskTier ?? 'Tier-1'}
                    className="w-full bg-[#090e1a] border border-slate-700 rounded-lg px-3 py-2 text-white"
                  >
                    <option value="Tier-1">Tier-1</option>
                    <option value="Tier-2">Tier-2</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-slate-400 mb-1">Account Status</label>
                  <select
                    name="status"
                    defaultValue={existingMaster?.status ?? 'Active'}
                    className="w-full bg-[#090e1a] border border-slate-700 rounded-lg px-3 py-2 text-white"
                  >
                    <option value="Active">Active</option>
                    <option value="Paused">Paused</option>
                    <option value="Halted">Halted</option>
                  </select>
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Max Daily DD (%)</label>
                  <input
                    name="maxDailyDdPct"
                    type="number"
                    step="0.1"
                    min="0.5"
                    defaultValue={existingMaster?.riskPolicy?.maxDailyDdPct ?? 2.5}
                    className="w-full bg-[#090e1a] border border-slate-700 rounded-lg px-3 py-2 text-white font-mono-num"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Max Open Lots</label>
                  <input
                    name="maxOpenLots"
                    type="number"
                    step="5"
                    min="10"
                    defaultValue={
                      existingMaster?.riskPolicy?.maxOpenLots ??
                      Math.round((existingMaster?.capitalNum ?? 15) * 4.5)
                    }
                    className="w-full bg-[#090e1a] border border-slate-700 rounded-lg px-3 py-2 text-white font-mono-num"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-lg bg-slate-800 text-slate-300 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white font-semibold cursor-pointer"
                >
                  {existingMaster ? 'Save Configuration' : 'Provision Pool'}
                </button>
              </div>
            </form>
          </>
        )}

        {modal.type === 'sub-form' && (
          <>
            <div className="p-5 border-b border-slate-700 flex items-center justify-between">
              <h3 className="text-base font-bold text-white">
                {existingSub
                  ? `Inspect / Edit Sub-Account (${existingSub.id})`
                  : '+ Add Institutional Sub-Account'}
              </h3>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close modal"
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const fd = new FormData(e.currentTarget);
                onSubmitSub({
                  editId: existingSub?.id,
                  client: String(fd.get('client') || ''),
                  masterId: String(fd.get('masterId') || masterAccounts[0]?.id || 'MA-77401'),
                  broker: String(fd.get('broker') || 'IC Markets Prime'),
                  mode: String(fd.get('mode') || 'Proportional Equity'),
                  multiplier: String(fd.get('multiplier') || '1.00x'),
                  equity: parseFloat(String(fd.get('equity'))) || 1000000,
                });
              }}
              className="p-5 space-y-3 text-xs"
            >
              <div>
                <label className="block text-slate-400 mb-1">Client / Sleeve Name</label>
                <input
                  name="client"
                  defaultValue={existingSub?.client ?? ''}
                  required
                  placeholder="e.g., Horizon Sovereign Sleeve B"
                  className="w-full bg-[#090e1a] border border-slate-700 rounded-lg px-3 py-2 text-white"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 mb-1">Parent Master Pool</label>
                  <select
                    name="masterId"
                    defaultValue={
                      existingSub?.masterId ?? modal.defaultMasterId ?? masterAccounts[0]?.id
                    }
                    className="w-full bg-[#090e1a] border border-slate-700 rounded-lg px-3 py-2 text-white font-mono-num"
                  >
                    {masterAccounts.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.id} — {m.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Broker / LP</label>
                  <input
                    name="broker"
                    defaultValue={existingSub?.broker ?? 'IC Markets Prime'}
                    required
                    className="w-full bg-[#090e1a] border border-slate-700 rounded-lg px-3 py-2 text-white"
                  />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-slate-400 mb-1">Allocation Mode</label>
                  <select
                    name="mode"
                    defaultValue={existingSub?.mode ?? 'Proportional Equity'}
                    className="w-full bg-[#090e1a] border border-slate-700 rounded-lg px-3 py-2 text-white"
                  >
                    {[
                      'Proportional Equity',
                      'Proportional Balance',
                      'Risk % Per Trade',
                      'Fixed Lot',
                      'MAM Cash Allocation',
                    ].map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Multiplier / Risk</label>
                  <input
                    name="multiplier"
                    defaultValue={existingSub?.multiplier ?? '1.00x'}
                    required
                    className="w-full bg-[#090e1a] border border-slate-700 rounded-lg px-3 py-2 text-white font-mono-num"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Equity ($)</label>
                  <input
                    name="equity"
                    type="number"
                    min="1000"
                    defaultValue={existingSub?.equity ?? 2500000}
                    required
                    className="w-full bg-[#090e1a] border border-slate-700 rounded-lg px-3 py-2 text-white font-mono-num"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-lg bg-slate-800 text-slate-300 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white font-semibold cursor-pointer"
                >
                  {existingSub ? 'Save Sub-Account' : 'Link Sub-Account'}
                </button>
              </div>
            </form>
          </>
        )}

        {modal.type === 'add-fix' && (
          <>
            <div className="p-5 border-b border-slate-700 flex items-center justify-between">
              <h3 className="text-base font-bold text-white">
                + Provision FIX 4.4 / MT5 Bridge Session
              </h3>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close modal"
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const fd = new FormData(e.currentTarget);
                onSubmitFixSession({
                  name: String(fd.get('name') || ''),
                  host: String(fd.get('host') || ''),
                  sender: String(fd.get('sender') || ''),
                  target: String(fd.get('target') || ''),
                });
              }}
              className="p-5 space-y-3 text-xs"
            >
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 mb-1">Session Label</label>
                  <input
                    name="name"
                    required
                    placeholder="FIX44-LD4-JPM01"
                    className="w-full bg-[#090e1a] border border-slate-700 rounded-lg px-3 py-2 text-white font-mono-num"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Host : Port</label>
                  <input
                    name="host"
                    required
                    defaultValue="10.240.15.44:9802"
                    className="w-full bg-[#090e1a] border border-slate-700 rounded-lg px-3 py-2 text-white font-mono-num"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 mb-1">SenderCompID</label>
                  <input
                    name="sender"
                    required
                    defaultValue="MEVO_LD4_CORE"
                    className="w-full bg-[#090e1a] border border-slate-700 rounded-lg px-3 py-2 text-white font-mono-num"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">TargetCompID</label>
                  <input
                    name="target"
                    required
                    placeholder="JPM_FX_LD4"
                    className="w-full bg-[#090e1a] border border-slate-700 rounded-lg px-3 py-2 text-white font-mono-num"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-lg bg-slate-800 text-slate-300 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white font-semibold cursor-pointer"
                >
                  Connect Session
                </button>
              </div>
            </form>
          </>
        )}

        {modal.type === 'symbol-form' && (
          <>
            <div className="p-5 border-b border-slate-700 flex items-center justify-between">
              <h3 className="text-base font-bold text-white">
                {existingSymbol ? 'Edit Symbol Mapping' : '+ Add Symbol Translation Mapping'}
              </h3>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close modal"
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const fd = new FormData(e.currentTarget);
                onSubmitSymbolMapping({
                  editId: existingSymbol?.id,
                  masterSymbol: String(fd.get('masterSymbol') || '').toUpperCase(),
                  slaveSymbol: String(fd.get('slaveSymbol') || ''),
                  slaveBroker: String(fd.get('slaveBroker') || 'IC Markets Prime'),
                  contractMult: parseFloat(String(fd.get('contractMult'))) || 1,
                  lotStep: parseFloat(String(fd.get('lotStep'))) || 0.01,
                });
              }}
              className="p-5 space-y-3 text-xs"
            >
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 mb-1">Master Symbol</label>
                  <input
                    name="masterSymbol"
                    defaultValue={existingSymbol?.masterSymbol ?? ''}
                    required
                    placeholder="e.g., XAUUSD"
                    className="w-full bg-[#090e1a] border border-slate-700 rounded-lg px-3 py-2 text-white font-mono-num"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Slave Broker Ticker</label>
                  <input
                    name="slaveSymbol"
                    defaultValue={existingSymbol?.slaveSymbol ?? ''}
                    required
                    placeholder="e.g., GOLD.pro"
                    className="w-full bg-[#090e1a] border border-slate-700 rounded-lg px-3 py-2 text-white font-mono-num"
                  />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-slate-400 mb-1">Slave Broker</label>
                  <input
                    name="slaveBroker"
                    defaultValue={existingSymbol?.slaveBroker ?? 'IC Markets Prime'}
                    required
                    className="w-full bg-[#090e1a] border border-slate-700 rounded-lg px-3 py-2 text-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Contract Multiplier</label>
                  <input
                    name="contractMult"
                    type="number"
                    step="0.01"
                    defaultValue={existingSymbol?.contractMult ?? 1.0}
                    required
                    className="w-full bg-[#090e1a] border border-slate-700 rounded-lg px-3 py-2 text-white font-mono-num"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Lot Step</label>
                  <input
                    name="lotStep"
                    type="number"
                    step="0.01"
                    defaultValue={existingSymbol?.lotStep ?? 0.01}
                    required
                    className="w-full bg-[#090e1a] border border-slate-700 rounded-lg px-3 py-2 text-white font-mono-num"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-lg bg-slate-800 text-slate-300 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white font-semibold cursor-pointer"
                >
                  Save Mapping
                </button>
              </div>
            </form>
          </>
        )}

        {modal.type === 'add-news' && (
          <>
            <div className="p-5 border-b border-slate-700 flex items-center justify-between">
              <h3 className="text-base font-bold text-white">+ Add Macro News Blackout Rule</h3>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close modal"
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const fd = new FormData(e.currentTarget);
                onSubmitNewsBlackout({
                  event: String(fd.get('event') || ''),
                  currency: String(fd.get('currency') || 'USD').toUpperCase(),
                  preMin: parseInt(String(fd.get('preMin')), 10) || 2,
                  postMin: parseInt(String(fd.get('postMin')), 10) || 5,
                  action: fd.get('action') === 'Flatten All' ? 'Flatten All' : 'Pause Entries',
                });
              }}
              className="p-5 space-y-3 text-xs"
            >
              <div>
                <label className="block text-slate-400 mb-1">Economic Calendar Event</label>
                <input
                  name="event"
                  required
                  placeholder="e.g., US Core CPI MoM"
                  className="w-full bg-[#090e1a] border border-slate-700 rounded-lg px-3 py-2 text-white"
                />
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-slate-400 mb-1">Currency</label>
                  <input
                    name="currency"
                    defaultValue="USD"
                    required
                    className="w-full bg-[#090e1a] border border-slate-700 rounded-lg px-3 py-2 text-white font-mono-num"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Pre-Min</label>
                  <input
                    name="preMin"
                    type="number"
                    defaultValue={3}
                    className="w-full bg-[#090e1a] border border-slate-700 rounded-lg px-3 py-2 text-white font-mono-num"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Post-Min</label>
                  <input
                    name="postMin"
                    type="number"
                    defaultValue={5}
                    className="w-full bg-[#090e1a] border border-slate-700 rounded-lg px-3 py-2 text-white font-mono-num"
                  />
                </div>
              </div>
              <div>
                <label className="block text-slate-400 mb-1">Blackout Action</label>
                <select
                  name="action"
                  className="w-full bg-[#090e1a] border border-slate-700 rounded-lg px-3 py-2 text-white"
                >
                  <option value="Pause Entries">Pause Entries</option>
                  <option value="Flatten All">Flatten All</option>
                </select>
              </div>
              <div className="flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-lg bg-slate-800 text-slate-300 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white font-semibold cursor-pointer"
                >
                  Save Blackout Rule
                </button>
              </div>
            </form>
          </>
        )}

        {modal.type === 'create-report' && (
          <>
            <div className="p-5 border-b border-slate-700 flex items-center justify-between">
              <h3 className="text-base font-bold text-white">
                + Generate Institutional Compliance / TCA Report
              </h3>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close modal"
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const fd = new FormData(e.currentTarget);
                onSubmitReport({
                  name: String(fd.get('name') || ''),
                  type: String(fd.get('type') || 'PnL'),
                  frequency: String(fd.get('frequency') || 'On-Demand'),
                });
              }}
              className="p-5 space-y-3 text-xs"
            >
              <div>
                <label className="block text-slate-400 mb-1">Report Title</label>
                <input
                  name="name"
                  required
                  placeholder="e.g., Intraday Best-Execution TCA Summary"
                  className="w-full bg-[#090e1a] border border-slate-700 rounded-lg px-3 py-2 text-white"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 mb-1">Category</label>
                  <select
                    name="type"
                    className="w-full bg-[#090e1a] border border-slate-700 rounded-lg px-3 py-2 text-white"
                  >
                    <option value="PnL">PnL</option>
                    <option value="Slippage">Slippage</option>
                    <option value="Compliance">Compliance</option>
                    <option value="Custom">Custom</option>
                  </select>
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Schedule</label>
                  <select
                    name="frequency"
                    className="w-full bg-[#090e1a] border border-slate-700 rounded-lg px-3 py-2 text-white"
                  >
                    <option value="On-Demand">On-Demand</option>
                    <option value="Daily">Daily</option>
                    <option value="Weekly">Weekly</option>
                  </select>
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-lg bg-slate-800 text-slate-300 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white font-semibold cursor-pointer"
                >
                  Generate &amp; Save
                </button>
              </div>
            </form>
          </>
        )}

        {modal.type === 'add-user' && (
          <>
            <div className="p-5 border-b border-slate-700 flex items-center justify-between">
              <h3 className="text-base font-bold text-white">+ Add Institutional Desk Operator</h3>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close modal"
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const fd = new FormData(e.currentTarget);
                onSubmitUser({
                  name: String(fd.get('name') || ''),
                  email: String(fd.get('email') || ''),
                  role: String(fd.get('role') || 'Risk Officer'),
                });
              }}
              className="p-5 space-y-3 text-xs"
            >
              <div>
                <label className="block text-slate-400 mb-1">Full Name</label>
                <input
                  name="name"
                  required
                  placeholder="e.g., Julian Mercer"
                  className="w-full bg-[#090e1a] border border-slate-700 rounded-lg px-3 py-2 text-white"
                />
              </div>
              <div>
                <label className="block text-slate-400 mb-1">Corporate Email</label>
                <input
                  name="email"
                  type="email"
                  required
                  placeholder="j.mercer@mevotradecopier.io"
                  className="w-full bg-[#090e1a] border border-slate-700 rounded-lg px-3 py-2 text-white"
                />
              </div>
              <div>
                <label className="block text-slate-400 mb-1">RBAC Role</label>
                <select
                  name="role"
                  className="w-full bg-[#090e1a] border border-slate-700 rounded-lg px-3 py-2 text-white"
                >
                  <option value="Risk Officer">Risk Officer</option>
                  <option value="Execution Trader">Execution Trader</option>
                  <option value="Tier-1 Admin">Tier-1 Admin</option>
                  <option value="Read-Only Auditor">Read-Only Auditor</option>
                </select>
              </div>
              <div className="flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-lg bg-slate-800 text-slate-300 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white font-semibold cursor-pointer"
                >
                  Provision Operator
                </button>
              </div>
            </form>
          </>
        )}
      </div>
    </div>
  );
};
