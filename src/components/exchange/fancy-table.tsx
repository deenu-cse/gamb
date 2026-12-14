"use client";

import { useQuery } from "@tanstack/react-query";
import { ListOrdered, Loader2, Timer } from "lucide-react";
import { useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useMe } from "@/hooks/use-auth";
import { errorMessage } from "@/lib/api/client";
import { betsApi } from "@/lib/api/endpoints";
import type { Market, MatchLive } from "@/lib/api/types";
import { compactAmount, fancyRow, fancyTitle, noRateOf, rateOf, runRange, type FancyRow } from "@/lib/exchange";
import { formatTokens, SUSPEND_LABEL } from "@/lib/format";
import { qk } from "@/lib/query-keys";
import { cn } from "@/lib/utils";
import { useSlip } from "@/stores/slip";
import { PriceCell, SuspendedOverlay } from "./price-cell";

/** What the user's bets on one session make or lose for each range of final numbers. */
function RunPositionTable({ marketId }: { marketId: string }) {
  const q = useQuery({ queryKey: qk.runPosition(marketId), queryFn: () => betsApi.runPosition(marketId), staleTime: 5_000 });
  if (q.isPending) return <Loader2 className="mx-auto my-6 size-6 animate-spin text-primary" aria-label="Loading your position" />;
  if (q.error) return <p className="py-4 text-sm text-muted-foreground">{errorMessage(q.error)}</p>;
  if (q.data.rows.length === 0) return <p className="py-6 text-center text-sm text-muted-foreground">You have no bets on this session yet.</p>;
  return (
    <table className="w-full text-sm">
      <thead className="text-xs uppercase text-muted-foreground">
        <tr>
          <th scope="col" className="py-1.5 text-left font-bold">Final runs</th>
          <th scope="col" className="py-1.5 text-right font-bold">You make</th>
        </tr>
      </thead>
      <tbody className="tabular divide-y">
        {q.data.rows.map((r) => (
          <tr key={r.from} className={r.pnl < 0 ? "bg-lay-soft/60 dark:bg-lay/15" : r.pnl > 0 ? "bg-back-soft/60 dark:bg-back/15" : undefined}>
            <th scope="row" className="px-2 py-1.5 text-left font-bold">{runRange(r.from, r.to)}</th>
            <td className={cn("px-2 py-1.5 text-right font-extrabold", r.pnl > 0 ? "text-up" : r.pnl < 0 ? "text-down" : "text-muted-foreground")}>{formatTokens(r.pnl, { sign: true })}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** The book icon beside a session: opens the run position, like an exchange ladder. */
function RunPositionButton({ market, title }: { market: Market; title: string }) {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <button type="button" aria-label={`Run position: ${title}`} title="Run position" className="grid size-6 shrink-0 place-items-center rounded text-muted-foreground hover:bg-muted hover:text-foreground">
          <ListOrdered className="size-3.5" aria-hidden />
        </button>
      </DialogTrigger>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>Run position</DialogTitle>
          <DialogDescription>{title}: what your open bets make or lose for each final number.</DialogDescription>
        </DialogHeader>
        {open && <RunPositionTable marketId={market.id} />}
      </DialogContent>
    </Dialog>
  );
}

/**
 * Sessions in the Haar-Jeet format. No (pink) wins below its run, Yes (blue) at its run or more;
 * the runs move with every ball and usually sit one apart, both at rate 100. A Yes rate is what
 * 100 wins; a No rate is what you risk to win 100. Each row is one of our session markets.
 */
export function FancyTable({ markets, match }: { markets: Market[]; match: Pick<MatchLive, "title" | "teams"> }) {
  const pick = useSlip((s) => s.pick);
  const open = useSlip((s) => s.open);
  const { data: me } = useMe();
  const rows = markets.map(fancyRow).filter((r): r is FancyRow => r !== null);
  const short = (name: string) => match.teams.find((t) => t.name.toLowerCase() === name.toLowerCase())?.shortName ?? name;

  if (rows.length === 0) return <p className="rounded-xl bg-card px-3 py-6 text-center text-sm text-muted-foreground ring-1 ring-foreground/10">No sessions open right now.</p>;

  const choose = (r: FancyRow, yes: boolean) => {
    const s = yes ? r.yes : r.no;
    const run = yes ? r.yesRun : r.noRun;
    open({
      marketId: r.market.id, selectionId: s.id, matchId: r.market.matchId, matchTitle: match.title, marketLabel: fancyTitle(r.market, short),
      selectionName: `${yes ? "Yes" : "No"} ${run}`, side: "BACK", fancy: { run, yes, lineX10: yes ? r.yesLine : r.noLine }, odds: s.odds,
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
          const title = fancyTitle(r.market, short);
          const isPicked = (yes: boolean) => pick?.marketId === r.market.id && pick.fancy?.yes === yes;
          return (
            <li key={r.market.id} className="grid grid-cols-[minmax(0,1fr)_4.25rem_4.25rem] items-center gap-1 px-3 py-1.5 sm:grid-cols-[minmax(0,1fr)_4.25rem_4.25rem_6.5rem]">
              <div className="flex min-w-0 items-center gap-1.5">
                <p className="min-w-0 flex-1 truncate text-sm font-bold">{title}</p>
                {r.market.betDelayMs > 0 && (
                  <span className="flex shrink-0 items-center gap-0.5 text-[11px] font-semibold text-muted-foreground" title="Bet delay">
                    <Timer className="size-3" aria-hidden />
                    {Math.round(r.market.betDelayMs / 1000)}s
                  </span>
                )}
                {me && <RunPositionButton market={r.market} title={title} />}
              </div>
              <div className="relative col-span-2 grid grid-cols-2 gap-1">
                <PriceCell
                  tone="lay"
                  main={String(r.noRun)}
                  sub={String(noRateOf(r.no.odds))}
                  label={`No: under ${r.noRun}, rate ${noRateOf(r.no.odds)}`}
                  disabled={!live}
                  picked={isPicked(false)}
                  onClick={() => choose(r, false)}
                />
                <PriceCell
                  tone="back"
                  main={String(r.yesRun)}
                  sub={String(rateOf(r.yes.odds))}
                  label={`Yes: ${r.yesRun} or more, rate ${rateOf(r.yes.odds)}`}
                  disabled={!live}
                  picked={isPicked(true)}
                  onClick={() => choose(r, true)}
                />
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
