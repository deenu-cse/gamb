import type { OddsFormat } from "./api/types";

export const UNITS_PER_TOKEN = 100;

/** Integer minor units → "1,234.50". Never parses through floats for arithmetic. */
export function formatTokens(units: number, opts: { sign?: boolean; compact?: boolean } = {}): string {
  const neg = units < 0;
  const abs = Math.abs(units);
  const whole = Math.floor(abs / UNITS_PER_TOKEN);
  const cents = abs % UNITS_PER_TOKEN;
  let body: string;
  if (opts.compact && whole >= 10_000) body = `${(whole / 1000).toFixed(whole >= 100_000 ? 0 : 1)}k`;
  else body = `${whole.toLocaleString("en-US")}${cents ? `.${String(cents).padStart(2, "0")}` : ""}`;
  const sign = neg ? "−" : opts.sign && units > 0 ? "+" : "";
  return `${sign}${body}`;
}

/** "12.5" or "12" (tokens, as typed by a user) → integer minor units. null if invalid. */
export function parseTokens(input: string): number | null {
  const t = input.trim().replace(/,/g, "");
  if (!/^\d{1,9}(\.\d{0,2})?$/.test(t)) return null;
  const [w = "0", f = ""] = t.split(".");
  return Number(w) * UNITS_PER_TOKEN + Number(f.padEnd(2, "0"));
}

function gcd(a: number, b: number): number {
  return b === 0 ? a : gcd(b, a % b);
}

/** Odds are decimal ×100 integers (185 = 1.85). Exact conversions, no float drift. */
export function formatOdds(odds: number, format: OddsFormat = "decimal"): string {
  if (format === "fractional") {
    const num = odds - 100;
    if (num <= 0) return "0/1";
    const g = gcd(num, 100);
    return `${num / g}/${100 / g}`;
  }
  if (format === "american") {
    if (odds >= 200) return `+${odds - 100}`;
    return `−${Math.round(10_000 / (odds - 100))}`;
  }
  return (odds / 100).toFixed(2);
}

/** floor(stake × odds / 100), the same integer maths as the backend. */
export function potentialReturn(stake: number, odds: number): number {
  return Math.floor((stake * odds) / 100);
}

/** Π odds rounded down, capped like the backend (1000.00). */
export function comboOdds(odds: number[]): number {
  if (odds.length === 0) return 0;
  let num = BigInt(1);
  for (const o of odds) num *= BigInt(o);
  const combined = num / BigInt(100) ** BigInt(odds.length - 1);
  return Number(combined > BigInt(100_000) ? BigInt(100_000) : combined);
}

export function rate100(value: number | null | undefined): string {
  return value === null || value === undefined ? "—" : (value / 100).toFixed(2);
}

export function ballsToOvers(balls: number): string {
  return `${Math.floor(balls / 6)}.${balls % 6}`;
}

export function strikeRate(runs: number, balls: number): string {
  return balls > 0 ? ((runs * 100) / balls).toFixed(1) : "0.0";
}

export function economy(runs: number, balls: number): string {
  return balls > 0 ? ((runs * 6) / balls).toFixed(2) : "0.00";
}

/** "1 run", "2 runs", "1 six", "2 sixes". */
export function count(n: number, one: string, many = `${one}s`): string {
  return `${n} ${n === 1 ? one : many}`;
}

export function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString(undefined, { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
}

export function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" });
}

export function relativeTime(iso: string, now = Date.now()): string {
  const s = Math.round((now - new Date(iso).getTime()) / 1000);
  if (s < 45) return "just now";
  if (s < 3600) return `${Math.round(s / 60)}m ago`;
  if (s < 86_400) return `${Math.round(s / 3600)}h ago`;
  return `${Math.round(s / 86_400)}d ago`;
}

/** "2d 4h", "3h 12m", "4m 05s". */
export function countdown(ms: number): string {
  if (ms <= 0) return "now";
  const s = Math.floor(ms / 1000);
  const d = Math.floor(s / 86_400);
  const h = Math.floor((s % 86_400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  if (d > 0) return `${d}d ${h}h`;
  if (h > 0) return `${h}h ${m}m`;
  return `${m}m ${String(sec).padStart(2, "0")}s`;
}

export const SUSPEND_LABEL: Record<string, string> = {
  BALL: "Ball coming",
  WICKET: "Wicket!",
  BOUNDARY: "Boundary!",
  REVIEW: "Umpire review",
  RAIN: "Rain break",
  STALE: "Score delayed",
  ONE_SIDED: "Paused",
  NO_PRICE: "Paused",
  BETTING_DISABLED: "Betting paused",
  ADMIN: "Paused",
};

export const LEDGER_LABEL: Record<string, string> = {
  WELCOME_BONUS: "Welcome bonus",
  DAILY_BONUS: "Daily bonus",
  ADMIN_CREDIT: "Added by Gamb team",
  ADMIN_DEBIT: "Removed by Gamb team",
  BET_STAKE: "Bet placed",
  BET_REFUND: "Bet tokens returned",
  BET_STAKE_CAPTURE: "Bet finished",
  BET_PAYOUT: "Winnings",
  CASHOUT: "Exited bet early",
  BET_RESETTLE_REVERSAL: "Result corrected",
  WITHDRAWAL_REQUEST: "Withdrawal requested",
  WITHDRAWAL_REFUND: "Withdrawal returned",
  WITHDRAWAL_PAID: "Withdrawal paid",
};
