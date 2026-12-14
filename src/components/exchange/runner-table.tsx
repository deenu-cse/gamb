"use client";

import type { Market, MatchLive, Selection } from "@/lib/api/types";
import { compactAmount, liabilityFor, priceText, profitFor, type BetSide } from "@/lib/exchange";
import { formatTokens, SUSPEND_LABEL } from "@/lib/format";
import { useSlip } from "@/stores/slip";
import { MarketCashout } from "./market-cashout";
import { EmptyCell, PriceCell, SuspendedOverlay } from "./price-cell";

type Variant = "bookmaker" | "odds";

const TITLE: Record<Variant, string> = { bookmaker: "Bookmaker", odds: "Match Odds" };

/** What the open slip would change on each runner, before it is placed. */
function projected(market: Market, selectionId: string): number | null {
  const { pick, stake } = useSlip.getState();
  const units = Math.round(Number(stake) * 100);
  if (!pick || pick.marketId !== market.id || !Number.isFinite(units) || units <= 0) return null;
  const win = selectionId === pick.selectionId;
  const profit = profitFor(pick.side, units, pick.odds);
  const loss = liabilityFor(pick.side, units, pick.odds);
  if (pick.side === "BACK") return win ? profit : -loss;
  return win ? -loss : profit;
}

function BookValue({ value, preview }: { value: number | undefined; preview: number | null }) {
  if (value === undefined && preview === null) return null;
  const now = value ?? 0;
  const tone = (n: number) => (n > 0 ? "text-up" : n < 0 ? "text-down" : "text-muted-foreground");
  return (
    <span className="tabular flex items-center gap-1 text-[11px] font-bold">
      <span className={tone(now)}>{formatTokens(now, { sign: true })}</span>
      {preview !== null && (
        <>
          <span aria-hidden className="text-muted-foreground">→</span>
          <span className={tone(now + preview)}>{formatTokens(now + preview, { sign: true })}</span>
        </>
      )}
    </span>
  );
}

/**
 * Bookmaker (one back and one lay rate per runner) or Match Odds (three back and three lay cells,
 * best prices in the middle). We quote one price each way, so the outer depth cells stay empty.
 * Under each runner: the user's book on it, and what the open slip would make it.
 */
export function RunnerTable({ variant, market, match, positions }: { variant: Variant; market: Market; match: Pick<MatchLive, "title">; positions: Record<string, number> | undefined }) {
  const pick = useSlip((s) => s.pick);
  useSlip((s) => s.stake); // re-render the preview as the stake is typed
  const open = useSlip((s) => s.open);
  const suspended = market.status !== "OPEN";
  const show = (odds: number) => (variant === "bookmaker" ? String(odds - 100) : priceText(odds));

  const choose = (s: Selection, side: BetSide, odds: number) =>
    open({
      marketId: market.id, selectionId: s.id, matchId: market.matchId, matchTitle: match.title, marketLabel: TITLE[variant], selectionName: s.name,
      side, fancy: null, asRate: variant === "bookmaker", odds, minStake: market.minStake, maxStake: market.maxStake, marketStatus: market.status, suspendReason: market.suspendReason,
    });

  return (
    <section aria-label={TITLE[variant]} className="overflow-hidden rounded-xl bg-card ring-1 ring-foreground/10">
      <header className="grid grid-cols-[minmax(0,1fr)_repeat(2,4.25rem)] items-center gap-1 bg-secondary px-3 py-1.5 text-xs font-extrabold sm:grid-cols-[minmax(0,1fr)_repeat(6,4.25rem)]">
        <span className="flex min-w-0 items-center gap-1.5 uppercase tracking-wide">
          {TITLE[variant]}
          {/* Cash out works on Match Odds back bets (the server's rule). */}
          {variant === "odds" && <MarketCashout marketId={market.id} />}
          <span className="font-semibold normal-case text-muted-foreground">Max: {compactAmount(market.maxStake)}</span>
        </span>
        <span className="hidden sm:block sm:col-span-2" />
        <span className="text-center">BACK</span>
        <span className="text-center">LAY</span>
        <span className="hidden sm:block sm:col-span-2" />
      </header>
      <ul className="divide-y">
        {market.selections.map((s) => {
          const live = s.status === "ACTIVE" && !suspended;
          const isPicked = (side: BetSide) => pick?.marketId === market.id && pick.selectionId === s.id && pick.side === side;
          return (
            <li key={s.id} className="grid grid-cols-[minmax(0,1fr)_repeat(2,4.25rem)] items-center gap-1 px-3 py-1.5 sm:grid-cols-[minmax(0,1fr)_repeat(6,4.25rem)]">
              <div className="min-w-0">
                <p className="truncate text-sm font-bold">{s.name}</p>
                <BookValue value={positions?.[s.id]} preview={projected(market, s.id)} />
              </div>
              <div className="relative col-span-2 grid grid-cols-2 gap-1 sm:col-span-6 sm:grid-cols-6">
                <EmptyCell tone="back" className="hidden sm:block" />
                <EmptyCell tone="back" className="hidden sm:block" />
                <PriceCell tone="back" main={show(s.odds)} label={`Back ${s.name} at ${priceText(s.odds)}`} disabled={!live} picked={isPicked("BACK")} onClick={() => choose(s, "BACK", s.odds)} />
                {s.layOdds === null ? (
                  <EmptyCell tone="lay" />
                ) : (
                  <PriceCell tone="lay" main={show(s.layOdds)} label={`Lay ${s.name} at ${priceText(s.layOdds)}`} disabled={!live} picked={isPicked("LAY")} onClick={() => choose(s, "LAY", s.layOdds as number)} />
                )}
                <EmptyCell tone="lay" className="hidden sm:block" />
                <EmptyCell tone="lay" className="hidden sm:block" />
                {suspended && <SuspendedOverlay text={market.status === "SUSPENDED" ? (SUSPEND_LABEL[market.suspendReason ?? ""] ?? "SUSPENDED").toUpperCase() : "CLOSED"} />}
                {!suspended && s.status !== "ACTIVE" && <SuspendedOverlay text={s.status === "REMOVED" ? "REMOVED" : "SUSPENDED"} />}
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
