import type { AppState } from '../types/copier';
import { ANALYTICS_TRADES } from '../data/performanceAnalytics';
import { NAV_SECTIONS } from '../data/defaults';
import { MASTER_ORDERS, MASTER_POSITIONS } from '../data/masterWorkspaceData';

export type MatchKind = 'exact' | 'prefix' | 'contains' | 'alias' | 'similar' | 'none';

export interface SmartMatchResult {
  score: number;
  kind: MatchKind;
  similarityPct: number;
  matchedField: string;
}

export interface SearchField {
  label: string;
  text: string | number | undefined | null;
  weight?: number;
}

const DOMAIN_ALIASES: Record<string, string[]> = {
  gold: ['xauusd', 'xau', 'gold.pro'],
  xau: ['xauusd', 'gold'],
  btc: ['btcusd', 'btc_usdt', 'btc_usdc', 'bitcoin'],
  bitcoin: ['btcusd', 'btc_usdt'],
  eth: ['ethusd', 'eth/usd', 'ethereum'],
  nasdaq: ['us100', 'nq', 'ustec'],
  tech: ['us100', 'nasdaq'],
  eur: ['eurusd', 'eur/usd', 'euro'],
  euro: ['eurusd'],
  lon: ['ld4', 'london', 'equinix ld4'],
  london: ['ld4'],
  ny: ['ny4', 'new york', 'secaucus'],
  tokyo: ['ty3', 'asia'],
  rej: ['rejected', 'reject'],
  rjct: ['rejected'],
  fail: ['rejected', 'halted', 'disconnected'],
  canc: ['canceled', 'cancelled'],
  part: ['partially filled', 'partial fill', 'partial sync'],
  fill: ['filled', 'fully copied'],
  kill: ['kill-switch', 'halted', 'flatten'],
  orphan: ['reconciliation', 'orc-', 'desync'],
  desync: ['orphan', 'reconciliation', 'orc-'],
  dd: ['drawdown', 'dailydd'],
  perp: ['perpetual'],
  ai: ['ai-dashboard', 'ai-analysis', 'ai-chat', 'ai-orchestrator', 'ai-control', 'agent', 'mevo ai'],
  agent: ['ai-dashboard', 'ai-analysis', 'ai-chat', 'ai-orchestrator', 'ai-control', 'fundamental', 'sentiment', 'technical', 'risk'],
};

function normalize(raw: string): string {
  return raw.toLowerCase().replace(/[^a-z0-9.\s]/g, ' ').replace(/\s+/g, ' ').trim();
}

function compact(raw: string): string {
  return raw.toLowerCase().replace(/[^a-z0-9]/g, '');
}

function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  if (a.length === 0) return b.length;
  if (b.length === 0) return a.length;

  const prev = new Array<number>(b.length + 1);
  const curr = new Array<number>(b.length + 1);
  for (let j = 0; j <= b.length; j++) prev[j] = j;

  for (let i = 1; i <= a.length; i++) {
    curr[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(curr[j - 1] + 1, prev[j] + 1, prev[j - 1] + cost);
    }
    for (let j = 0; j <= b.length; j++) prev[j] = curr[j];
  }
  return prev[b.length];
}

function diceBigrams(a: string, b: string): number {
  if (a.length < 2 || b.length < 2) return a === b ? 1 : 0;
  const mapA = new Map<string, number>();
  for (let i = 0; i < a.length - 1; i++) {
    const bg = a.slice(i, i + 2);
    mapA.set(bg, (mapA.get(bg) ?? 0) + 1);
  }
  let overlap = 0;
  for (let i = 0; i < b.length - 1; i++) {
    const bg = b.slice(i, i + 2);
    const count = mapA.get(bg) ?? 0;
    if (count > 0) {
      overlap++;
      mapA.set(bg, count - 1);
    }
  }
  return (2 * overlap) / (a.length - 1 + (b.length - 1));
}

function scoreSingleField(rawQuery: string, rawTarget: string): Omit<SmartMatchResult, 'matchedField'> {
  const qNorm = normalize(rawQuery);
  const tNorm = normalize(rawTarget);
  if (!qNorm || !tNorm) {
    return { score: 0, kind: 'none', similarityPct: 0 };
  }

  const qComp = compact(rawQuery);
  const tComp = compact(rawTarget);

  if (qNorm === tNorm || qComp === tComp) {
    return { score: 100, kind: 'exact', similarityPct: 100 };
  }
  if (tNorm.startsWith(qNorm) || tComp.startsWith(qComp)) {
    return { score: 92, kind: 'prefix', similarityPct: 95 };
  }
  if (tNorm.includes(qNorm) || (qComp.length >= 2 && tComp.includes(qComp))) {
    return { score: 84, kind: 'contains', similarityPct: 90 };
  }

  // Multi-word token AND matching
  const qTokens = qNorm.split(' ').filter((t) => t.length > 0);
  if (qTokens.length > 1) {
    const allHit = qTokens.every((tok) => tNorm.includes(tok) || tComp.includes(tok));
    if (allHit) {
      return { score: 78, kind: 'contains', similarityPct: 86 };
    }
  }

  // Domain alias match
  for (const tok of qTokens) {
    const aliases = DOMAIN_ALIASES[tok];
    if (aliases) {
      for (const alias of aliases) {
        if (tNorm.includes(alias) || tComp.includes(compact(alias))) {
          return { score: 74, kind: 'alias', similarityPct: 82 };
        }
      }
    }
  }

  // Fuzzy similarity against whole compact string and individual tokens
  const targetTokens = tNorm.split(' ').filter((t) => t.length >= 2);
  let bestSim = 0;

  const checkPair = (a: string, b: string) => {
    if (a.length < 2 || b.length < 2) return 0;
    const maxLen = Math.max(a.length, b.length);
    const lev = levenshtein(a, b);
    const levRatio = 1 - lev / maxLen;
    const dice = diceBigrams(a, b);
    // Also support prefix/subsequence similarity for partial typos
    const minLen = Math.min(a.length, b.length);
    const prefixLev =
      b.length > a.length && a.length >= 3
        ? 1 - levenshtein(a, b.slice(0, a.length)) / a.length
        : 0;
    return Math.max(levRatio * 0.65 + dice * 0.35, dice, prefixLev * 0.9, minLen >= 3 && lev <= 1 ? 0.72 : 0);
  };

  bestSim = Math.max(bestSim, checkPair(qComp, tComp));
  for (const qTok of qTokens) {
    const qc = compact(qTok);
    for (const tTok of targetTokens) {
      bestSim = Math.max(bestSim, checkPair(qc, compact(tTok)));
    }
  }

  if (bestSim >= 0.44) {
    const pct = Math.min(94, Math.max(46, Math.round(bestSim * 100)));
    return { score: Math.round(35 + bestSim * 35), kind: 'similar', similarityPct: pct };
  }

  return { score: 0, kind: 'none', similarityPct: 0 };
}

export function scoreSmartQuery(query: string, fields: SearchField[]): SmartMatchResult {
  const trimmed = query.trim();
  if (!trimmed) {
    return { score: 100, kind: 'exact', similarityPct: 100, matchedField: '' };
  }

  let best: SmartMatchResult = { score: 0, kind: 'none', similarityPct: 0, matchedField: '' };
  for (const f of fields) {
    if (f.text === undefined || f.text === null) continue;
    const s = String(f.text);
    if (!s.trim()) continue;
    const res = scoreSingleField(trimmed, s);
    const weight = f.weight ?? 1;
    const weightedScore = res.score * weight;
    if (res.kind !== 'none' && weightedScore > best.score) {
      best = {
        score: weightedScore,
        kind: res.kind,
        similarityPct: res.similarityPct,
        matchedField: f.label,
      };
    }
  }
  return best;
}

export interface SmartSearchHit<T> {
  item: T;
  match: SmartMatchResult;
}

export function rankBySmartSearch<T>(
  items: T[],
  query: string,
  getFields: (item: T) => SearchField[],
  limit = 40
): SmartSearchHit<T>[] {
  const trimmed = query.trim();
  if (!trimmed) {
    return items.slice(0, limit).map((item) => ({
      item,
      match: { score: 100, kind: 'exact', similarityPct: 100, matchedField: '' },
    }));
  }

  const hits: SmartSearchHit<T>[] = [];
  for (const item of items) {
    const match = scoreSmartQuery(trimmed, getFields(item));
    if (match.kind !== 'none') {
      hits.push({ item, match });
    }
  }
  hits.sort((a, b) => b.match.score - a.match.score);
  return hits.slice(0, limit);
}

export type GlobalSearchCategory =
  | 'Master Pool'
  | 'Sub-Account'
  | 'Position'
  | 'Order'
  | 'FIX Session'
  | 'Symbol'
  | 'Node'
  | 'Reconciliation'
  | 'Signal Feed'
  | 'Report'
  | 'Operator'
  | 'Trade'
  | 'Module';

export interface GlobalSearchHit {
  uid: string;
  category: GlobalSearchCategory;
  title: string;
  subtitle: string;
  meta: string;
  match: SmartMatchResult;
  action:
    | { type: 'master-workspace'; masterId: string }
    | { type: 'master-order'; masterId: string; orderId: string }
    | { type: 'master-position'; masterId: string; ticket: string }
    | { type: 'inspect-sub'; subId: string }
    | { type: 'inspect-fix'; fixId: string }
    | { type: 'inspect-symbol'; symbolId: number }
    | { type: 'inspect-node'; nodeId: string }
    | { type: 'inspect-orphan'; orphanId: string }
    | { type: 'inspect-feed'; feedId: string }
    | { type: 'inspect-report'; reportId: string }
    | { type: 'inspect-user'; userId: string }
    | { type: 'inspect-trade'; tradeId: string }
    | { type: 'navigate-module'; section: string; subView: string };
}

export function searchGlobalPlatform(query: string, state: AppState, limit = 14): GlobalSearchHit[] {
  const trimmed = query.trim();
  if (!trimmed) return [];

  const candidates: GlobalSearchHit[] = [];

  const pushIfHit = (
    hit: Omit<GlobalSearchHit, 'match'>,
    fields: SearchField[]
  ) => {
    const match = scoreSmartQuery(trimmed, fields);
    if (match.kind !== 'none') {
      candidates.push({ ...hit, match });
    }
  };

  for (const m of state.masterAccounts) {
    pushIfHit(
      {
        uid: `master-${m.id}`,
        category: 'Master Pool',
        title: `${m.id} · ${m.name}`,
        subtitle: `${m.entity} · ${m.lp} · ${m.region}`,
        meta: `$${m.capitalNum.toFixed(1)}M · ${m.status}`,
        action: { type: 'master-workspace', masterId: m.id },
      },
      [
        { label: 'ID', text: m.id, weight: 1.25 },
        { label: 'Name', text: m.name, weight: 1.2 },
        { label: 'Entity', text: m.entity, weight: 1.1 },
        { label: 'LP', text: m.lp, weight: 1.0 },
        { label: 'Region', text: m.region, weight: 0.9 },
        { label: 'FIX', text: m.fixSession, weight: 0.95 },
        { label: 'Status', text: m.status, weight: 0.85 },
      ]
    );
  }

  for (const s of state.subAccounts) {
    pushIfHit(
      {
        uid: `sub-${s.id}`,
        category: 'Sub-Account',
        title: `${s.id} · ${s.client}`,
        subtitle: `Parent: ${s.masterId} · ${s.broker} · ${s.mode}`,
        meta: `$${(s.equity / 1e6).toFixed(2)}M · ${s.status}`,
        action: { type: 'inspect-sub', subId: s.id },
      },
      [
        { label: 'Sub ID', text: s.id, weight: 1.2 },
        { label: 'Client', text: s.client, weight: 1.15 },
        { label: 'Broker', text: s.broker, weight: 1.0 },
        { label: 'Master ID', text: s.masterId, weight: 0.9 },
        { label: 'Mode', text: s.mode, weight: 0.85 },
        { label: 'Status', text: s.status, weight: 0.8 },
      ]
    );
  }

  for (const p of MASTER_POSITIONS) {
    pushIfHit(
      {
        uid: `pos-${p.ticket}`,
        category: 'Position',
        title: `${p.ticket} · ${p.symbol} ${p.side}`,
        subtitle: `Master ${p.masterId} · ${p.volume.toFixed(1)} lots · ${p.copiedStatus}`,
        meta: `${p.floatingPnl >= 0 ? '+' : ''}$${p.floatingPnl.toLocaleString()}`,
        action: { type: 'master-position', masterId: p.masterId, ticket: p.ticket },
      },
      [
        { label: 'Ticket', text: p.ticket, weight: 1.2 },
        { label: 'Symbol', text: p.symbol, weight: 1.15 },
        { label: 'Master', text: p.masterId, weight: 0.9 },
        { label: 'Side', text: p.side, weight: 0.8 },
        { label: 'Status', text: p.copiedStatus, weight: 0.85 },
      ]
    );
  }

  for (const o of MASTER_ORDERS) {
    pushIfHit(
      {
        uid: `ord-${o.orderId}`,
        category: 'Order',
        title: `${o.orderId} · ${o.side} ${o.qty} ${o.desc ?? o.symbol}`,
        subtitle: `${o.masterId} · ${o.dest} · ${o.type} @ ${o.price}`,
        meta: o.status,
        action: { type: 'master-order', masterId: o.masterId, orderId: o.orderId },
      },
      [
        { label: 'Order ID', text: o.orderId, weight: 1.2 },
        { label: 'Symbol', text: o.desc ?? o.symbol, weight: 1.1 },
        { label: 'Base Symbol', text: o.symbol, weight: 1.05 },
        { label: 'Dest', text: o.dest, weight: 0.95 },
        { label: 'Status', text: o.status, weight: 0.95 },
        { label: 'Master', text: o.masterId, weight: 0.85 },
        { label: 'Reason', text: o.reason, weight: 0.8 },
      ]
    );
  }

  for (const f of state.fixSessions) {
    pushIfHit(
      {
        uid: `fix-${f.id}`,
        category: 'FIX Session',
        title: `${f.name} (${f.id})`,
        subtitle: `${f.senderCompId} → ${f.targetCompId} · ${f.host}`,
        meta: `${f.latencyMs}ms · ${f.status}`,
        action: { type: 'inspect-fix', fixId: f.id },
      },
      [
        { label: 'Session', text: f.name, weight: 1.15 },
        { label: 'ID', text: f.id, weight: 1.05 },
        { label: 'Target', text: f.targetCompId, weight: 1.0 },
        { label: 'Host', text: f.host, weight: 0.85 },
        { label: 'Status', text: f.status, weight: 0.8 },
      ]
    );
  }

  for (const m of state.symbolMappings) {
    pushIfHit(
      {
        uid: `sym-${m.id}`,
        category: 'Symbol',
        title: `${m.masterSymbol} → ${m.slaveSymbol}`,
        subtitle: `${m.slaveBroker} · Step ${m.lotStep} · Max ${m.maxSlippagePips}p`,
        meta: m.active ? 'Active' : 'Inactive',
        action: { type: 'inspect-symbol', symbolId: m.id },
      },
      [
        { label: 'Master Symbol', text: m.masterSymbol, weight: 1.15 },
        { label: 'Slave Symbol', text: m.slaveSymbol, weight: 1.1 },
        { label: 'Broker', text: m.slaveBroker, weight: 0.9 },
      ]
    );
  }

  for (const n of state.nodes) {
    pushIfHit(
      {
        uid: `node-${n.id}`,
        category: 'Node',
        title: `${n.id} (${n.region})`,
        subtitle: `${n.role} · CPU ${n.cpu}% · Weight ${n.weight}%`,
        meta: n.status,
        action: { type: 'inspect-node', nodeId: n.id },
      },
      [
        { label: 'Node ID', text: n.id, weight: 1.1 },
        { label: 'Region', text: n.region, weight: 0.95 },
        { label: 'Role', text: n.role, weight: 0.9 },
      ]
    );
  }

  for (const o of state.orphanTrades) {
    pushIfHit(
      {
        uid: `orc-${o.id}`,
        category: 'Reconciliation',
        title: `${o.id} · ${o.subAccount} (${o.symbol})`,
        subtitle: `${o.side} ${o.lots} lots · ${o.deltaReason}`,
        meta: o.status,
        action: { type: 'inspect-orphan', orphanId: o.id },
      },
      [
        { label: 'ID', text: o.id, weight: 1.1 },
        { label: 'Sub-Account', text: o.subAccount, weight: 1.0 },
        { label: 'Symbol', text: o.symbol, weight: 1.0 },
        { label: 'Reason', text: o.deltaReason, weight: 0.95 },
        { label: 'Status', text: o.status, weight: 0.9 },
      ]
    );
  }

  for (const f of state.signalFeeds) {
    pushIfHit(
      {
        uid: `feed-${f.id}`,
        category: 'Signal Feed',
        title: f.name,
        subtitle: `${f.protocol} · ${f.throughput}`,
        meta: f.active ? 'Enabled' : 'Disabled',
        action: { type: 'inspect-feed', feedId: f.id },
      },
      [
        { label: 'Name', text: f.name, weight: 1.0 },
        { label: 'Protocol', text: f.protocol, weight: 0.95 },
      ]
    );
  }

  for (const r of state.reports) {
    pushIfHit(
      {
        uid: `rpt-${r.id}`,
        category: 'Report',
        title: r.name,
        subtitle: `${r.type} · ${r.frequency} · Last run ${r.lastRun}`,
        meta: r.status,
        action: { type: 'inspect-report', reportId: r.id },
      },
      [
        { label: 'Title', text: r.name, weight: 1.0 },
        { label: 'Type', text: r.type, weight: 0.85 },
      ]
    );
  }

  for (const u of state.users) {
    pushIfHit(
      {
        uid: `usr-${u.id}`,
        category: 'Operator',
        title: u.name,
        subtitle: `${u.role} · ${u.email}`,
        meta: u.lastActive,
        action: { type: 'inspect-user', userId: u.id },
      },
      [
        { label: 'Name', text: u.name, weight: 1.05 },
        { label: 'Role', text: u.role, weight: 0.9 },
        { label: 'Email', text: u.email, weight: 0.85 },
      ]
    );
  }

  for (const t of ANALYTICS_TRADES) {
    pushIfHit(
      {
        uid: `trd-${t.id}`,
        category: 'Trade',
        title: `${t.id} · ${t.symbol} ${t.side}`,
        subtitle: `${t.setup} · ${t.openDate} ${t.openTime} · ${t.session}`,
        meta: `${t.pnl >= 0 ? '+' : ''}$${t.pnl.toFixed(2)}`,
        action: { type: 'inspect-trade', tradeId: t.id },
      },
      [
        { label: 'Trade ID', text: t.id, weight: 1.1 },
        { label: 'Symbol', text: t.symbol, weight: 1.0 },
        { label: 'Setup', text: t.setup, weight: 0.9 },
        { label: 'Master ID', text: t.masterId, weight: 0.85 },
      ]
    );
  }

  for (const sec of NAV_SECTIONS) {
    for (const item of sec.items) {
      pushIfHit(
        {
          uid: `mod-${sec.id}-${item.id}`,
          category: 'Module',
          title: item.label,
          subtitle: `Navigate to ${sec.label} → ${item.label}`,
          meta: 'Module',
          action: { type: 'navigate-module', section: sec.id, subView: item.id },
        },
        [
          { label: 'Module', text: item.label, weight: 0.95 },
          { label: 'Section', text: sec.label, weight: 0.8 },
        ]
      );
    }
  }

  candidates.sort((a, b) => b.match.score - a.match.score);
  return candidates.slice(0, limit);
}
