import type { Market, Selection } from "./api/types";

/**
 * The backend's odds ladder (gambknd markets/odds/ladder.ts), so the slip's −/+ buttons step
 * between prices the server accepts. Decimal odds ×100.
 */
const BANDS: ReadonlyArray<readonly [from: number, to: number, step: number]> = [
  [101, 200, 1],
  [202, 300, 2],
  [305, 400, 5],
  [410, 600, 10],
  [620, 1000, 20],
  [1050, 2000, 50],
  [2100, 3000, 100],
  [3200, 5000, 200],
  [5500, 10_000, 500],
];

export const LADDER: readonly number[] = BANDS.flatMap(([from, to, step]) => {
  const out: number[] = [];
  for (let v = from; v <= to; v += step) out.push(v);
  return out;
});

/** One tick up or down the ladder from a price, staying inside 1.01–100. */
export function stepOdds(odds: number, direction: 1 | -1): number {
  const i = LADDER.findIndex((v) => v >= odds);
  const at = i === -1 ? LADDER.length - 1 : LADDER[i] === odds ? i : direction === 1 ? i : i - 1;
  const next = Math.min(LADDER.length - 1, Math.max(0, at + (LADDER[at] === odds ? direction : 0)));
  return LADDER[next] ?? odds;
}

export type BetSide = "BACK" | "LAY";

/** Exchange price text: 1.16, 8.2, 36. */
export function priceText(odds: number): string {
  return (odds / 100).toFixed(2).replace(/\.?0+$/, "");
}

/** Short amount for limits: 950, 25k, 2.5k. Minor units in, whole tokens out. */
export function compactAmount(units: number): string {
  const tokens = Math.floor(units / 100);
  if (tokens >= 1000) return `${Number((tokens / 1000).toFixed(tokens % 1000 === 0 ? 0 : 1))}k`;
  return String(tokens);
}

/** "Today 16:30", "Tomorrow 20:00", or "02/12/2026 13:45" in the viewer's time zone. */
export function startLabel(iso: string, now = new Date()): string {
  const d = new Date(iso);
  const time = d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
  const day = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const diff = Math.round((day(d) - day(now)) / 86_400_000);
  if (diff === 0) return `Today ${time}`;
  if (diff === 1) return `Tomorrow ${time}`;
  return `${d.toLocaleDateString("en-GB")} ${time}`;
}

/** What a winning bet adds to the balance, in minor units. A lay wins the backer's stake. */
export function profitFor(side: BetSide, stake: number, odds: number): number {
  return side === "LAY" ? stake : Math.floor((stake * (odds - 100)) / 100);
}

/** What a losing bet takes from the balance. A lay pays the backer's winnings. */
export function liabilityFor(side: BetSide, stake: number, odds: number): number {
  return side === "LAY" ? Math.max(1, Math.floor((stake * (odds - 100)) / 100)) : stake;
}

/** Session markets: the engine's two-way line markets, shown the exchange way as No / Yes with a run and a rate. */
export const FANCY_TYPES: ReadonlySet<string> = new Set(["SESSION_RUNS", "INNINGS_TOTAL", "NEXT_OVER_RUNS", "PLAYER_RUNS", "FALL_OF_NEXT_WICKET"]);

const YES = new Set(["Over", "Yes"]);
const NO = new Set(["Under", "No"]);

export interface FancyRow {
  market: Market;
  /** No wins when the final number is below this run. */
  noRun: number;
  /** Yes wins at this run or more. Usually one above the No run: landing exactly between loses both. */
  yesRun: number;
  /** The x.5 lines behind the two runs, sent with a bet so it is struck at the run on screen. */
  noLine: number;
  yesLine: number;
  no: Selection;
  yes: Selection;
}

/** A run from an x.5 line: 164.5 → 165 (Yes at 165 wins above 164.5; No at 165 wins below it). */
export const runOf = (lineX10: number): number => Math.ceil(lineX10 / 10);

export function fancyRow(market: Market): FancyRow | null {
  if (!FANCY_TYPES.has(market.type) || market.lineX10 === null) return null;
  const yes = market.selections.find((s) => YES.has(s.name));
  const no = market.selections.find((s) => NO.has(s.name));
  if (!yes || !no) return null;
  // Each side carries its own line; an older server only had the market's single line.
  const yesLine = yes.lineX10 ?? market.lineX10;
  const noLine = no.lineX10 ?? market.lineX10;
  return { market, noRun: runOf(noLine), yesRun: runOf(yesLine), noLine, yesLine, no, yes };
}

/** A Yes (back) price as a session rate: 1.90 → 90, so a 100 stake wins 90. */
export function rateOf(odds: number): number {
  return odds - 100;
}

/**
 * A No price as exchanges write it: what you risk to win 100. Even money is 100 both ways;
 * 1.909 → 110 ("No @110": risk 110 to win 100).
 */
export function noRateOf(odds: number): number {
  return Math.round(10_000 / Math.max(1, odds - 100));
}

/** "0–163", "164", "165+" for one row of a run position. */
export function runRange(from: number, to: number | null): string {
  if (to === null) return `${from}+`;
  if (from === 0) return `Up to ${to}`;
  return from === to ? String(from) : `${from}–${to}`;
}

/** Short exchange-style titles: "6 Over Runs QAT", "Only 3 Over Runs QAT", "Fall of 2nd Wkt Runs QAT". */
export function fancyTitle(market: Pick<Market, "type" | "name">, teamShort: (name: string) => string): string {
  const { type, name } = market;
  if (type === "SESSION_RUNS") {
    const m = /^(.+) Overs 1.(\d+) Runs$/.exec(name);
    if (m?.[1] && m[2]) return `${m[2]} Over Runs ${/innings/i.test(m[1]) ? m[1] : teamShort(m[1])}`;
  }
  if (type === "NEXT_OVER_RUNS") {
    const m = /^(.+) Over (\d+) Runs$/.exec(name);
    if (m?.[1] && m[2]) return `Only ${m[2]} Over Runs ${teamShort(m[1])}`;
  }
  if (type === "INNINGS_TOTAL") {
    const m = /^(.+) Total Runs$/.exec(name);
    if (m?.[1]) return `${/innings/i.test(m[1]) ? m[1] : teamShort(m[1])} Total Runs`;
  }
  if (type === "FALL_OF_NEXT_WICKET") {
    const m = /^(.+) Fall of (\S+) Wicket/.exec(name);
    if (m?.[1] && m[2]) return `Fall of ${m[2]} Wkt Runs ${teamShort(m[1])}`;
  }
  if (type === "PLAYER_RUNS") {
    const m = /^(.+) Runs \(/.exec(name);
    if (m?.[1]) return `${m[1]} Runs`;
  }
  return name;
}
