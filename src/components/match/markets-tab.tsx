"use client";

import { useQuery } from "@tanstack/react-query";
import { ChevronDown } from "lucide-react";
import { useState } from "react";
import { Art } from "@/components/common/art";
import { EmptyState, ErrorState, ListSkeleton } from "@/components/common/states";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { useOddsFormat } from "@/hooks/use-odds-format";
import { matchesApi } from "@/lib/api/endpoints";
import type { Market, MatchLive } from "@/lib/api/types";
import { SUSPEND_LABEL } from "@/lib/format";
import { MARKET_TABS, marketQuestion, optionLabel, popularMarkets } from "@/lib/market-copy";
import { qk } from "@/lib/query-keys";
import { cn } from "@/lib/utils";
import { OddsButton } from "./odds-button";

const POPULAR = "POPULAR";
const COLLAPSED_OPTIONS = 6;

export function QuestionCard({ market, match }: { market: Market; match: Pick<MatchLive, "title"> }) {
  const [expanded, setExpanded] = useState(false);
  const many = market.selections.length > 3;
  // Long player lists start with the likeliest names.
  const options = many ? [...market.selections].sort((a, b) => a.odds - b.odds) : market.selections;
  const shown = expanded ? options : options.slice(0, COLLAPSED_OPTIONS);
  return (
    <Card className="gap-2.5 p-3">
      <div className="flex items-start justify-between gap-2">
        <h3 className="font-display min-w-0 text-base font-bold leading-snug">{marketQuestion(market)}</h3>
        {market.status === "SUSPENDED" && <Badge className="border-0 bg-amber-500 text-black">{SUSPEND_LABEL[market.suspendReason ?? ""] ?? "Paused"}</Badge>}
      </div>
      <div className={cn(many ? "grid grid-cols-2 gap-2 sm:grid-cols-3" : "flex gap-2")}>
        {shown.map((s) => (
          <OddsButton key={s.id} market={market} selection={s} matchTitle={match.title} label={optionLabel(market, s.name)} />
        ))}
      </div>
      {options.length > COLLAPSED_OPTIONS && (
        <button type="button" onClick={() => setExpanded((v) => !v)} className="flex items-center justify-center gap-1 text-xs font-bold text-primary">
          {expanded ? "Show fewer" : `Show all ${options.length}`}
          <ChevronDown className={cn("size-3.5 transition-transform", expanded && "rotate-180")} aria-hidden />
        </button>
      )}
    </Card>
  );
}

function HowItWorks() {
  const fmt = useOddsFormat();
  return (
    <p className="flex items-center gap-2 rounded-xl bg-muted px-3 py-2 text-xs font-semibold leading-snug">
      <Art name="coin" size={22} className="shrink-0" />
      <span>
        Tap your answer, then choose your tokens.
        {fmt(185) === "1.85" ? " A price of 1.85 means 100 tokens gets you 185 if you are right." : " If you are right, you get your tokens back plus your winnings."}
      </span>
    </p>
  );
}

function resultText(m: Market): string {
  const winners = m.selections.filter((s) => s.status === "WINNER" || s.status === "DEAD_HEAT").map((s) => optionLabel(m, s.name));
  if (m.status === "VOID") return "Cancelled, tokens returned";
  if (m.status === "CLOSED") return "Waiting for the result";
  return winners.length ? winners.join(", ") : "—";
}

function FinishedList({ markets }: { markets: Market[] }) {
  const [open, setOpen] = useState(false);
  if (markets.length === 0) return null;
  return (
    <Collapsible open={open} onOpenChange={setOpen} className="rounded-2xl border">
      <CollapsibleTrigger className="flex w-full items-center justify-between px-3 py-2.5 text-sm font-bold text-muted-foreground">
        <span>Finished questions ({markets.length})</span>
        <ChevronDown className={cn("size-4 transition-transform", open && "rotate-180")} aria-hidden />
      </CollapsibleTrigger>
      <CollapsibleContent>
        <ul className="divide-y px-3 pb-1 text-sm">
          {markets.map((m) => (
            <li key={m.id} className="flex items-center justify-between gap-3 py-1.5">
              <span className="min-w-0 truncate">{marketQuestion(m)}</span>
              <span className="shrink-0 text-xs font-bold text-primary">{resultText(m)}</span>
            </li>
          ))}
        </ul>
      </CollapsibleContent>
    </Collapsible>
  );
}

export function MarketsTab({ match }: { match: MatchLive }) {
  const [picked, setPicked] = useState<string>(POPULAR);
  const { data, isPending, error, refetch } = useQuery({ queryKey: qk.markets(match.id), queryFn: () => matchesApi.markets(match.id), refetchInterval: 30_000 });
  if (isPending) return <ListSkeleton rows={3} className="h-28" />;
  if (error) return <ErrorState error={error} retry={() => void refetch()} />;

  const active = data.filter((m) => m.status === "OPEN" || m.status === "SUSPENDED");
  const done = data.filter((m) => m.status !== "OPEN" && m.status !== "SUSPENDED");
  const tabs = MARKET_TABS.filter((t) => active.some((m) => t.groups.includes(m.group)));
  // A tab empties when its last question closes, so fall back rather than show nothing.
  const current = tabs.find((t) => t.id === picked);
  const shown = current ? active.filter((m) => current.groups.includes(m.group)).sort((a, b) => a.sortOrder - b.sortOrder) : popularMarkets(active);

  return (
    <div className="space-y-2.5">
      {!match.bettingEnabled && <p className="rounded-xl bg-muted px-3 py-2 text-sm font-semibold">Betting is paused for this match.</p>}
      {active.length === 0 ? (
        <EmptyState title="Nothing to pick right now" hint={done.length ? "All questions for this match have closed." : "Questions open closer to the start."} />
      ) : (
        <>
          <HowItWorks />
          <div role="tablist" aria-label="Question types" className="scrollbar-none -mx-3 flex gap-1.5 overflow-x-auto px-3 sm:mx-0 sm:px-0">
            {[{ id: POPULAR, label: "Popular" }, ...tabs].map((t) => {
              const on = (current?.id ?? POPULAR) === t.id;
              return (
                <button key={t.id} type="button" role="tab" aria-selected={on} onClick={() => setPicked(t.id)} className={cn("shrink-0 rounded-full px-3.5 py-1.5 text-sm font-bold transition-colors", on ? "btn-gold" : "bg-muted text-muted-foreground hover:text-foreground")}>
                  {t.label}
                </button>
              );
            })}
          </div>
          <div className="grid gap-2 xl:grid-cols-2">
            {shown.map((m) => (
              <QuestionCard key={m.id} market={m} match={match} />
            ))}
          </div>
        </>
      )}
      <FinishedList markets={done} />
    </div>
  );
}
