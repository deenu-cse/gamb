"use client";

import { Timer } from "lucide-react";
import type { Market, MatchLive } from "@/lib/api/types";
import { compactAmount, fancyRow, fancyTitle, rateOf, type FancyRow } from "@/lib/exchange";
import { SUSPEND_LABEL } from "@/lib/format";
import { useSlip } from "@/stores/slip";
import { PriceCell, SuspendedOverlay } from "./price-cell";

/**
 * Sessions in the Haar-Jeet format. No (pink) wins below the run, Yes (blue) at the run or above;
 * the rate is what 100 tokens win. Each row is one of our two-way line markets.
 */
export function FancyTable({ markets, match }: { markets: Market[]; match: Pick<MatchLive, "title" | "teams"> }) {
  const pick = useSlip((s) => s.pick);
  const open = useSlip((s) => s.open);
  const rows = markets.map(fancyRow).filter((r): r is FancyRow => r !== null);
  const short = (name: string) => match.teams.find((t) => t.name.toLowerCase() === name.toLowerCase())?.shortName ?? name;

  if (rows.length === 0) return <p className="rounded-xl bg-card px-3 py-6 text-center text-sm text-muted-foreground ring-1 ring-foreground/10">No sessions open right now.</p>;

  const choose = (r: FancyRow, yes: boolean) => {
    const s = yes ? r.yes : r.no;
    open({
      marketId: r.market.id, selectionId: s.id, matchId: r.market.matchId, matchTitle: match.title, marketLabel: fancyTitle(r.market, short),
      selectionName: `${yes ? "Yes" : "No"} ${r.run}`, side: "BACK", fancy: { run: r.run, yes }, odds: s.odds,
      minStake: r.market.minStake, maxStake: r.market.maxStake, marketStatus: r.market.status, suspendReason: r.market.suspendReason,
    });
  };

  return (
    <section aria-label="Sessions" className="overflow-hidden rounded-xl bg-card ring-1 ring-foreground/10">
      <header className="grid grid-cols-[minmax(0,1fr)_4.25rem_4.25rem] items-center gap-1 bg-secondary px-3 py-1.5 text-xs font-extrabold sm:grid-cols-[minmax(0,1fr)_4.25rem_4.25rem_6.5rem]">
        <span>Fancy</span>
        <span className="text-center">No</span>
        <span className="text-center">Yes</span>
        <span className="hidden sm:block" />
      </header>
      <ul className="divide-y">
        {rows.map((r) => {
          const live = r.market.status === "OPEN";
          const isPicked = (yes: boolean) => pick?.marketId === r.market.id && pick.fancy?.yes === yes;
          return (
            <li key={r.market.id} className="grid grid-cols-[minmax(0,1fr)_4.25rem_4.25rem] items-center gap-1 px-3 py-1.5 sm:grid-cols-[minmax(0,1fr)_4.25rem_4.25rem_6.5rem]">
              <div className="flex min-w-0 items-center gap-2">
                <p className="min-w-0 flex-1 truncate text-sm font-bold">{fancyTitle(r.market, short)}</p>
                {r.market.betDelayMs > 0 && (
                  <span className="flex shrink-0 items-center gap-0.5 text-[11px] font-semibold text-muted-foreground" title="Bet delay">
                    <Timer className="size-3" aria-hidden />
                    {Math.round(r.market.betDelayMs / 1000)}s
                  </span>
                )}
              </div>
              <div className="relative col-span-2 grid grid-cols-2 gap-1">
                <PriceCell tone="lay" main={String(r.run)} sub={String(rateOf(r.no.odds))} label={`No under ${r.run} at rate ${rateOf(r.no.odds)}`} disabled={!live} picked={isPicked(false)} onClick={() => choose(r, false)} />
                <PriceCell tone="back" main={String(r.run)} sub={String(rateOf(r.yes.odds))} label={`Yes ${r.run} or more at rate ${rateOf(r.yes.odds)}`} disabled={!live} picked={isPicked(true)} onClick={() => choose(r, true)} />
                {!live && <SuspendedOverlay text={(SUSPEND_LABEL[r.market.suspendReason ?? ""] ?? "Suspended").toUpperCase()} />}
              </div>
              <p className="tabular hidden text-right text-[10px] font-semibold leading-tight text-muted-foreground sm:block">
                Min: {compactAmount(r.market.minStake)}
                <br />
                Max: {compactAmount(r.market.maxStake)}
              </p>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
