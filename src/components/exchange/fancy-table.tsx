"use client";

import { useQuery } from "@tanstack/react-query";
import { ChevronDown, ChevronUp, Loader2, Timer } from "lucide-react";
import { useState } from "react";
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
          <tr key={r.from} className={r.pnl < 0 ? "bg-red-500/10" : r.pnl > 0 ? "bg-blue-500/10" : undefined}>
            <th scope="row" className="px-2 py-1.5 text-left font-bold">{runRange(r.from, r.to)}</th>
            <td className={cn("px-2 py-1.5 text-right font-extrabold", r.pnl > 0 ? "text-blue-400" : r.pnl < 0 ? "text-red-400" : "text-muted-foreground")}>{formatTokens(r.pnl, { sign: true })}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** Expands a session's current profit and loss under the market row. */
function RunPositionButton({ market, title, open, onToggle }: { market: Market; title: string; open: boolean; onToggle: () => void }) {
  return (
    <button type="button" aria-expanded={open} aria-label={`${open ? "Hide" : "Show"} session profit and loss: ${title}`} title="Session profit and loss" onClick={onToggle} className="inline-flex shrink-0 items-center gap-0.5 rounded px-1.5 py-1 text-[10px] font-bold text-muted-foreground hover:bg-muted hover:text-foreground">
      {open ? <ChevronUp className="size-3" aria-hidden /> : <ChevronDown className="size-3" aria-hidden />}
      My P/L
    </button>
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
  const [category, setCategory] = useState("all");
  const [expandedMarket, setExpandedMarket] = useState<string | null>(null);
  const rows = markets.map(fancyRow).filter((r): r is FancyRow => r !== null);
  const categories: Array<{ id: string; label: string; types: string[] | null }> = [
    { id: "all", label: "All", types: null },
    { id: "session", label: "Session", types: ["SESSION_RUNS"] },
    { id: "innings", label: "Innings total", types: ["INNINGS_TOTAL"] },
    { id: "over", label: "Next over", types: ["NEXT_OVER_RUNS"] },
    { id: "player", label: "Player runs", types: ["PLAYER_RUNS"] },
    { id: "wicket", label: "Wicket", types: ["FALL_OF_NEXT_WICKET"] },
  ];
  const shownRows = rows.filter((row) => categories.find((item) => item.id === category)?.types?.includes(row.market.type) ?? true);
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
    <div className="space-y-2">
      <div role="tablist" aria-label="Fancy market categories" className="scrollbar-none flex gap-1 overflow-x-auto">
        {categories.filter((item) => item.types === null || rows.some((row) => item.types?.includes(row.market.type))).map((item) => (
          <button key={item.id} type="button" role="tab" aria-selected={category === item.id} onClick={() => setCategory(item.id)} className={cn("shrink-0 rounded-md px-3 py-1.5 text-xs font-bold", category === item.id ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground")}>
            {item.label}
          </button>
        ))}
      </div>
      <section aria-label="Sessions" className="overflow-hidden rounded-xl bg-card ring-1 ring-foreground/10">
      <header className="grid grid-cols-[minmax(0,1fr)_4.25rem_4.25rem] items-center gap-1 bg-secondary px-3 py-1.5 text-xs font-extrabold sm:grid-cols-[minmax(0,1fr)_4.25rem_4.25rem_6.5rem]">
        <span>Fancy</span>
        <span className="text-center">No</span>
        <span className="text-center">Yes</span>
        <span className="hidden sm:block" />
      </header>
      <ul className="divide-y">
        {shownRows.map((r) => {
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
                {me && <RunPositionButton market={r.market} title={title} open={expandedMarket === r.market.id} onToggle={() => setExpandedMarket((current) => current === r.market.id ? null : r.market.id)} />}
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
              {me && expandedMarket === r.market.id && (
                <div className="col-span-full border-t px-2 py-2">
                  <p className="mb-1 text-xs font-semibold">{title}: your profit or loss by final runs</p>
                  <RunPositionTable marketId={r.market.id} />
                </div>
              )}
            </li>
          );
        })}
      </ul>
      </section>
    </div>
  );
}
