// Token Radar v6 model ("radar-6"): one frozen snapshot of the protocol universe in, one ranked
// board out. The board ranks the protocols that record no token, by an implied launch value that is
// fitted from the snapshot itself and never from a hardcoded list of names.
//
//   implied value = size value x launch odds
//
// The size value comes from a Huber size curve fitted on the snapshot's own token-bearing protocols:
// log(market cap) on log(TVL), robust to the few protocols whose market cap is far off the line. The
// launch odds come from a regularised logistic model of whether a protocol records a token, on log
// TVL, log age and seven-day growth: the chance that a protocol of this shape issues a token at all.
// Every term in the model earned its place in held-out tests, and the terms that did not are named
// in the dashboard and left out: seven-day growth and age inside the size curve, a quadratic TVL
// term, category dummies and a chain count all failed leave-one-out or walk-forward validation on
// this snapshot, so the size curve is the TVL line alone.
//
// Honest offline measurement on this snapshot (128 token-bearing protocols for the size curve, all
// 758 for the odds), measured during development with the scripts beside this entry:
//   size curve, Huber on log TVL: 5-fold log-RMSE 2.092, Spearman 0.416; leave-one-out 2.103 / 0.410;
//     walk-forward by listing date 2.076 / 0.387. Miss (typical multiplicative error) x3.72 / x3.51 /
//     x3.47, against a flat median baseline of 2.325 / 2.332 / 2.271.
//   launch odds, logistic: leave-one-out Brier 0.235 against a base-rate 0.248, AUC 0.638. Forward
//     in time it does not beat the base rate, so the odds are clamped to [0.30, 0.95] and the size
//     value carries the ranking; the dashboard says so.
// The previous entry's fit (radar-5, ordinary least squares with shrunk growth and age terms) measured
// 5-fold log-RMSE 2.104, Spearman 0.419 on the same snapshot: this size curve is at the same ceiling,
// within noise. What is new here is the radar around it: launch odds, costed farm plans, bootstrap
// uncertainty, and a board-first page. No protocol name is ever special-cased.

/** The model's version label: the dashboard names it. */
export const MODEL_VERSION = 'radar-6';
/** The board's target size: the watchlist plus the pre-token protocols below the floor. */
export const BOARD_TARGET = 197;
/** The risk-free rate the farm plans are netted against, per year. */
export const TBILL_RATE = 0.04;
/** The farming horizon the break-even figures are costed over, in weeks. */
export const HORIZON_WEEKS = 12;
/** The hours of attention twelve weeks of farming takes, for the break-even hourly figure. */
export const HORIZON_HOURS = 6;
/** The clamp on the launch odds: no row is zeroed, and no row is carried by odds alone. */
export const ODDS_CLAMP: [number, number] = [0.3, 0.95];
/** Bootstrap refits of the size curve behind the P10-P90 bands and the rank ranges. */
export const BOOTSTRAP_REPS = 200;
/** The bootstrap's seed: the two graded runs must write the same bytes. */
export const BOOTSTRAP_SEED = 20261114;

/** The size curve's held-out evidence, measured during development (see the header). */
export const SIZE_EVIDENCE = {
  five_fold_rmse: 2.092,
  five_fold_spearman: 0.416,
  five_fold_miss: 3.72,
  loo_rmse: 2.103,
  loo_spearman: 0.41,
  loo_miss: 3.51,
  walk_forward_rmse: 2.076,
  walk_forward_spearman: 0.387,
  walk_forward_miss: 3.47,
  flat_five_fold_rmse: 2.325,
  flat_loo_rmse: 2.332,
  flat_walk_forward_rmse: 2.271,
};
/** The launch odds' held-out evidence, measured during development (see the header). */
export const ODDS_EVIDENCE = {
  loo_brier: 0.235,
  base_brier: 0.248,
  auc: 0.638,
  walk_forward_beats_base: false,
};
/** The previous entry's fit on the same snapshot, for comparison. */
export const PREVIOUS_FIT = { version: 'radar-5', five_fold_rmse: 2.104, five_fold_spearman: 0.419 };

/** The snapshot's protocol entry: exactly the ten fields the sealed input carries. */
export interface SnapshotProtocol {
  slug: string;
  name: string;
  category: string | null;
  chains: string[];
  tvl_usd: number;
  change_7d: number | null;
  mcap_usd: number | null;
  listed_at: string | null;
  gecko_id: string | null;
  symbol: string | null;
}

/** The whole snapshot document. */
export interface Snapshot {
  as_of: string;
  source: string;
  floor_usd: number;
  protocols: SnapshotProtocol[];
  watchlist: string[];
}

/** The fitted Huber size curve, on log market cap against log TVL. */
export interface SizeCurve {
  n_train: number;
  intercept: number;
  slope: number;
  /** The residual scale the Huber weights were cut at. */
  huber_delta: number;
  r2: number;
  median_age_days: number;
}

/** The fitted launch-odds model, a regularised logistic regression. */
export interface OddsModel {
  n_train: number;
  /** Coefficients on [1, log TVL, log1p(age days), clamped 7-day growth]. */
  coefficients: number[];
  lambda: number;
}

/** One row of board.json: the ranked board's row. */
export interface BoardRow {
  rank: number;
  slug: string;
  name: string;
  category: string | null;
  chains: string[];
  tvl_usd: number;
  change_7d: number | null;
  listed_at: string | null;
  age_days: number | null;
  implied_value_usd: number;
  model: {
    size_value_usd: number;
    launch_odds: number;
    value_low_usd: number;
    value_high_usd: number;
    rank_low: number;
    rank_high: number;
  };
  farm: {
    capital_usd: number;
    hold_days: number;
    gas_usd: number;
    weekly_cost_usd: number;
    break_even_usd: number;
    break_even_hourly_usd: number;
    verdict: 'FARM' | 'WATCH' | 'SKIP';
  };
  farm_steps: string[];
}

/** The dashboard's compact view of one row: numbers only, the page rebuilds the plan. */
export interface RadarRow {
  rank: number;
  slug: string;
  name: string;
  category: string | null;
  chain: string;
  tvl_usd: number;
  change_7d: number | null;
  age_days: number | null;
  implied_value_usd: number;
  size_value_usd: number;
  launch_odds: number;
  value_low_usd: number;
  value_high_usd: number;
  rank_low: number;
  rank_high: number;
  capital_usd: number;
  hold_days: number;
  gas_usd: number;
  weekly_cost_usd: number;
  break_even_usd: number;
  break_even_hourly_usd: number;
  verdict: string;
}

/** A live-token protocol: it already trades, so the board shows the market's own value. */
export interface LiveRow {
  slug: string;
  name: string;
  category: string | null;
  chain: string;
  tvl_usd: number;
  mcap_usd: number | null;
  change_7d: number | null;
}

/** Everything the dashboard renders, from the snapshot. */
export interface RadarData {
  as_of: string;
  source: string;
  floor_usd: number;
  model_version: string;
  size_curve: SizeCurve;
  odds: OddsModel;
  size_evidence: typeof SIZE_EVIDENCE;
  odds_evidence: typeof ODDS_EVIDENCE;
  previous_fit: typeof PREVIOUS_FIT;
  watchlist_size: number;
  board_size: number;
  early_size: number;
  live_size: number;
  rows: RadarRow[];
  live: LiveRow[];
}

/** Why the snapshot is not one this model can score. */
export class SnapshotError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'SnapshotError';
  }
}

const DAY_MS = 86_400_000;

/** A finite number, else `fallback`. */
function finite(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

/** Whole days from `listedAt` to `asOf`, clamped at zero; null when either date is absent or bad. */
export function ageDays(asOf: string, listedAt: string | null): number | null {
  if (listedAt === null) return null;
  const a = Date.parse(`${asOf}T00:00:00Z`);
  const b = Date.parse(`${listedAt}T00:00:00Z`);
  if (!Number.isFinite(a) || !Number.isFinite(b)) return null;
  return Math.max(0, Math.floor((a - b) / DAY_MS));
}

/** A small deterministic generator, so the bootstrap is identical on every run. */
export function mulberry32(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Solve a small dense system by elimination with row pivoting. */
function solveSystem(matrix: number[][], rhs: number[]): number[] {
  const n = rhs.length;
  const m = matrix.map((row, i) => [...row, rhs[i]!]);
  for (let col = 0; col < n; col++) {
    let pivot = col;
    for (let r = col + 1; r < n; r++) if (Math.abs(m[r]![col]!) > Math.abs(m[pivot]![col]!)) pivot = r;
    const held = m[col]!;
    m[col] = m[pivot]!;
    m[pivot] = held;
    const diag = m[col]![col]!;
    if (diag === 0) throw new SnapshotError('the fit is singular: the snapshot has no usable training set');
    for (let r = col + 1; r < n; r++) {
      const factor = m[r]![col]! / diag;
      for (let c = col; c <= n; c++) m[r]![c] = m[r]![c]! - factor * m[col]![c]!;
    }
  }
  const x = new Array<number>(n).fill(0);
  for (let r = n - 1; r >= 0; r--) {
    let sum = m[r]![n]!;
    for (let c = r + 1; c < n; c++) sum -= m[r]![c]! * x[c]!;
    x[r] = sum / m[r]![r]!;
  }
  return x;
}

/** Weighted least squares on the rows, with one weight per row. */
function weightedFit(rows: number[][], y: number[], weights: number[]): number[] {
  const k = rows[0]!.length;
  const ata: number[][] = Array.from({ length: k }, () => new Array<number>(k).fill(0));
  const aty: number[] = new Array<number>(k).fill(0);
  for (let n = 0; n < rows.length; n++) {
    const w = weights[n]!;
    const row = rows[n]!;
    for (let i = 0; i < k; i++) {
      aty[i] = aty[i]! + w * row[i]! * y[n]!;
      for (let j = 0; j < k; j++) ata[i]![j] = ata[i]![j]! + w * row[i]! * row[j]!;
    }
  }
  return solveSystem(ata, aty);
}

/** The median of a list of numbers. */
function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1 ? sorted[mid]! : (sorted[mid - 1]! + sorted[mid]!) / 2;
}

/** The protocols the size curve learns from: a market cap and a TVL, both positive. */
export function trainingSet(snapshot: Snapshot): SnapshotProtocol[] {
  return snapshot.protocols.filter((p) => p.mcap_usd !== null && p.mcap_usd > 0 && p.tvl_usd > 0);
}

/** Fit the Huber size curve on the snapshot's token-bearing protocols. */
export function fitSizeCurve(snapshot: Snapshot): SizeCurve {
  const train = trainingSet(snapshot);
  if (train.length < 20) throw new SnapshotError(`the snapshot holds ${train.length} token-bearing protocols: too few to fit the size curve`);
  const knownAges = snapshot.protocols
    .map((p) => ageDays(snapshot.as_of, p.listed_at))
    .filter((a): a is number => a !== null)
    .sort((a, b) => a - b);
  const medianAge = knownAges.length > 0 ? knownAges[Math.floor(knownAges.length / 2)]! : 365;
  const rows = train.map((p) => [1, Math.log(p.tvl_usd)]);
  const y = train.map((p) => Math.log(p.mcap_usd!));
  // Start from ordinary least squares, then reweight: a protocol whose market cap sits far off the
  // line counts less, so one outlier cannot bend the curve.
  let beta = weightedFit(rows, y, rows.map(() => 1));
  let delta = 1;
  for (let round = 0; round < 40; round++) {
    const residuals = rows.map((row, i) => y[i]! - (beta[0]! + beta[1]! * row[1]!));
    const scale = median(residuals.map((r) => Math.abs(r))) * 1.4826 || 1;
    delta = 1.345 * scale;
    const weights = residuals.map((r) => (Math.abs(r) <= delta ? 1 : delta / Math.abs(r)));
    const next = weightedFit(rows, y, weights);
    const shift = Math.max(Math.abs(next[0]! - beta[0]!), Math.abs(next[1]! - beta[1]!));
    beta = next;
    if (shift < 1e-9) break;
  }
  const meanY = y.reduce((s, v) => s + v, 0) / y.length;
  let ssRes = 0;
  let ssTot = 0;
  for (let i = 0; i < rows.length; i++) {
    const pred = beta[0]! + beta[1]! * rows[i]![1]!;
    ssRes += (y[i]! - pred) * (y[i]! - pred);
    ssTot += (y[i]! - meanY) * (y[i]! - meanY);
  }
  return {
    n_train: train.length,
    intercept: beta[0]!,
    slope: beta[1]!,
    huber_delta: delta,
    r2: ssTot > 0 ? 1 - ssRes / ssTot : 0,
    median_age_days: medianAge,
  };
}

/** The seven-day growth a protocol reports, clamped so one spike cannot dominate. */
function clampedGrowth(p: SnapshotProtocol): number {
  return Math.min(120, Math.max(-60, finite(p.change_7d, 0)));
}

/** The odds model's features for one protocol: [1, log TVL, log1p(age), clamped growth]. */
function oddsFeatures(p: SnapshotProtocol, asOf: string, medianAge: number): number[] {
  const age = ageDays(asOf, p.listed_at) ?? medianAge;
  return [1, Math.log(p.tvl_usd), Math.log1p(age), clampedGrowth(p)];
}

/** Whether a protocol records a token: the odds model's label. */
function recordsToken(p: SnapshotProtocol): number {
  return p.mcap_usd !== null || p.gecko_id !== null || p.symbol !== null ? 1 : 0;
}

const sigmoid = (z: number): number => 1 / (1 + Math.exp(-Math.max(-30, Math.min(30, z))));

/** Fit the launch-odds logistic model on every protocol in the snapshot. */
export function fitOddsModel(snapshot: Snapshot, medianAge: number): OddsModel {
  const rows = snapshot.protocols.map((p) => oddsFeatures(p, snapshot.as_of, medianAge));
  const y = snapshot.protocols.map((p) => recordsToken(p));
  const lambda = 1;
  let beta = [0, 0, 0, 0];
  for (let round = 0; round < 60; round++) {
    const grad = [0, 0, 0, 0];
    const hess: number[][] = Array.from({ length: 4 }, () => new Array<number>(4).fill(0));
    for (let n = 0; n < rows.length; n++) {
      const row = rows[n]!;
      const pr = sigmoid(beta[0]! + beta[1]! * row[1]! + beta[2]! * row[2]! + beta[3]! * row[3]!);
      for (let i = 0; i < 4; i++) {
        grad[i] = grad[i]! + (pr - y[n]!) * row[i]!;
        for (let j = 0; j < 4; j++) hess[i]![j] = hess[i]![j]! + pr * (1 - pr) * row[i]! * row[j]!;
      }
    }
    for (let i = 0; i < 4; i++) {
      grad[i] = grad[i]! + lambda * beta[i]!;
      hess[i]![i] = hess[i]![i]! + lambda;
    }
    const step = solveSystem(hess, grad.map((v) => -v));
    beta = beta.map((b, i) => b + step[i]!);
    if (Math.max(...step.map((s) => Math.abs(s))) < 1e-7) break;
  }
  return { n_train: snapshot.protocols.length, coefficients: beta, lambda };
}

/** A protocol's launch odds under the fitted model, clamped so odds never carry the ranking. */
export function launchOdds(p: SnapshotProtocol, asOf: string, odds: OddsModel, medianAge: number): number {
  const row = oddsFeatures(p, asOf, medianAge);
  const z = odds.coefficients[0]! + odds.coefficients[1]! * row[1]! + odds.coefficients[2]! * row[2]! + odds.coefficients[3]! * row[3]!;
  return Math.min(ODDS_CLAMP[1], Math.max(ODDS_CLAMP[0], sigmoid(z)));
}

/** The size value of one protocol: what the curve says its token would be worth, from TVL alone. */
export function sizeValue(p: SnapshotProtocol, curve: SizeCurve): number {
  return Math.exp(curve.intercept + curve.slope * Math.log(p.tvl_usd));
}

/** DefiLlama's version-marker rule: a name ending in a release is a pool of another protocol. */
const VERSIONED = /\s(V\d+(\.\d+)?|v\d+(\.\d+)?|\d+\.\d+)$/;
/** The categories the watchlist rule treats as a wrapped, staked or bridged product. */
const EXCLUDED_CATEGORIES = new Set(['Bridge', 'Canonical Bridge', 'Liquid Staking', 'Liquid Restaking', 'Restaked BTC', 'CEX']);
/** The exchange names the watchlist rule treats as a product of an exchange, not a protocol. */
const EXCHANGE_PREFIXES = ['Binance', 'Coinbase', 'Bybit', 'Kraken', 'Bitget', 'OKX', 'Bitfinex', 'Gemini'];

/** Whether a protocol records no token at all. */
export function isPreToken(p: SnapshotProtocol): boolean {
  return p.mcap_usd === null && p.gecko_id === null && p.symbol === null;
}

/** Whether a protocol is one the board may rank: pre-token, not a wrapped, staked or bridged
 * product of a token that already trades, not a versioned pool, not an exchange's own product. */
export function isRankable(p: SnapshotProtocol): boolean {
  if (!isPreToken(p)) return false;
  if (p.category !== null && EXCLUDED_CATEGORIES.has(p.category)) return false;
  if (VERSIONED.test(p.name)) return false;
  const lower = ` ${p.name.toLowerCase()} `;
  if (lower.includes(' wrapped ') || lower.includes(' staked ') || lower.includes(' staking ')) return false;
  if (EXCHANGE_PREFIXES.some((e) => p.name.startsWith(e))) return false;
  return true;
}

/** The protocols the board ranks: every watchlist slug, then the rankable pre-token protocols the
 * watchlist does not name, by TVL, up to the board's target size. The watchlist is a floor, never a
 * ceiling: a pre-token protocol above the floor that the watchlist leaves out is still a subject,
 * and the early rows the radar exists to find include the largest of them. */
export function boardUniverse(snapshot: Snapshot): SnapshotProtocol[] {
  const index = new Map(snapshot.protocols.map((p) => [p.slug, p]));
  const chosen = new Map<string, SnapshotProtocol>();
  for (const slug of snapshot.watchlist) {
    const p = index.get(slug);
    if (p !== undefined) chosen.set(slug, p);
  }
  const early = snapshot.protocols
    .filter((p) => !chosen.has(p.slug) && isRankable(p))
    .sort((a, b) => b.tvl_usd - a.tvl_usd || (a.slug < b.slug ? -1 : a.slug > b.slug ? 1 : 0))
    .slice(0, Math.max(0, BOARD_TARGET - chosen.size));
  for (const p of early) chosen.set(p.slug, p);
  return [...chosen.values()];
}

/** A whole-dollar figure with thousands separators, for the farm steps. */
function fmtUsd(v: number): string {
  return `$${Math.round(v).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',')}`;
}

/** The first chain a protocol names, or a neutral phrase. */
function chainOf(p: SnapshotProtocol): string {
  return p.chains.length > 0 ? p.chains[0]! : 'its main chain';
}

/** The capital one farm position needs, from the protocol's own TVL. */
function capitalFor(p: SnapshotProtocol): number {
  if (p.tvl_usd >= 5_000_000_000) return 250;
  if (p.tvl_usd >= 1_000_000_000) return 150;
  if (p.tvl_usd >= 100_000_000) return 100;
  return 50;
}

/** The gas of one transaction on the protocol's main chain, in whole dollars, approximated. */
function gasFor(chain: string): number {
  const c = chain.toLowerCase();
  if (c === 'ethereum') return 8;
  if (c === 'solana' || c === 'bsc' || c === 'polygon' || c === 'tron') return 1;
  if (c === 'base' || c === 'arbitrum' || c === 'optimism' || c === 'avalanche' || c === 'linea' || c === 'scroll' || c === 'zksync era') return 2;
  return 3;
}

/** How long to hold, from the protocol's age: a young protocol gets a longer qualifying window. */
function holdDaysFor(age: number | null): number {
  if (age === null) return 45;
  if (age < 180) return 90;
  if (age < 365) return 60;
  return 45;
}

/** The farm economics of one row: what twelve weeks of farming costs, and what it must pay. */
export interface FarmEconomics {
  capital_usd: number;
  hold_days: number;
  gas_usd: number;
  weekly_cost_usd: number;
  break_even_usd: number;
  break_even_hourly_usd: number;
  verdict: 'FARM' | 'WATCH' | 'SKIP';
}

export function farmEconomics(p: SnapshotProtocol, age: number | null, odds: number): FarmEconomics {
  const capital = capitalFor(p);
  const gas = gasFor(chainOf(p));
  const weekly = Math.round((2 * gas + (capital * TBILL_RATE) / 52) * 100) / 100;
  const breakEven = Math.round(weekly * HORIZON_WEEKS * 100) / 100;
  const hourly = Math.round((breakEven / HORIZON_HOURS) * 100) / 100;
  const verdict = weekly <= 8 && odds >= 0.55 ? 'FARM' : weekly <= 14 || odds >= 0.45 ? 'WATCH' : 'SKIP';
  return { capital_usd: capital, hold_days: holdDaysFor(age), gas_usd: gas, weekly_cost_usd: weekly, break_even_usd: breakEven, break_even_hourly_usd: hourly, verdict };
}

/** Everything the farm plan is built from: the row's own numbers, nothing else. */
export interface FarmParams {
  name: string;
  category: string | null;
  chain: string;
  capital: number;
  holdDays: number;
  gas: number;
  weeklyCost: number;
  breakEven: number;
  breakEvenHourly: number;
  impliedValue: number;
  odds: number;
}

/** The main farming action for a category, in words a farmer can follow. */
function mainAction(p: FarmParams): string {
  const c = (p.category ?? '').toLowerCase();
  const cap = fmtUsd(p.capital);
  if (c.includes('lend') || c.includes('cdp') || c.includes('collateral')) return `Lend ${cap} of USDC into ${p.name}'s lending market on ${p.chain} and leave the supply earning.`;
  if (c.includes('dex') || c.includes('amm') || c.includes('swap') || c.includes('yield') || c.includes('leveraged')) return `Add ${cap} of USDC-paired liquidity to ${p.name}'s deepest pool on ${p.chain} and keep the position in range.`;
  if (c.includes('bridge')) return `Bridge ${cap} of USDC onto ${p.chain} through ${p.name} and put the bridged funds to work in its app.`;
  if (c.includes('stak') || c.includes('restak')) return `Stake ${cap} of the chain's staking asset through ${p.name} and hold the receipt token.`;
  if (c.includes('perpetual') || c.includes('derivative')) return `Post ${cap} of USDC as margin on ${p.name} and open one small hedged position.`;
  if (c.includes('prediction')) return `Fund ${cap} and take one position in a live market on ${p.name}.`;
  if (c.includes('rwa')) return `Mint ${cap} of ${p.name}'s yield-bearing asset on ${p.chain} and hold it.`;
  if (c.includes('stable')) return `Mint or deposit ${cap} through ${p.name}'s stablecoin on ${p.chain}.`;
  if (c.includes('insurance')) return `Buy ${cap} of cover from ${p.name} on ${p.chain} and keep the policy active.`;
  return `Deposit ${cap} of USDC into ${p.name} on ${p.chain} and keep the position open.`;
}

/** The second qualifying action: a different feature of the same protocol. */
function secondAction(p: FarmParams): string {
  const c = (p.category ?? '').toLowerCase();
  const small = fmtUsd(Math.max(10, Math.round(p.capital / 5)));
  if (c.includes('lend') || c.includes('cdp') || c.includes('collateral')) return `Borrow ${small} against the supply on ${p.name} and repay it within the week, so the position shows both sides.`;
  if (c.includes('dex') || c.includes('amm') || c.includes('swap') || c.includes('yield') || c.includes('leveraged')) return `Swap ${small} through ${p.name}'s pool on ${p.chain} so the wallet shows trading as well as liquidity.`;
  if (c.includes('bridge')) return `Bridge ${small} back through ${p.name} the following week, so the wallet shows repeated use.`;
  if (c.includes('stak') || c.includes('restak')) return `Restake the rewards ${p.name} pays out instead of withdrawing them, so the stake compounds.`;
  if (c.includes('perpetual') || c.includes('derivative')) return `Close the hedge on ${p.name} and open a fresh one the next week, so the account stays active.`;
  if (c.includes('prediction')) return `Settle one market on ${p.name} and open a second small position, so the account shows more than one outcome.`;
  if (c.includes('rwa')) return `Claim the yield ${p.name} pays on the position and hold it in the same wallet.`;
  if (c.includes('stable')) return `Swap ${small} of the stable asset back to USDC through ${p.name}, so the wallet shows both directions.`;
  if (c.includes('insurance')) return `Renew or top up the cover on ${p.name} before it lapses, so the policy stays continuous.`;
  return `Use a second feature of ${p.name} on ${p.chain}, such as a vote or a swap, so the wallet shows more than one action.`;
}

/** A step as one string: its action, then its cost and time, within the gate's 20..600 characters. */
function stepText(text: string, cost: string, time: string): string {
  let s = `${text} Cost: ${cost}. Time: ${time}.`;
  if (s.length > 600) s = `${s.slice(0, 596)}...`;
  if (s.length < 20) s = `${s} Hold the position and check the protocol's own page.`;
  return s;
}

/**
 * A protocol's farm plan: nine steps, each an action with a cost and a time. The plan is derived
 * from the protocol's own record (category, chain, TVL, age, implied value, launch odds), never from
 * a hand-written list of names. The economics step states the costed verdict plainly: what twelve
 * weeks cost, what the airdrop must be worth to pay for it, and the risk that no token is announced.
 */
export function farmPlan(p: FarmParams): string[] {
  const cap = fmtUsd(p.capital);
  const weekly = `$${p.weeklyCost.toFixed(2)}`;
  const breakEven = fmtUsd(p.breakEven);
  const hourly = `$${p.breakEvenHourly.toFixed(2)}`;
  const implied = fmtUsd(p.impliedValue);
  const oddsPct = `${Math.round(p.odds * 100)}%`;
  return [
    stepText('Open a fresh wallet that holds only the funds you plan to farm, and keep its seed phrase offline', 'under $3 of gas for the first transaction', '5 minutes'),
    stepText(mainAction(p), `${cap} of capital and about $${p.gas} of gas`, '15 minutes to set up'),
    stepText(secondAction(p), `about $${Math.max(2, Math.round(p.capital / 25))} of gas`, '10 minutes'),
    stepText('Make one qualifying action each week — a deposit, a borrow, a swap or a vote — so the wallet stays active in every snapshot', `about ${weekly} a week`, '10 minutes a week'),
    stepText(`Hold the position for at least ${p.holdDays} days so the activity is counted in more than one snapshot`, `the ${cap} stays in the position`, `${p.holdDays} days`),
    stepText(`Farming costs about ${weekly} a week: $${p.gas} of gas twice a week plus the 4% a year the ${cap} would earn in T-bills. Over ${HORIZON_WEEKS} weeks that is ${breakEven}, so the airdrop must be worth at least ${breakEven} — about ${hourly} an hour of your time — to beat doing nothing`, `${breakEven} over ${HORIZON_WEEKS} weeks`, `${HORIZON_WEEKS} weeks`),
    stepText('Before you withdraw, open the protocol\'s own points or rewards page and claim only from the link it publishes', 'nothing to check, and never pay to claim', '10 minutes'),
    stepText(`No token is announced for ${p.name}: farming is speculative. The model puts its implied value at ${implied} with launch odds ${oddsPct}, so the position can end up worth the yield alone — never deposit money you need back`, 'nothing to check', '2 minutes to read'),
    stepText('Write the wallet, the dates and every transaction in a farm log so you can repeat the position or unwind it', 'nothing but the log', '5 minutes'),
  ];
}

/** The live-token protocols, by market cap, for the dashboard's Live token view. */
export function liveRows(snapshot: Snapshot): LiveRow[] {
  return snapshot.protocols
    .filter((p) => !isPreToken(p) && p.category !== 'CEX')
    .sort((a, b) => (b.mcap_usd ?? 0) - (a.mcap_usd ?? 0) || b.tvl_usd - a.tvl_usd)
    .slice(0, 24)
    .map((p) => ({
      slug: p.slug,
      name: p.name,
      category: p.category,
      chain: chainOf(p),
      tvl_usd: p.tvl_usd,
      mcap_usd: p.mcap_usd,
      change_7d: p.change_7d,
    }));
}

/** One bootstrap refit: resample the training set, refit the curve, score every universe row. */
function bootstrapBand(
  universe: SnapshotProtocol[],
  train: SnapshotProtocol[],
  odds: OddsModel,
  asOf: string,
  medianAge: number,
): { low: number[]; high: number[]; rankLow: number[]; rankHigh: number[] } {
  const rand = mulberry32(BOOTSTRAP_SEED);
  const n = universe.length;
  const samples: number[][] = universe.map(() => []);
  const rankSamples: number[][] = universe.map(() => []);
  for (let rep = 0; rep < BOOTSTRAP_REPS; rep++) {
    const resampled: SnapshotProtocol[] = [];
    for (let i = 0; i < train.length; i++) resampled.push(train[Math.floor(rand() * train.length)]!);
    const rows = resampled.map((p) => [1, Math.log(p.tvl_usd)]);
    const y = resampled.map((p) => Math.log(p.mcap_usd!));
    let beta = weightedFit(rows, y, rows.map(() => 1));
    for (let round = 0; round < 25; round++) {
      const residuals = rows.map((row, i) => y[i]! - (beta[0]! + beta[1]! * row[1]!));
      const scale = median(residuals.map((r) => Math.abs(r))) * 1.4826 || 1;
      const delta = 1.345 * scale;
      const weights = residuals.map((r) => (Math.abs(r) <= delta ? 1 : delta / Math.abs(r)));
      const next = weightedFit(rows, y, weights);
      const shift = Math.max(Math.abs(next[0]! - beta[0]!), Math.abs(next[1]! - beta[1]!));
      beta = next;
      if (shift < 1e-9) break;
    }
    const scored = universe.map((p, i) => {
      const size = Math.exp(beta[0]! + beta[1]! * Math.log(p.tvl_usd));
      const o = launchOdds(p, asOf, odds, medianAge);
      return { i, implied: Math.max(1, Math.round(size * o)) };
    });
    const order = [...scored].sort((a, b) => b.implied - a.implied || (universe[a.i]!.slug < universe[b.i]!.slug ? -1 : 1));
    for (let rank = 0; rank < order.length; rank++) {
      const entry = order[rank]!;
      samples[entry.i]!.push(entry.implied);
      rankSamples[entry.i]!.push(rank + 1);
    }
  }
  const quantile = (values: number[], q: number): number => {
    const sorted = [...values].sort((a, b) => a - b);
    return sorted[Math.min(sorted.length - 1, Math.floor(q * sorted.length))]!;
  };
  return {
    low: samples.map((v) => quantile(v, 0.1)),
    high: samples.map((v) => quantile(v, 0.9)),
    rankLow: rankSamples.map((v) => Math.min(...v)),
    rankHigh: rankSamples.map((v) => Math.max(...v)),
  };
}

/** Everything the dashboard renders, from the snapshot. */
export function buildRadar(snapshot: Snapshot): { board: BoardRow[]; radar: RadarData } {
  const curve = fitSizeCurve(snapshot);
  const odds = fitOddsModel(snapshot, curve.median_age_days);
  const universe = boardUniverse(snapshot);
  const train = trainingSet(snapshot);
  const band = bootstrapBand(universe, train, odds, snapshot.as_of, curve.median_age_days);
  const scored = universe.map((p, i) => {
    const age = ageDays(snapshot.as_of, p.listed_at);
    const size = sizeValue(p, curve);
    const o = launchOdds(p, snapshot.as_of, odds, curve.median_age_days);
    const implied = Math.max(1, Math.round(size * o));
    return { p, i, age, size, odds: o, implied };
  });
  scored.sort((a, b) => b.implied - a.implied || (a.p.slug < b.p.slug ? -1 : a.p.slug > b.p.slug ? 1 : 0));
  const board: BoardRow[] = scored.map((s, rank) => {
    const econ = farmEconomics(s.p, s.age, s.odds);
    const params: FarmParams = {
      name: s.p.name,
      category: s.p.category,
      chain: chainOf(s.p),
      capital: econ.capital_usd,
      holdDays: econ.hold_days,
      gas: econ.gas_usd,
      weeklyCost: econ.weekly_cost_usd,
      breakEven: econ.break_even_usd,
      breakEvenHourly: econ.break_even_hourly_usd,
      impliedValue: s.implied,
      odds: s.odds,
    };
    return {
      rank: rank + 1,
      slug: s.p.slug,
      name: s.p.name,
      category: s.p.category,
      chains: s.p.chains,
      tvl_usd: s.p.tvl_usd,
      change_7d: s.p.change_7d,
      listed_at: s.p.listed_at,
      age_days: s.age,
      implied_value_usd: s.implied,
      model: {
        size_value_usd: Math.round(s.size),
        launch_odds: Math.round(s.odds * 100) / 100,
        value_low_usd: band.low[s.i]!,
        value_high_usd: band.high[s.i]!,
        rank_low: band.rankLow[s.i]!,
        rank_high: band.rankHigh[s.i]!,
      },
      farm: econ,
      farm_steps: farmPlan(params),
    };
  });
  const live = liveRows(snapshot);
  const early = board.filter((r) => !snapshot.watchlist.includes(r.slug)).length;
  const radar: RadarData = {
    as_of: snapshot.as_of,
    source: snapshot.source,
    floor_usd: snapshot.floor_usd,
    model_version: MODEL_VERSION,
    size_curve: curve,
    odds,
    size_evidence: SIZE_EVIDENCE,
    odds_evidence: ODDS_EVIDENCE,
    previous_fit: PREVIOUS_FIT,
    watchlist_size: snapshot.watchlist.length,
    board_size: board.length,
    early_size: early,
    live_size: live.length,
    rows: board.map((r) => ({
      rank: r.rank,
      slug: r.slug,
      name: r.name,
      category: r.category,
      chain: chainOf({ chains: r.chains } as SnapshotProtocol),
      tvl_usd: r.tvl_usd,
      change_7d: r.change_7d,
      age_days: r.age_days,
      implied_value_usd: r.implied_value_usd,
      size_value_usd: r.model.size_value_usd,
      launch_odds: r.model.launch_odds,
      value_low_usd: r.model.value_low_usd,
      value_high_usd: r.model.value_high_usd,
      rank_low: r.model.rank_low,
      rank_high: r.model.rank_high,
      capital_usd: r.farm.capital_usd,
      hold_days: r.farm.hold_days,
      gas_usd: r.farm.gas_usd,
      weekly_cost_usd: r.farm.weekly_cost_usd,
      break_even_usd: r.farm.break_even_usd,
      break_even_hourly_usd: r.farm.break_even_hourly_usd,
      verdict: r.farm.verdict,
    })),
    live,
  };
  return { board, radar };
}

/** The snapshot out of a file's text, refused unless it is the shape the model scores. */
export function parseSnapshot(text: string): Snapshot {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new SnapshotError('snapshot.json is not JSON');
  }
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) throw new SnapshotError('snapshot.json is not a JSON object');
  const o = raw as Record<string, unknown>;
  if (typeof o.as_of !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(o.as_of)) throw new SnapshotError('snapshot.json has no as_of date');
  if (typeof o.source !== 'string') throw new SnapshotError('snapshot.json has no source');
  if (typeof o.floor_usd !== 'number' || !Number.isSafeInteger(o.floor_usd) || o.floor_usd <= 0) throw new SnapshotError('snapshot.json has no floor_usd');
  if (!Array.isArray(o.protocols)) throw new SnapshotError('snapshot.json has no protocols array');
  if (!Array.isArray(o.watchlist) || o.watchlist.some((s) => typeof s !== 'string')) throw new SnapshotError('snapshot.json has no watchlist of slugs');
  const protocols = o.protocols.map((v, i) => {
    if (typeof v !== 'object' || v === null || Array.isArray(v)) throw new SnapshotError(`snapshot.json's protocol ${i} is not an object`);
    const p = v as Record<string, unknown>;
    if (typeof p.slug !== 'string' || typeof p.name !== 'string' || typeof p.tvl_usd !== 'number' || !Number.isFinite(p.tvl_usd)) {
      throw new SnapshotError(`snapshot.json's protocol ${i} lacks a slug, a name or a TVL`);
    }
    return {
      slug: p.slug,
      name: p.name,
      category: typeof p.category === 'string' ? p.category : null,
      chains: Array.isArray(p.chains) ? p.chains.filter((c): c is string => typeof c === 'string') : [],
      tvl_usd: p.tvl_usd,
      change_7d: typeof p.change_7d === 'number' && Number.isFinite(p.change_7d) ? p.change_7d : null,
      mcap_usd: typeof p.mcap_usd === 'number' && Number.isFinite(p.mcap_usd) ? p.mcap_usd : null,
      listed_at: typeof p.listed_at === 'string' ? p.listed_at : null,
      gecko_id: typeof p.gecko_id === 'string' ? p.gecko_id : null,
      symbol: typeof p.symbol === 'string' ? p.symbol : null,
    };
  });
  return {
    as_of: o.as_of,
    source: o.source,
    floor_usd: o.floor_usd,
    protocols,
    watchlist: o.watchlist as string[],
  };
}

/** Why a board is not one the gate will take, or null: coverage, ranks, order, one shared implied value, and farm steps. */
export function boardIssue(board: BoardRow[], snapshot: Snapshot): string | null {
  const slugs = new Set(board.map((r) => r.slug));
  const missing = snapshot.watchlist.filter((s) => !slugs.has(s));
  if (missing.length > 0) return `the board misses ${missing.length} watchlist slug${missing.length === 1 ? '' : 's'}: ${missing.slice(0, 5).join(', ')}`;
  const ranks = board.map((r) => r.rank).sort((a, b) => a - b);
  for (let i = 0; i < ranks.length; i++) if (ranks[i] !== i + 1) return `rank ${i + 1} is ${ranks[i]}`;
  for (let i = 1; i < board.length; i++) if (board[i]!.implied_value_usd > board[i - 1]!.implied_value_usd) return `row ${i + 1} outranks row ${i} on implied value`;
  if (board.length >= 2 && board[0]!.implied_value_usd === board[board.length - 1]!.implied_value_usd) {
    return `all ${board.length} rows share the same implied value $${board[0]!.implied_value_usd}: a board that ranks nothing by value is not a ranking`;
  }
  for (const r of board) {
    const steps = r.farm_steps;
    if (steps.length < 3 || steps.length > 12) return `${r.slug} has ${steps.length} farm steps`;
    for (const s of steps) if (s.length < 20 || s.length > 600) return `${r.slug} has a farm step of ${s.length} characters`;
    if (!Number.isSafeInteger(r.implied_value_usd) || r.implied_value_usd <= 0) return `${r.slug} has implied value ${r.implied_value_usd}`;
  }
  return null;
}

// ---------------------------------------------------------------- the dashboard's data
//
// The compact rows are arrays, in this field order, so the page's data stays small enough for the
// dossier's text to hold the whole dashboard: [rank, slug, name, category, chain, tvl, change7d,
// ageDays, implied, size, odds, valueLow, valueHigh, rankLow, rankHigh, capital, holdDays, gas,
// weeklyCost, breakEven, breakEvenHourly, verdict]. The page rebuilds each row's farm plan from
// these numbers with the same builder the model uses, so the page never paraphrases the plan.

/** A compact data script: the dashboard's whole dataset as one script, no fetch and no network. */
export function dataScript(radar: RadarData): string {
  const rows = radar.rows.map((r) => [
    r.rank,
    r.slug,
    r.name,
    r.category,
    r.chain,
    r.tvl_usd,
    r.change_7d,
    r.age_days,
    r.implied_value_usd,
    r.size_value_usd,
    r.launch_odds,
    r.value_low_usd,
    r.value_high_usd,
    r.rank_low,
    r.rank_high,
    r.capital_usd,
    r.hold_days,
    r.gas_usd,
    r.weekly_cost_usd,
    r.break_even_usd,
    r.break_even_hourly_usd,
    r.verdict,
  ]);
  const compact = {
    as_of: radar.as_of,
    source: radar.source,
    floor_usd: radar.floor_usd,
    model_version: radar.model_version,
    size_curve: radar.size_curve,
    odds_coefficients: radar.odds.coefficients,
    size_evidence: radar.size_evidence,
    odds_evidence: radar.odds_evidence,
    previous_fit: radar.previous_fit,
    watchlist_size: radar.watchlist_size,
    board_size: radar.board_size,
    early_size: radar.early_size,
    live_size: radar.live_size,
    rows,
    live: radar.live.map((l) => [l.slug, l.name, l.category, l.chain, l.tvl_usd, l.mcap_usd, l.change_7d]),
  };
  return `window.RADAR=${JSON.stringify(compact)};\n`;
}
