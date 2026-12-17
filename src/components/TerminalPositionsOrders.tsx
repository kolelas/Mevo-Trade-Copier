import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  Copy,
  Download,
  Filter,
  Search,
  X,
} from 'lucide-react';
import type { MasterAccount, SubAccount } from '../types/copier';
import type { InspectionTarget } from './InspectionDrawer';
import type { AnalyticsTrade } from '../data/performanceAnalytics';
import { formatSignedCurrency } from '../data/performanceAnalytics';
import {
  TERMINAL_EXPIRIES,
  TERMINAL_QUOTES,
  getTerminalOptionChain,
  type MasterOrderRecord,
  type MasterPosition,
  type TerminalQuoteItem,
} from '../data/masterWorkspaceData';
import { rankBySmartSearch, scoreSmartQuery, type MatchKind } from '../utils/smartSearch';
import { copyTextToClipboard, triggerCsvDownload } from '../utils/storage';

interface TerminalPositionsOrdersProps {
  master: MasterAccount;
  hydratedBalance: number;
  hydratedEquity: number;
  hydratedUsedMargin: number;
  hydratedRealisedPnl: number;
  freeMarginUsd: number;
  linkedSubs: SubAccount[];
  positions: MasterPosition[];
  orders: MasterOrderRecord[];
  closedTrades: AnalyticsTrade[];
  initialSelectedTicket: string;
  onInspect: (target: InspectionTarget) => void;
  onToast: (message: string, type: 'success' | 'error' | 'warning' | 'info') => void;
}

type BottomTab = 'positions' | 'balances' | 'orders' | 'closed';

function MatchBadge({ kind, pct }: { kind: MatchKind; pct: number }) {
  if (kind === 'exact' || kind === 'prefix') {
    return (
      <span className="text-[10px] font-mono-num text-emerald-400 font-semibold">Exact</span>
    );
  }
  if (kind === 'contains' || kind === 'alias') {
    return (
      <span className="text-[10px] font-mono-num text-cyan-400 font-semibold">Match</span>
    );
  }
  return (
    <span className="text-[10px] font-mono-num text-amber-300 font-semibold">
      Similar · {pct}%
    </span>
  );
}

export const TerminalPositionsOrders: React.FC<TerminalPositionsOrdersProps> = ({
  master,
  hydratedBalance,
  hydratedEquity,
  hydratedUsedMargin,
  hydratedRealisedPnl,
  freeMarginUsd,
  linkedSubs,
  positions,
  orders,
  closedTrades,
  initialSelectedTicket,
  onInspect,
  onToast,
}) => {
  // Top-Left Quotes state
  const [quoteVenue, setQuoteVenue] = useState<string>('All');
  const [quoteInstType, setQuoteInstType] = useState<string>('All');
  const [quoteCcy, setQuoteCcy] = useState<string>('All');
  const [quoteSearch, setQuoteSearch] = useState<string>('');
  const [quotePopupOpen, setQuotePopupOpen] = useState<boolean>(false);
  const [selectedQuote, setSelectedQuote] = useState<TerminalQuoteItem>(TERMINAL_QUOTES[0]);

  // Top-Right Options / Liquidity Matrix state
  const [optVenue, setOptVenue] = useState<string>('LMAX Prime');
  const [optSymbol, setOptSymbol] = useState<string>('XAUUSD');
  const [optStrikeFilter, setOptStrikeFilter] = useState<string>('All');
  const [optExpiry, setOptExpiry] = useState<string>(TERMINAL_EXPIRIES[1]);
  const [stagedOptionLeg, setStagedOptionLeg] = useState<{
    side: 'Call' | 'Put';
    strike: number;
    bid: number;
    ask: number;
    delta: number;
  } | null>(null);

  // Bottom Positions & Balances state
  const [bottomTab, setBottomTab] = useState<BottomTab>('orders');
  const [bottomSearch, setBottomSearch] = useState<string>('');
  const [bottomPopupOpen, setBottomPopupOpen] = useState<boolean>(false);
  const [dateWindow, setDateWindow] = useState<'7d' | '3d' | '24h' | 'All'>('7d');
  const [startDate, setStartDate] = useState<string>('2026-12-09');
  const [endDate, setEndDate] = useState<string>('2026-12-16');
  const [showFilters, setShowFilters] = useState<boolean>(false);
  const [orderStatusFilter, setOrderStatusFilter] = useState<string>('All');
  const [sideFilter, setSideFilter] = useState<'All' | 'Buy' | 'Sell'>('All');

  const [expandedPositions, setExpandedPositions] = useState<Record<string, boolean>>(() =>
    initialSelectedTicket ? { [initialSelectedTicket]: true } : {}
  );
  const [expandedOrders, setExpandedOrders] = useState<Record<string, boolean>>({});
  const [canceledOrderIds, setCanceledOrderIds] = useState<Record<string, boolean>>({});
  const [highlightedId, setHighlightedId] = useState<string | null>(initialSelectedTicket || null);

  const quoteSearchWrapRef = useRef<HTMLDivElement>(null);
  const bottomSearchWrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (initialSelectedTicket) {
      setBottomTab('positions');
      setExpandedPositions((prev) => ({ ...prev, [initialSelectedTicket]: true }));
      setHighlightedId(initialSelectedTicket);
    }
  }, [initialSelectedTicket]);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (quoteSearchWrapRef.current && !quoteSearchWrapRef.current.contains(e.target as Node)) {
        setQuotePopupOpen(false);
      }
      if (bottomSearchWrapRef.current && !bottomSearchWrapRef.current.contains(e.target as Node)) {
        setBottomPopupOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  // Sync Options symbol when clicking a quote row
  const handleSelectQuoteRow = (q: TerminalQuoteItem) => {
    setSelectedQuote(q);
    setOptSymbol(q.baseSymbol);
    setOptVenue(q.venue);
    setStagedOptionLeg(null);
  };

  // Filtered Quotes
  const filteredQuotes = useMemo(() => {
    const base = TERMINAL_QUOTES.filter((q) => {
      if (quoteVenue !== 'All' && q.venue !== quoteVenue) return false;
      if (quoteInstType !== 'All' && q.instrumentType !== quoteInstType) return false;
      if (quoteCcy !== 'All' && q.quoteCcy !== quoteCcy) return false;
      return true;
    });
    if (!quoteSearch.trim()) return base;
    return rankBySmartSearch(
      base,
      quoteSearch,
      (q) => [
        { label: 'Symbol', text: q.symbol, weight: 1.2 },
        { label: 'Base', text: q.baseSymbol, weight: 1.15 },
        { label: 'Venue', text: q.venue, weight: 1.0 },
        { label: 'Type', text: q.instrumentType, weight: 0.9 },
        { label: 'CCY', text: q.quoteCcy, weight: 0.85 },
      ],
      20
    ).map((h) => h.item);
  }, [quoteVenue, quoteInstType, quoteCcy, quoteSearch]);

  const quoteSearchHits = useMemo(() => {
    if (!quoteSearch.trim()) return [];
    return rankBySmartSearch(
      TERMINAL_QUOTES,
      quoteSearch,
      (q) => [
        { label: 'Symbol', text: q.symbol, weight: 1.25 },
        { label: 'Base', text: q.baseSymbol, weight: 1.15 },
        { label: 'Venue', text: q.venue, weight: 1.0 },
        { label: 'Type', text: q.instrumentType, weight: 0.9 },
      ],
      8
    );
  }, [quoteSearch]);

  // Options Chain data
  const optionChain = useMemo(() => {
    const chain = getTerminalOptionChain(optSymbol, optExpiry);
    const filteredRows =
      optStrikeFilter === 'All'
        ? chain.rows
        : chain.rows.filter((r) => String(r.strike) === optStrikeFilter);
    return { ...chain, filteredRows };
  }, [optSymbol, optExpiry, optStrikeFilter]);

  // Effective Orders (reflects in-session Cxl clicks)
  const effectiveOrders = useMemo(
    () =>
      orders.map((o) =>
        canceledOrderIds[o.orderId]
          ? {
              ...o,
              status: 'Canceled' as const,
              reason: 'Canceled via Positions & Orders terminal',
            }
          : o
      ),
    [orders, canceledOrderIds]
  );

  // Combined search popup hits across Positions, Orders & Closed Trades
  const bottomSearchHits = useMemo(() => {
    const q = bottomSearch.trim();
    if (!q) return [];
    type Hit =
      | {
          uid: string;
          kind: 'Position';
          tab: BottomTab;
          id: string;
          title: string;
          sub: string;
          status: string;
          match: ReturnType<typeof scoreSmartQuery>;
        }
      | {
          uid: string;
          kind: 'Order';
          tab: BottomTab;
          id: string;
          title: string;
          sub: string;
          status: string;
          match: ReturnType<typeof scoreSmartQuery>;
        }
      | {
          uid: string;
          kind: 'Closed Trade';
          tab: BottomTab;
          id: string;
          title: string;
          sub: string;
          status: string;
          match: ReturnType<typeof scoreSmartQuery>;
        };

    const all: Hit[] = [];
    for (const p of positions) {
      const m = scoreSmartQuery(q, [
        { label: 'Ticket', text: p.ticket, weight: 1.25 },
        { label: 'Symbol', text: p.symbol, weight: 1.2 },
        { label: 'Direction', text: p.side, weight: 0.9 },
        { label: 'Copied', text: p.copiedStatus, weight: 0.9 },
      ]);
      if (m.kind !== 'none') {
        all.push({
          uid: `p-${p.ticket}`,
          kind: 'Position',
          tab: 'positions',
          id: p.ticket,
          title: `${p.ticket} · ${p.symbol} ${p.side}`,
          sub: `${p.volume.toFixed(2)} lots @ ${p.entryPrice} (${p.copiedCount}/${p.totalSubs} copied)`,
          status: p.copiedStatus,
          match: m,
        });
      }
    }

    for (const o of effectiveOrders) {
      const m = scoreSmartQuery(q, [
        { label: 'Order ID', text: o.orderId, weight: 1.25 },
        { label: 'Instrument', text: o.desc ?? o.symbol, weight: 1.15 },
        { label: 'Symbol', text: o.symbol, weight: 1.1 },
        { label: 'Status', text: o.status, weight: 1.0 },
        { label: 'Dest', text: o.dest, weight: 0.95 },
        { label: 'Side', text: o.side, weight: 0.85 },
        { label: 'Reason', text: o.reason, weight: 0.85 },
      ]);
      if (m.kind !== 'none') {
        all.push({
          uid: `o-${o.orderId}`,
          kind: 'Order',
          tab: 'orders',
          id: o.orderId,
          title: `${o.orderId} · ${o.side} ${o.qty} ${o.desc ?? o.symbol}`,
          sub: `${o.type} @ ${o.price} · Dest ${o.dest} · ${o.timestamp}`,
          status: o.status,
          match: m,
        });
      }
    }

    for (const t of closedTrades) {
      const m = scoreSmartQuery(q, [
        { label: 'Trade ID', text: t.id, weight: 1.2 },
        { label: 'Symbol', text: t.symbol, weight: 1.1 },
        { label: 'Setup', text: t.setup, weight: 0.95 },
        { label: 'Side', text: t.side, weight: 0.85 },
      ]);
      if (m.kind !== 'none') {
        all.push({
          uid: `t-${t.id}`,
          kind: 'Closed Trade',
          tab: 'closed',
          id: t.id,
          title: `${t.id} · ${t.symbol} ${t.side}`,
          sub: `${t.lots.toFixed(2)} lots · ${t.openDate} ${t.openTime} · ${t.setup}`,
          status: formatSignedCurrency(t.pnl),
          match: m,
        });
      }
    }

    all.sort((a, b) => b.match.score - a.match.score);
    return all.slice(0, 10);
  }, [bottomSearch, positions, effectiveOrders, closedTrades]);

  const filteredPositions = useMemo(() => {
    const base = positions.filter((p) => {
      if (sideFilter !== 'All' && p.side.toLowerCase() !== sideFilter.toLowerCase()) return false;
      return true;
    });
    if (!bottomSearch.trim()) return base;
    return rankBySmartSearch(base, bottomSearch, (p) => [
      { label: 'Ticket', text: p.ticket, weight: 1.2 },
      { label: 'Symbol', text: p.symbol, weight: 1.15 },
      { label: 'Side', text: p.side, weight: 0.9 },
      { label: 'Copied', text: p.copiedStatus, weight: 0.9 },
    ]).map((h) => h.item);
  }, [positions, sideFilter, bottomSearch]);

  const filteredOrders = useMemo(() => {
    const base = effectiveOrders.filter((o) => {
      if (orderStatusFilter !== 'All' && o.status !== orderStatusFilter) return false;
      if (sideFilter !== 'All' && o.side !== sideFilter) return false;
      const age = o.ageDays ?? 1;
      if (dateWindow === '24h' && age > 1) return false;
      if (dateWindow === '3d' && age > 3) return false;
      if (dateWindow === '7d' && age > 7) return false;
      return true;
    });
    if (!bottomSearch.trim()) return base;
    return rankBySmartSearch(base, bottomSearch, (o) => [
      { label: 'Order ID', text: o.orderId, weight: 1.25 },
      { label: 'Desc', text: o.desc ?? o.symbol, weight: 1.15 },
      { label: 'Symbol', text: o.symbol, weight: 1.1 },
      { label: 'Dest', text: o.dest, weight: 0.95 },
      { label: 'Status', text: o.status, weight: 0.95 },
      { label: 'Side', text: o.side, weight: 0.85 },
      { label: 'Reason', text: o.reason, weight: 0.85 },
    ]).map((h) => h.item);
  }, [effectiveOrders, orderStatusFilter, sideFilter, dateWindow, bottomSearch]);

  const filteredClosed = useMemo(() => {
    const base = closedTrades.filter((t) => {
      if (sideFilter !== 'All' && t.side.toLowerCase() !== sideFilter.toLowerCase()) return false;
      return true;
    });
    if (!bottomSearch.trim()) return base;
    return rankBySmartSearch(base, bottomSearch, (t) => [
      { label: 'Trade ID', text: t.id, weight: 1.2 },
      { label: 'Symbol', text: t.symbol, weight: 1.1 },
      { label: 'Setup', text: t.setup, weight: 0.95 },
      { label: 'Side', text: t.side, weight: 0.85 },
    ]).map((h) => h.item);
  }, [closedTrades, sideFilter, bottomSearch]);

  const handleExportTerminalCsv = (copyOnly: boolean) => {
    const csv = [
      'OrderID,Customer,Side,Qty,Desc,Type,Price,TIF,Dest,Status,AvgPrice,FilledQty,Timestamp,Username,Acct',
      ...filteredOrders.map((o) =>
        [
          o.orderId,
          o.customer ?? master.id,
          o.side,
          o.qty,
          o.desc ?? o.symbol,
          o.type,
          o.price,
          o.tif,
          o.dest,
          o.status,
          o.avgPrice,
          o.filledQty,
          `"${o.timestamp}"`,
          o.username ?? 'ejfix',
          `"${o.acct ?? master.name}"`,
        ].join(',')
      ),
    ].join('\n');

    if (copyOnly) {
      void copyTextToClipboard(csv).then((ok) =>
        onToast(ok ? 'Copied Orders CSV to clipboard.' : 'Unable to copy to clipboard.', ok ? 'success' : 'warning')
      );
    } else {
      triggerCsvDownload(`${master.id}-terminal-orders.csv`, csv);
      onToast(`Exported ${filteredOrders.length} orders to CSV.`, 'success');
    }
  };

  return (
    <div className="rounded-xl bg-[#070a0f] border border-[#1d2430] p-2.5 space-y-2.5 text-slate-200">
      {/* TOP SPLIT: QUOTES (LEFT) + OPTIONS & HEDGE MATRIX (RIGHT) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-2.5">
        {/* LEFT PANEL: QUOTES */}
        <section
          aria-label="Quotes Terminal Panel"
          className="xl:col-span-5 rounded-lg bg-[#0d1118] border border-[#1e2532] flex flex-col overflow-hidden"
        >
          <div className="px-3 py-2 border-b border-[#1b2230] flex items-center justify-between bg-[#0f141d]">
            <h3 className="text-xs font-semibold text-white tracking-tight">Quotes</h3>
            <span className="text-[10.5px] font-mono-num text-slate-400">
              Master Feed: {master.lp}
            </span>
          </div>

          {/* Venue Filter Strip (Matches image top-left chips) */}
          <div className="px-3 pt-2.5 pb-1.5 space-y-2 border-b border-[#181f2b]">
            <div className="flex flex-wrap items-center gap-1 text-[11px]">
              {['All', 'Bybit', 'Binance', 'OKX', 'Gate', 'LMAX Prime', 'Deribit'].map((v) => {
                const active = quoteVenue === v;
                return (
                  <button
                    key={v}
                    type="button"
                    onClick={() => setQuoteVenue(v)}
                    className={`px-2.5 py-1 rounded border transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-slate-200 text-slate-950 border-slate-200 font-semibold'
                        : 'bg-transparent text-slate-400 border-transparent hover:text-white hover:bg-[#171e2b]'
                    }`}
                  >
                    {v}
                  </button>
                );
              })}
            </div>

            {/* Instrument Type & Quote Currency Row */}
            <div className="flex flex-wrap items-center justify-between gap-2 text-[10.5px]">
              <div className="flex items-center gap-1 bg-[#090c12] border border-[#1d2432] rounded p-0.5">
                {['All', 'Perpetual', 'Spot', 'Future', 'FX'].map((inst) => (
                  <button
                    key={inst}
                    type="button"
                    onClick={() => setQuoteInstType(inst)}
                    className={`px-2 py-0.5 rounded transition-colors cursor-pointer ${
                      quoteInstType === inst
                        ? 'bg-slate-200 text-slate-950 font-semibold'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {inst}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-1">
                {['All', 'USD', 'USDC', 'USDT', 'BTC', 'ETH'].map((ccy) => (
                  <button
                    key={ccy}
                    type="button"
                    onClick={() => setQuoteCcy(ccy)}
                    className={`px-1.5 py-0.5 rounded border font-mono-num cursor-pointer ${
                      quoteCcy === ccy
                        ? 'bg-slate-200 text-slate-950 border-slate-200 font-semibold'
                        : 'bg-[#090c12] text-slate-400 border-[#1e2532] hover:text-white'
                    }`}
                  >
                    {ccy}
                  </button>
                ))}
              </div>
            </div>

            {/* Quotes Search Box (Submit on Enter or Magnifying Glass Click) */}
            <div ref={quoteSearchWrapRef} className="relative">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  setQuotePopupOpen(true);
                }}
                className="relative flex items-center"
              >
                <button
                  type="submit"
                  aria-label="Search quotes"
                  className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-cyan-400 cursor-pointer"
                >
                  <Search className="w-3.5 h-3.5" />
                </button>
                <input
                  type="text"
                  value={quoteSearch}
                  onChange={(e) => {
                    setQuoteSearch(e.target.value);
                    if (e.target.value.trim()) setQuotePopupOpen(true);
                    else setQuotePopupOpen(false);
                  }}
                  onFocus={() => {
                    if (quoteSearch.trim()) setQuotePopupOpen(true);
                  }}
                  placeholder="Search quotes (e.g. XAU, gold, btc perp, binance)..."
                  className="w-full bg-[#080b11] border border-[#232b3a] focus:border-slate-400 rounded pl-8 pr-7 py-1.5 text-[11px] text-white placeholder:text-slate-500 focus:outline-none"
                />
                {quoteSearch && (
                  <button
                    type="button"
                    onClick={() => {
                      setQuoteSearch('');
                      setQuotePopupOpen(false);
                    }}
                    aria-label="Clear quote search"
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </form>

              {quotePopupOpen && quoteSearch.trim() && (
                <div className="absolute left-0 right-0 top-full mt-1 z-30 rounded-lg bg-[#0d121b] border border-[#2c3547] shadow-2xl overflow-hidden">
                  <div className="px-3 py-1.5 bg-[#111724] border-b border-[#1f2736] flex items-center justify-between text-[10.5px] text-slate-400">
                    <span>Quotes Matches ({quoteSearchHits.length})</span>
                    <button
                      type="button"
                      onClick={() => setQuotePopupOpen(false)}
                      className="text-slate-400 hover:text-white cursor-pointer"
                    >
                      Close
                    </button>
                  </div>
                  {quoteSearchHits.length === 0 ? (
                    <div className="px-3 py-3 text-[11px] text-slate-400">
                      No exact or similar quotes found for &ldquo;{quoteSearch}&rdquo;.
                    </div>
                  ) : (
                    <div className="max-h-56 overflow-y-auto divide-y divide-[#1a2130]">
                      {quoteSearchHits.map(({ item: q, match }) => (
                        <button
                          key={q.id}
                          type="button"
                          onClick={() => {
                            handleSelectQuoteRow(q);
                            setQuotePopupOpen(false);
                          }}
                          className="w-full text-left px-3 py-2 hover:bg-[#172033] flex items-center justify-between gap-2 cursor-pointer"
                        >
                          <div>
                            <div className="text-xs font-mono-num font-bold text-white">
                              {q.symbol}
                            </div>
                            <div className="text-[10.5px] text-slate-400">
                              {q.venue} · {q.instrumentType} · Bid {q.bid} / Ask {q.ask}
                            </div>
                          </div>
                          <MatchBadge kind={match.kind} pct={match.similarityPct} />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Quotes Dense Table */}
          <div className="overflow-x-auto max-h-[340px] overflow-y-auto">
            <table className="w-full text-left text-[11px] font-mono-num">
              <thead className="sticky top-0 bg-[#0d1118] border-b border-[#1d2432] text-slate-400">
                <tr>
                  <th className="py-2 px-3 font-sans font-medium">Symbol ↑</th>
                  <th className="py-2 px-2 font-sans font-medium">Venue</th>
                  <th className="py-2 px-2 text-right font-sans font-medium">Last</th>
                  <th className="py-2 px-2 text-right font-sans font-medium">Bid</th>
                  <th className="py-2 px-2 text-right font-sans font-medium">Ask</th>
                  <th className="py-2 px-3 text-right font-sans font-medium">Change</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#151b26]">
                {filteredQuotes.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-6 text-center font-sans text-slate-500">
                      No instruments match the current venue or search filter.
                    </td>
                  </tr>
                ) : (
                  filteredQuotes.map((q) => {
                    const isSelected = selectedQuote.id === q.id;
                    return (
                      <tr
                        key={q.id}
                        onClick={() => handleSelectQuoteRow(q)}
                        className={`cursor-pointer transition-colors ${
                          isSelected ? 'bg-[#171f2e]' : 'hover:bg-[#131924]'
                        }`}
                      >
                        <td className="py-2 px-3 font-semibold text-white whitespace-nowrap">
                          {q.symbol}
                        </td>
                        <td className="py-2 px-2 font-sans text-slate-300 whitespace-nowrap">
                          {q.venue}
                        </td>
                        <td className="py-2 px-2 text-right text-slate-200">
                          {q.last.toFixed(q.digits)}
                        </td>
                        <td className="py-2 px-2 text-right text-emerald-400">
                          {q.bid.toFixed(q.digits)}
                        </td>
                        <td className="py-2 px-2 text-right text-rose-400">
                          {q.ask.toFixed(q.digits)}
                        </td>
                        <td
                          className={`py-2 px-3 text-right font-semibold ${
                            q.changePct > 0
                              ? 'text-emerald-400'
                              : q.changePct < 0
                                ? 'text-rose-400'
                                : 'text-slate-400'
                          }`}
                        >
                          {q.changePct > 0 ? '+' : ''}
                          {q.changePct.toFixed(2)}%
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </section>

        {/* RIGHT PANEL: OPTIONS / HEDGING LIQUIDITY MATRIX */}
        <section
          aria-label="Options and Hedge Matrix"
          className="xl:col-span-7 rounded-lg bg-[#0d1118] border border-[#1e2532] flex flex-col overflow-hidden"
        >
          <div className="px-3 py-2 border-b border-[#1b2230] flex flex-wrap items-center justify-between gap-2 bg-[#0f141d]">
            <h3 className="text-xs font-semibold text-white tracking-tight">Options</h3>
            <span className="text-[10.5px] font-mono-num text-slate-400">
              Quote Sync: <strong className="text-slate-200">{optSymbol}</strong> · {optVenue}
            </span>
          </div>

          {/* Options Toolbar: Venue, Symbol, Strike + Expiry Date Tabs */}
          <div className="px-3 py-2 border-b border-[#181f2b] flex flex-wrap items-center gap-2 text-[11px]">
            <div className="flex items-center gap-1.5">
              <div className="bg-[#090c12] border border-[#222a38] rounded px-2 py-1">
                <div className="text-[9px] text-slate-500">Venue</div>
                <select
                  aria-label="Options Venue"
                  value={optVenue}
                  onChange={(e) => setOptVenue(e.target.value)}
                  className="bg-transparent text-white font-semibold focus:outline-none cursor-pointer"
                >
                  {['LMAX Prime', 'Deribit', 'Binance', 'OKX', 'Currenex'].map((v) => (
                    <option key={v} value={v} className="bg-[#0d1118]">
                      {v}
                    </option>
                  ))}
                </select>
              </div>

              <div className="bg-[#090c12] border border-[#222a38] rounded px-2 py-1">
                <div className="text-[9px] text-slate-500">Symbol</div>
                <select
                  aria-label="Options Symbol"
                  value={optSymbol}
                  onChange={(e) => {
                    setOptSymbol(e.target.value);
                    setOptStrikeFilter('All');
                  }}
                  className="bg-transparent text-white font-mono-num font-semibold focus:outline-none cursor-pointer"
                >
                  {['XAUUSD', 'BTCUSD', 'EURUSD', 'US100', 'ETHUSD', 'SOLUSDC'].map((s) => (
                    <option key={s} value={s} className="bg-[#0d1118]">
                      {s}
                    </option>
                  ))}
                </select>
              </div>

              <div className="bg-[#090c12] border border-[#222a38] rounded px-2 py-1">
                <div className="text-[9px] text-slate-500">Strike</div>
                <select
                  aria-label="Options Strike Filter"
                  value={optStrikeFilter}
                  onChange={(e) => setOptStrikeFilter(e.target.value)}
                  className="bg-transparent text-white font-mono-num font-semibold focus:outline-none cursor-pointer"
                >
                  <option value="All" className="bg-[#0d1118]">
                    All
                  </option>
                  {optionChain.rows.map((r) => (
                    <option key={r.strike} value={String(r.strike)} className="bg-[#0d1118]">
                      {r.strike}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex items-center gap-1 overflow-x-auto pb-0.5 font-mono-num">
              {TERMINAL_EXPIRIES.map((exp) => (
                <button
                  key={exp}
                  type="button"
                  onClick={() => setOptExpiry(exp)}
                  className={`px-2 py-1 rounded border text-[10.5px] whitespace-nowrap cursor-pointer transition-colors ${
                    optExpiry === exp
                      ? 'bg-[#171f2d] text-white border-slate-300 font-semibold'
                      : 'bg-transparent text-slate-400 border-transparent hover:text-white hover:bg-[#141b28]'
                  }`}
                >
                  {exp}
                </button>
              ))}
            </div>
          </div>

          {/* Calls / Underlying Center / Puts Sub-Header */}
          <div className="px-3 py-1.5 bg-[#090c12] border-b border-[#181f2b] flex flex-wrap items-center justify-between gap-2 text-[11px]">
            <span className="font-semibold text-slate-200">Calls</span>
            <div className="font-mono-num text-[10.5px] text-slate-300 flex items-center gap-3">
              <span>
                Underlying Spot:{' '}
                <strong className="text-white">${optionChain.underlyingSpot.toLocaleString()}</strong>
              </span>
              <strong className="text-white">{optExpiry}</strong>
              <span className="text-slate-400">
                Time to Expiry: <strong className="text-slate-200">{optionChain.timeToExpiry}</strong>
              </span>
            </div>
            <span className="font-semibold text-slate-200">Puts</span>
          </div>

          {/* T-Shape Option Chain Table */}
          <div className="overflow-x-auto max-h-[300px] overflow-y-auto">
            <table className="w-full text-right text-[10.5px] font-mono-num whitespace-nowrap">
              <thead className="sticky top-0 bg-[#0d1118] border-b border-[#1d2432] text-slate-400">
                <tr>
                  <th className="py-1.5 px-1.5">OI</th>
                  <th className="py-1.5 px-1.5">Vega</th>
                  <th className="py-1.5 px-1.5">Theta</th>
                  <th className="py-1.5 px-1.5">BidSz</th>
                  <th className="py-1.5 px-1.5">Bid</th>
                  <th className="py-1.5 px-1.5">Ask</th>
                  <th className="py-1.5 px-1.5">AskSz</th>
                  <th className="py-1.5 px-1.5">Delta</th>
                  <th className="py-1.5 px-2.5 text-center bg-[#121722] text-white font-semibold">
                    Strike ↑
                  </th>
                  <th className="py-1.5 px-1.5">Delta</th>
                  <th className="py-1.5 px-1.5">BidSz</th>
                  <th className="py-1.5 px-1.5">Bid</th>
                  <th className="py-1.5 px-1.5">Ask</th>
                  <th className="py-1.5 px-1.5">AskSz</th>
                  <th className="py-1.5 px-1.5">Theta</th>
                  <th className="py-1.5 px-1.5">Vega</th>
                  <th className="py-1.5 px-1.5">OI</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#151b26]">
                {optionChain.filteredRows.map((row) => (
                  <tr key={row.strike} className="hover:bg-[#131924]">
                    <td className="py-1.5 px-1.5 text-slate-300">{row.call.oi}</td>
                    <td className="py-1.5 px-1.5 text-slate-300">{row.call.vega}</td>
                    <td className="py-1.5 px-1.5 text-slate-400">{row.call.theta}</td>
                    <td className="py-1.5 px-1.5 text-slate-300">{row.call.bidSz}</td>
                    <td className="py-1.5 px-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          setStagedOptionLeg({
                            side: 'Call',
                            strike: row.strike,
                            bid: row.call.bid,
                            ask: row.call.ask,
                            delta: row.call.delta,
                          })
                        }
                        className="text-emerald-400 hover:underline cursor-pointer"
                      >
                        {row.call.bid}
                      </button>
                    </td>
                    <td className="py-1.5 px-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          setStagedOptionLeg({
                            side: 'Call',
                            strike: row.strike,
                            bid: row.call.bid,
                            ask: row.call.ask,
                            delta: row.call.delta,
                          })
                        }
                        className="text-emerald-300 hover:underline cursor-pointer"
                      >
                        {row.call.ask}
                      </button>
                    </td>
                    <td className="py-1.5 px-1.5 text-slate-300">{row.call.askSz}</td>
                    <td className="py-1.5 px-1.5 text-slate-200">{row.call.delta}</td>

                    <td className="py-1.5 px-2.5 text-center bg-[#121722] text-white font-bold">
                      {row.strike}
                    </td>

                    <td className="py-1.5 px-1.5 text-slate-200">{row.put.delta}</td>
                    <td className="py-1.5 px-1.5 text-slate-300">{row.put.bidSz}</td>
                    <td className="py-1.5 px-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          setStagedOptionLeg({
                            side: 'Put',
                            strike: row.strike,
                            bid: row.put.bid,
                            ask: row.put.ask,
                            delta: row.put.delta,
                          })
                        }
                        className="text-rose-400 hover:underline cursor-pointer"
                      >
                        {row.put.bid}
                      </button>
                    </td>
                    <td className="py-1.5 px-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          setStagedOptionLeg({
                            side: 'Put',
                            strike: row.strike,
                            bid: row.put.bid,
                            ask: row.put.ask,
                            delta: row.put.delta,
                          })
                        }
                        className="text-rose-300 hover:underline cursor-pointer"
                      >
                        {row.put.ask}
                      </button>
                    </td>
                    <td className="py-1.5 px-1.5 text-slate-300">{row.put.askSz}</td>
                    <td className="py-1.5 px-1.5 text-slate-400">{row.put.theta}</td>
                    <td className="py-1.5 px-1.5 text-slate-300">{row.put.vega}</td>
                    <td className="py-1.5 px-1.5 text-slate-300">{row.put.oi}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {stagedOptionLeg && (
            <div className="px-3 py-2 bg-[#111722] border-t border-[#1e2636] flex flex-wrap items-center justify-between gap-2 text-[11px]">
              <span className="font-mono-num text-slate-200">
                Selected Hedge Leg:{' '}
                <strong className={stagedOptionLeg.side === 'Call' ? 'text-emerald-400' : 'text-rose-400'}>
                  {optSymbol} {optExpiry} {stagedOptionLeg.strike} {stagedOptionLeg.side}
                </strong>{' '}
                · Bid {stagedOptionLeg.bid} / Ask {stagedOptionLeg.ask} · Delta{' '}
                {stagedOptionLeg.delta}
              </span>
              <button
                type="button"
                onClick={() => setStagedOptionLeg(null)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          )}
        </section>
      </div>

      {/* BOTTOM FULL-WIDTH PANEL: POSITIONS & BALANCES (EXACT TERMINAL MATCH) */}
      <section
        aria-label="Positions and Balances Panel"
        className="rounded-lg bg-[#0d1118] border border-[#1e2532] overflow-hidden"
      >
        <div className="px-3.5 py-2 border-b border-[#181f2b] flex items-center justify-between bg-[#0f141d]">
          <h3 className="text-xs font-semibold text-white tracking-tight">
            Positions &amp; Balances
          </h3>
          <span className="text-[10.5px] font-mono-num text-slate-400">
            Account: {master.id} · {master.name}
          </span>
        </div>

        {/* Sub-Tabs Strip (Positions | Balances | Orders | Closed Trades) */}
        <div className="px-3.5 pt-2 border-b border-[#1a2130] flex flex-wrap items-center gap-5 text-xs">
          {[
            { id: 'positions', label: `Positions (${positions.length})` },
            { id: 'balances', label: 'Balances' },
            { id: 'orders', label: `Orders (${effectiveOrders.length})` },
            { id: 'closed', label: `Closed Trades (${closedTrades.length})` },
          ].map((t) => {
            const active = bottomTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setBottomTab(t.id as BottomTab)}
                className={`pb-2 border-b-2 font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'border-slate-200 text-white font-semibold'
                    : 'border-transparent text-slate-400 hover:text-slate-200'
                }`}
              >
                {t.label}
              </button>
            );
          })}
        </div>

        {/* Toolbar Row matching screenshot bottom controls */}
        <div className="px-3.5 py-2.5 border-b border-[#181f2b] flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2">
            {/* Search Box with Clickable Magnifying Glass + Enter Popover */}
            <div ref={bottomSearchWrapRef} className="relative w-64 sm:w-72">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  setBottomPopupOpen(true);
                }}
                className="relative flex items-center"
              >
                <button
                  type="submit"
                  aria-label="Run positions and orders search"
                  className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-cyan-400 cursor-pointer"
                >
                  <Search className="w-3.5 h-3.5" />
                </button>
                <input
                  type="text"
                  value={bottomSearch}
                  onChange={(e) => {
                    setBottomSearch(e.target.value);
                    if (e.target.value.trim()) setBottomPopupOpen(true);
                    else setBottomPopupOpen(false);
                  }}
                  onFocus={() => {
                    if (bottomSearch.trim()) setBottomPopupOpen(true);
                  }}
                  placeholder="Search order ID, ticket, symbol, status..."
                  className="w-full bg-[#080b11] border border-[#232b3a] focus:border-slate-400 rounded pl-8 pr-7 py-1.5 text-[11px] text-white placeholder:text-slate-500 focus:outline-none"
                />
                {bottomSearch && (
                  <button
                    type="button"
                    onClick={() => {
                      setBottomSearch('');
                      setBottomPopupOpen(false);
                    }}
                    aria-label="Clear positions search"
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </form>

              {bottomPopupOpen && bottomSearch.trim() && (
                <div className="absolute left-0 top-full mt-1 w-[360px] sm:w-[440px] max-w-[92vw] z-30 rounded-lg bg-[#0d121b] border border-[#2c3547] shadow-2xl overflow-hidden">
                  <div className="px-3 py-1.5 bg-[#111724] border-b border-[#1f2736] flex items-center justify-between text-[10.5px] text-slate-400">
                    <span>
                      Search Results for &ldquo;{bottomSearch}&rdquo; ({bottomSearchHits.length})
                    </span>
                    <button
                      type="button"
                      onClick={() => setBottomPopupOpen(false)}
                      className="text-slate-400 hover:text-white cursor-pointer"
                    >
                      Close
                    </button>
                  </div>

                  {bottomSearchHits.length === 0 ? (
                    <div className="px-3 py-4 text-[11px] text-slate-400">
                      No exact or closely related positions, orders, or trades found.
                    </div>
                  ) : (
                    <div className="max-h-72 overflow-y-auto divide-y divide-[#1a2130]">
                      {bottomSearchHits.map((hit) => (
                        <button
                          key={hit.uid}
                          type="button"
                          onClick={() => {
                            setBottomTab(hit.tab);
                            setHighlightedId(hit.id);
                            if (hit.kind === 'Position') {
                              setExpandedPositions((prev) => ({ ...prev, [hit.id]: true }));
                            } else if (hit.kind === 'Order') {
                              setExpandedOrders((prev) => ({ ...prev, [hit.id]: true }));
                            } else if (hit.kind === 'Closed Trade') {
                              onInspect({ type: 'analytics-trade', tradeId: hit.id });
                            }
                            setBottomPopupOpen(false);
                          }}
                          className="w-full text-left px-3 py-2 hover:bg-[#172033] flex items-center justify-between gap-2 cursor-pointer"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 text-[10px] text-slate-400">
                              <span className="font-semibold text-cyan-400">{hit.kind}</span>
                              <span>·</span>
                              <MatchBadge kind={hit.match.kind} pct={hit.match.similarityPct} />
                            </div>
                            <div className="text-xs font-mono-num font-bold text-white truncate">
                              {hit.title}
                            </div>
                            <div className="text-[10.5px] text-slate-400 truncate">{hit.sub}</div>
                          </div>
                          <span className="text-[10.5px] font-mono-num text-slate-200 shrink-0">
                            {hit.status}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Quick Date Window Pills (7d | 3d | 24h | All) */}
            <div className="flex items-center gap-1 bg-[#080b11] border border-[#1d2432] rounded p-0.5 text-[11px] font-mono-num">
              {(['7d', '3d', '24h', 'All'] as const).map((win) => (
                <button
                  key={win}
                  type="button"
                  onClick={() => setDateWindow(win)}
                  className={`px-2.5 py-1 rounded cursor-pointer transition-colors ${
                    dateWindow === win
                      ? 'bg-slate-200 text-slate-950 font-semibold'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {win}
                </button>
              ))}
            </div>

            {/* Start / End Date + Funnel Filter Trigger */}
            <div className="flex items-center gap-1.5 text-[11px] font-mono-num">
              <input
                type="date"
                aria-label="Start Date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="bg-[#080b11] border border-[#232b3a] rounded px-2 py-1 text-slate-300"
              />
              <span className="text-slate-500">→</span>
              <input
                type="date"
                aria-label="End Date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="bg-[#080b11] border border-[#232b3a] rounded px-2 py-1 text-slate-300"
              />
              <button
                type="button"
                onClick={() => setShowFilters((s) => !s)}
                aria-label="Toggle order and position filters"
                className={`p-1.5 rounded border cursor-pointer transition-colors ${
                  showFilters || orderStatusFilter !== 'All' || sideFilter !== 'All'
                    ? 'bg-slate-200 text-slate-950 border-slate-200'
                    : 'bg-[#080b11] text-slate-300 border-[#232b3a] hover:text-white'
                }`}
              >
                <Filter className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => handleExportTerminalCsv(true)}
              title="Copy CSV to clipboard"
              className="p-1.5 rounded bg-[#080b11] hover:bg-[#171f2e] border border-[#232b3a] text-slate-300 hover:text-white cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => handleExportTerminalCsv(false)}
              title="Download CSV"
              className="p-1.5 rounded bg-[#080b11] hover:bg-[#171f2e] border border-[#232b3a] text-slate-300 hover:text-white cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Collapsible Side & Status Filter Bar */}
        {showFilters && (
          <div className="px-3.5 py-2 bg-[#0a0e15] border-b border-[#181f2b] flex flex-wrap items-center gap-3 text-[11px]">
            <div className="flex items-center gap-1.5">
              <span className="text-slate-400">Side:</span>
              {(['All', 'Buy', 'Sell'] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setSideFilter(s)}
                  className={`px-2 py-0.5 rounded border cursor-pointer ${
                    sideFilter === s
                      ? 'bg-slate-200 text-slate-950 border-slate-200 font-semibold'
                      : 'bg-[#080b11] text-slate-300 border-[#232b3a]'
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>

            {bottomTab === 'orders' && (
              <div className="flex items-center gap-1.5">
                <span className="text-slate-400">Status:</span>
                <select
                  value={orderStatusFilter}
                  onChange={(e) => setOrderStatusFilter(e.target.value)}
                  className="bg-[#080b11] border border-[#232b3a] rounded px-2 py-1 text-slate-200 cursor-pointer"
                >
                  <option value="All">All Statuses</option>
                  <option value="New">New</option>
                  <option value="Filled">Filled</option>
                  <option value="Partially Filled">Partially Filled</option>
                  <option value="Canceled">Canceled</option>
                  <option value="Rejected">Rejected</option>
                </select>
              </div>
            )}
          </div>
        )}

        {/* TAB 1: POSITIONS */}
        {bottomTab === 'positions' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[11px] font-mono-num">
              <thead className="bg-[#0a0e15] border-b border-[#1c2330] text-slate-400">
                <tr>
                  <th className="py-2 px-3 w-8" />
                  <th className="py-2 px-2">Ticket</th>
                  <th className="py-2 px-2">Symbol</th>
                  <th className="py-2 px-2">Side</th>
                  <th className="py-2 px-2 text-right">Qty</th>
                  <th className="py-2 px-2 text-right">Entry Price</th>
                  <th className="py-2 px-2 text-right">Mark Price</th>
                  <th className="py-2 px-2 text-right">SL / TP</th>
                  <th className="py-2 px-2 text-right">Unrealised P&amp;L</th>
                  <th className="py-2 px-3 text-right">Copy Parity</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#151b26]">
                {filteredPositions.length === 0 ? (
                  <tr>
                    <td colSpan={10} className="py-8 text-center font-sans text-slate-500">
                      No open positions match your current query or filter.
                    </td>
                  </tr>
                ) : (
                  filteredPositions.map((pos) => {
                    const expanded = !!expandedPositions[pos.ticket];
                    const isHi = highlightedId === pos.ticket;
                    return (
                      <React.Fragment key={pos.ticket}>
                        <tr
                          onClick={() =>
                            setExpandedPositions((prev) => ({
                              ...prev,
                              [pos.ticket]: !prev[pos.ticket],
                            }))
                          }
                          className={`cursor-pointer transition-colors ${
                            isHi ? 'bg-[#172133]' : 'hover:bg-[#131924]'
                          }`}
                        >
                          <td className="py-2.5 px-3 text-slate-400">
                            {expanded ? (
                              <ChevronDown className="w-3.5 h-3.5 text-white" />
                            ) : (
                              <ChevronRight className="w-3.5 h-3.5" />
                            )}
                          </td>
                          <td className="py-2.5 px-2 text-slate-200 font-semibold">{pos.ticket}</td>
                          <td className="py-2.5 px-2 text-white font-bold">{pos.symbol}</td>
                          <td
                            className={`py-2.5 px-2 font-semibold ${
                              pos.side === 'BUY' ? 'text-emerald-400' : 'text-rose-400'
                            }`}
                          >
                            {pos.side === 'BUY' ? 'Buy' : 'Sell'}
                          </td>
                          <td className="py-2.5 px-2 text-right text-white">
                            {pos.volume.toFixed(2)}
                          </td>
                          <td className="py-2.5 px-2 text-right text-slate-300">
                            {pos.entryPrice}
                          </td>
                          <td className="py-2.5 px-2 text-right text-slate-200">
                            {pos.currentPrice}
                          </td>
                          <td className="py-2.5 px-2 text-right text-slate-400">
                            {pos.sl} / {pos.tp}
                          </td>
                          <td
                            className={`py-2.5 px-2 text-right font-bold ${
                              pos.floatingPnl >= 0 ? 'text-emerald-400' : 'text-rose-400'
                            }`}
                          >
                            {pos.floatingPnl >= 0 ? '+' : ''}${pos.floatingPnl.toLocaleString()}
                          </td>
                          <td className="py-2.5 px-3 text-right">
                            <span
                              className={`inline-block px-2.5 py-0.5 rounded font-sans text-[10px] font-semibold ${
                                pos.copiedStatus === 'Fully Copied'
                                  ? 'bg-[#103828] text-emerald-300 border border-[#1a5940]'
                                  : 'bg-[#3b2a10] text-amber-300 border border-[#5f4318]'
                              }`}
                            >
                              {pos.copiedCount}/{pos.totalSubs} {pos.copiedStatus}
                            </span>
                          </td>
                        </tr>

                        {expanded && (
                          <tr className="bg-[#080b11]">
                            <td colSpan={10} className="px-6 py-3">
                              <div className="text-[11px] font-sans font-semibold text-slate-300 mb-2">
                                Sub-Account Slave Fill Breakdown · {pos.ticket} ({pos.symbol})
                              </div>
                              {pos.slaveDistributions.length === 0 ? (
                                <div className="text-[11px] font-sans text-slate-400">
                                  All {pos.totalSubs} linked sleeves filled with zero delta.
                                </div>
                              ) : (
                                <table className="w-full text-left text-[11px] font-mono-num border border-[#1a2130] rounded overflow-hidden">
                                  <thead className="bg-[#0d1118] text-slate-400">
                                    <tr>
                                      <th className="py-1.5 px-3">Sub ID</th>
                                      <th className="py-1.5 px-2 font-sans">Client Sleeve</th>
                                      <th className="py-1.5 px-2 font-sans">Broker</th>
                                      <th className="py-1.5 px-2 text-right">Target Lots</th>
                                      <th className="py-1.5 px-2 text-right">Filled Lots</th>
                                      <th className="py-1.5 px-2 text-right">Latency</th>
                                      <th className="py-1.5 px-2 text-right">Slippage</th>
                                      <th className="py-1.5 px-3 text-right">Status</th>
                                    </tr>
                                  </thead>
                                  <tbody className="divide-y divide-[#151b26]">
                                    {pos.slaveDistributions.map((sd) => (
                                      <tr
                                        key={sd.subId}
                                        onClick={() => onInspect({ type: 'sub-account', id: sd.subId })}
                                        className="hover:bg-[#131924] cursor-pointer"
                                      >
                                        <td className="py-1.5 px-3 text-cyan-400">{sd.subId}</td>
                                        <td className="py-1.5 px-2 font-sans text-white">
                                          {sd.client}
                                        </td>
                                        <td className="py-1.5 px-2 font-sans text-slate-400">
                                          {sd.broker}
                                        </td>
                                        <td className="py-1.5 px-2 text-right text-slate-300">
                                          {sd.allocatedLots.toFixed(2)}
                                        </td>
                                        <td className="py-1.5 px-2 text-right text-white font-semibold">
                                          {sd.filledLots.toFixed(2)}
                                        </td>
                                        <td className="py-1.5 px-2 text-right text-cyan-300">
                                          {sd.latencyMs.toFixed(2)}ms
                                        </td>
                                        <td
                                          className={`py-1.5 px-2 text-right ${
                                            sd.slippageBps <= 0 ? 'text-emerald-400' : 'text-amber-400'
                                          }`}
                                        >
                                          {sd.slippageBps} bps
                                        </td>
                                        <td className="py-1.5 px-3 text-right font-sans">
                                          <span
                                            className={
                                              sd.status === 'Filled'
                                                ? 'text-emerald-400'
                                                : 'text-amber-300'
                                            }
                                          >
                                            {sd.status}
                                          </span>
                                        </td>
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              )}
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* TAB 2: BALANCES */}
        {bottomTab === 'balances' && (
          <div className="p-4 space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5 font-mono-num text-xs">
              {[
                { label: 'Committed Pool', val: `$${master.capitalNum.toFixed(2)}M`, cls: 'text-white' },
                { label: 'Cash Balance', val: `$${(hydratedBalance / 1e6).toFixed(2)}M`, cls: 'text-slate-200' },
                { label: 'Broker Equity', val: `$${(hydratedEquity / 1e6).toFixed(2)}M`, cls: 'text-cyan-300' },
                { label: 'Used Margin', val: `$${(hydratedUsedMargin / 1e6).toFixed(2)}M`, cls: 'text-amber-300' },
                { label: 'Free Margin', val: `$${(freeMarginUsd / 1e6).toFixed(2)}M`, cls: 'text-emerald-400' },
                {
                  label: 'Unrealised P&L',
                  val: `${master.openPnl >= 0 ? '+' : ''}$${master.openPnl.toLocaleString()}`,
                  cls: master.openPnl >= 0 ? 'text-emerald-400' : 'text-rose-400',
                },
                {
                  label: 'Realised (YTD)',
                  val: `+$${(hydratedRealisedPnl / 1000).toFixed(1)}K`,
                  cls: 'text-emerald-400',
                },
              ].map((b) => (
                <div
                  key={b.label}
                  className="rounded bg-[#090d14] border border-[#1a2230] px-3 py-2.5"
                >
                  <div className="text-[10px] font-sans text-slate-400">{b.label}</div>
                  <div className={`text-sm font-bold mt-1 ${b.cls}`}>{b.val}</div>
                </div>
              ))}
            </div>

            <div className="overflow-x-auto border border-[#1a2230] rounded">
              <table className="w-full text-left text-[11px] font-mono-num">
                <thead className="bg-[#0a0e15] border-b border-[#1c2330] text-slate-400">
                  <tr>
                    <th className="py-2 px-3">Sleeve / Account</th>
                    <th className="py-2 px-2 font-sans">Broker</th>
                    <th className="py-2 px-2 font-sans">Allocation Mode</th>
                    <th className="py-2 px-2 text-right">Balance</th>
                    <th className="py-2 px-2 text-right">Equity</th>
                    <th className="py-2 px-2 text-right">Open Lots</th>
                    <th className="py-2 px-3 text-right">Daily DD</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#151b26]">
                  {linkedSubs.map((s) => (
                    <tr
                      key={s.id}
                      onClick={() => onInspect({ type: 'sub-account', id: s.id })}
                      className="hover:bg-[#131924] cursor-pointer"
                    >
                      <td className="py-2 px-3 text-cyan-400 font-semibold">
                        {s.id} · <span className="font-sans text-white">{s.client}</span>
                      </td>
                      <td className="py-2 px-2 font-sans text-slate-300">{s.broker}</td>
                      <td className="py-2 px-2 font-sans text-slate-300">{s.mode}</td>
                      <td className="py-2 px-2 text-right text-slate-300">
                        ${s.balance.toLocaleString()}
                      </td>
                      <td className="py-2 px-2 text-right text-white font-semibold">
                        ${s.equity.toLocaleString()}
                      </td>
                      <td className="py-2 px-2 text-right text-cyan-300">
                        {s.openLots.toFixed(2)}
                      </td>
                      <td className="py-2 px-3 text-right text-emerald-400">
                        {s.dailyDd.toFixed(2)}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 3: ORDERS (EXACT SCREENSHOT TABLE LAYOUT) */}
        {bottomTab === 'orders' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[11px] font-mono-num whitespace-nowrap">
              <thead className="bg-[#0a0e15] border-b border-[#1c2330] text-slate-400">
                <tr>
                  <th className="py-2 px-2.5 w-7" />
                  <th className="py-2 px-2 font-sans font-medium">Order</th>
                  <th className="py-2 px-2 font-sans font-medium">Customer</th>
                  <th className="py-2 px-2 font-sans font-medium">Side</th>
                  <th className="py-2 px-2 text-right font-sans font-medium">Qty</th>
                  <th className="py-2 px-2 font-sans font-medium">Desc</th>
                  <th className="py-2 px-2 font-sans font-medium">Type</th>
                  <th className="py-2 px-2 text-right font-sans font-medium">Price</th>
                  <th className="py-2 px-2 font-sans font-medium">TIF</th>
                  <th className="py-2 px-2 font-sans font-medium">Dest</th>
                  <th className="py-2 px-2 text-center font-sans font-medium">Status</th>
                  <th className="py-2 px-2 text-center font-sans font-medium">Cxl</th>
                  <th className="py-2 px-2 text-right font-sans font-medium">Avg Price</th>
                  <th className="py-2 px-2 text-right font-sans font-medium">Filled Qty</th>
                  <th className="py-2 px-2 text-right font-sans font-medium">↓ Timestamp</th>
                  <th className="py-2 px-2 font-sans font-medium">Username</th>
                  <th className="py-2 px-3 font-sans font-medium">Acct</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#151b26]">
                {filteredOrders.length === 0 ? (
                  <tr>
                    <td colSpan={17} className="py-8 text-center font-sans text-slate-500">
                      No orders match your current search or filters.
                    </td>
                  </tr>
                ) : (
                  filteredOrders.map((ord) => {
                    const expanded = !!expandedOrders[ord.orderId];
                    const canCancel = ord.status === 'New' || ord.status === 'Partially Filled';
                    const isHi = highlightedId === ord.orderId;

                    const statusBadgeCls =
                      ord.status === 'Filled'
                        ? 'bg-[#113f2b] text-emerald-300 border border-[#1d6445]'
                        : ord.status === 'New'
                          ? 'bg-[#1a497a] text-sky-200 border border-[#2a6db0]'
                          : ord.status === 'Partially Filled'
                            ? 'bg-[#453112] text-amber-300 border border-[#6e4e1c]'
                            : ord.status === 'Rejected'
                              ? 'bg-[#4a1820] text-rose-300 border border-[#782633]'
                              : 'bg-[#2a313d] text-slate-300 border border-[#3d4759]';

                    return (
                      <React.Fragment key={ord.orderId}>
                        <tr
                          onClick={() =>
                            setExpandedOrders((prev) => ({
                              ...prev,
                              [ord.orderId]: !prev[ord.orderId],
                            }))
                          }
                          className={`cursor-pointer transition-colors ${
                            isHi ? 'bg-[#172133]' : 'hover:bg-[#131924]'
                          }`}
                        >
                          <td className="py-2 px-2.5 text-slate-500">
                            {expanded ? (
                              <ChevronDown className="w-3.5 h-3.5 text-white" />
                            ) : (
                              <ChevronRight className="w-3.5 h-3.5" />
                            )}
                          </td>
                          <td className="py-2 px-2 text-slate-200">{ord.orderId}</td>
                          <td className="py-2 px-2 text-slate-400">{ord.customer ?? master.id}</td>
                          <td
                            className={`py-2 px-2 font-semibold ${
                              ord.side === 'Buy' ? 'text-emerald-400' : 'text-rose-400'
                            }`}
                          >
                            {ord.side}
                          </td>
                          <td className="py-2 px-2 text-right text-white">{ord.qty}</td>
                          <td className="py-2 px-2 text-white font-semibold">
                            {ord.desc ?? ord.symbol}
                          </td>
                          <td className="py-2 px-2 font-sans text-slate-300">{ord.type}</td>
                          <td className="py-2 px-2 text-right text-slate-200">
                            {ord.price.toLocaleString()}
                          </td>
                          <td className="py-2 px-2 text-slate-400">{ord.tif}</td>
                          <td className="py-2 px-2 text-slate-300">{ord.dest}</td>
                          <td className="py-2 px-2 text-center">
                            <span
                              className={`inline-block min-w-[78px] px-2.5 py-0.5 rounded font-sans text-[10px] font-semibold ${statusBadgeCls}`}
                            >
                              {ord.status}
                            </span>
                          </td>
                          <td
                            className="py-2 px-2 text-center"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <button
                              type="button"
                              disabled={!canCancel}
                              onClick={() => {
                                setCanceledOrderIds((prev) => ({ ...prev, [ord.orderId]: true }));
                                onToast(`Canceled order ${ord.orderId}.`, 'warning');
                              }}
                              title={canCancel ? `Cancel order ${ord.orderId}` : 'Order closed'}
                              className={`text-xs font-bold px-1.5 py-0.5 rounded ${
                                canCancel
                                  ? 'text-slate-300 hover:text-rose-400 hover:bg-[#1b2230] cursor-pointer'
                                  : 'text-slate-600 cursor-not-allowed'
                              }`}
                            >
                              ×
                            </button>
                          </td>
                          <td className="py-2 px-2 text-right text-slate-300">
                            {ord.avgPrice > 0 ? ord.avgPrice.toLocaleString() : '0'}
                          </td>
                          <td className="py-2 px-2 text-right text-slate-200">{ord.filledQty}</td>
                          <td className="py-2 px-2 text-right text-slate-400">{ord.timestamp}</td>
                          <td className="py-2 px-2 font-sans text-slate-400">
                            {ord.username ?? 'ejfix'}
                          </td>
                          <td className="py-2 px-3 font-sans text-slate-300 max-w-[160px] truncate">
                            {ord.acct ?? master.name}
                          </td>
                        </tr>

                        {expanded && (
                          <tr className="bg-[#080b11]">
                            <td colSpan={17} className="px-6 py-2.5 text-[11px] font-sans text-slate-300">
                              <div className="flex flex-wrap items-center justify-between gap-3">
                                <span>
                                  <strong className="text-white">Execution Trace:</strong> Pool{' '}
                                  <span className="font-mono-num text-cyan-400">{ord.masterId}</span>{' '}
                                  routed via{' '}
                                  <span className="font-mono-num text-slate-200">{ord.dest}</span>{' '}
                                  ({ord.tif} {ord.type}).{' '}
                                  {ord.reason ? (
                                    <span className="text-amber-300">Note: {ord.reason}</span>
                                  ) : (
                                    <span className="text-emerald-400">
                                      No rejection or routing warnings.
                                    </span>
                                  )}
                                </span>
                                <span className="font-mono-num text-slate-400">
                                  Fill Ratio:{' '}
                                  {ord.qty > 0 ? ((ord.filledQty / ord.qty) * 100).toFixed(1) : '0.0'}%
                                </span>
                              </div>
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* TAB 4: CLOSED TRADES */}
        {bottomTab === 'closed' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[11px] font-mono-num">
              <thead className="bg-[#0a0e15] border-b border-[#1c2330] text-slate-400">
                <tr>
                  <th className="py-2 px-3">Trade ID</th>
                  <th className="py-2 px-2">Date / Time</th>
                  <th className="py-2 px-2">Symbol</th>
                  <th className="py-2 px-2">Side</th>
                  <th className="py-2 px-2 text-right">Lots</th>
                  <th className="py-2 px-2 text-right">Entry → Exit</th>
                  <th className="py-2 px-2 text-right">Slippage</th>
                  <th className="py-2 px-3 text-right">Net P&amp;L</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#151b26]">
                {filteredClosed.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-8 text-center font-sans text-slate-500">
                      No closed trades match your query.
                    </td>
                  </tr>
                ) : (
                  filteredClosed.map((t) => (
                    <tr
                      key={t.id}
                      onClick={() => onInspect({ type: 'analytics-trade', tradeId: t.id })}
                      className={`cursor-pointer ${
                        highlightedId === t.id ? 'bg-[#172133]' : 'hover:bg-[#131924]'
                      }`}
                    >
                      <td className="py-2 px-3 text-cyan-400 font-semibold">{t.id}</td>
                      <td className="py-2 px-2 text-slate-400">
                        {t.openDate} {t.openTime}
                      </td>
                      <td className="py-2 px-2 text-white font-bold">{t.symbol}</td>
                      <td
                        className={`py-2 px-2 font-bold ${
                          t.side === 'BUY' ? 'text-emerald-400' : 'text-rose-400'
                        }`}
                      >
                        {t.side}
                      </td>
                      <td className="py-2 px-2 text-right text-slate-200">{t.lots.toFixed(2)}</td>
                      <td className="py-2 px-2 text-right text-slate-300">
                        {t.entryPrice} → {t.exitPrice}
                      </td>
                      <td
                        className={`py-2 px-2 text-right ${
                          t.slippageBps <= 0 ? 'text-emerald-400' : 'text-amber-400'
                        }`}
                      >
                        {t.slippageBps > 0 ? `+${t.slippageBps}` : t.slippageBps} bps
                      </td>
                      <td
                        className={`py-2 px-3 text-right font-bold ${
                          t.pnl >= 0 ? 'text-emerald-400' : 'text-rose-400'
                        }`}
                      >
                        {formatSignedCurrency(t.pnl)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};
