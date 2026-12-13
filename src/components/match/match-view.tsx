"use client";

import { useQuery } from "@tanstack/react-query";
import { CloudOff } from "lucide-react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useState } from "react";
import { EmptyState, ErrorState, ListSkeleton } from "@/components/common/states";
import { ExchangeScoreboard } from "@/components/exchange/exchange-scoreboard";
import { FancyTable } from "@/components/exchange/fancy-table";
import { PremiumList } from "@/components/exchange/premium-list";
import { RunnerTable } from "@/components/exchange/runner-table";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useLiveMatch } from "@/hooks/use-live-match";
import { usePositions } from "@/hooks/use-positions";
import { ApiError } from "@/lib/api/client";
import { matchesApi } from "@/lib/api/endpoints";
import type { Market, MatchLive } from "@/lib/api/types";
import { FANCY_TYPES } from "@/lib/exchange";
import { qk } from "@/lib/query-keys";
import { cn } from "@/lib/utils";
import { CommentaryTab } from "./commentary-tab";
import { ScorecardTab } from "./scorecard-tab";
import { SquadsTab } from "./squads-tab";

// Recharts is heavy and only needed on this tab.
const StatsTab = dynamic(() => import("./stats-tab").then((m) => m.StatsTab), { loading: () => <ListSkeleton rows={2} className="h-56" /> });

const RUNNER_TYPES = new Set(["BOOKMAKER", "MATCH_WINNER"]);

function Markets({ match }: { match: MatchLive }) {
  const [tab, setTab] = useState<"fancy" | "premium">("fancy");
  const { data, isPending, error, refetch } = useQuery({ queryKey: qk.markets(match.id), queryFn: () => matchesApi.markets(match.id), refetchInterval: 30_000 });
  const positions = usePositions(match.id).data;
  if (isPending) return <ListSkeleton rows={3} className="h-28" />;
  if (error) return <ErrorState error={error} retry={() => void refetch()} />;

  const active = data.filter((m) => m.status === "OPEN" || m.status === "SUSPENDED");
  const byType = (type: string): Market | undefined => active.find((m) => m.type === type);
  const fancy = active.filter((m) => FANCY_TYPES.has(m.type)).sort((a, b) => a.sortOrder - b.sortOrder);
  const premium = active.filter((m) => !FANCY_TYPES.has(m.type) && !RUNNER_TYPES.has(m.type));
  const bookmaker = byType("BOOKMAKER");
  const odds = byType("MATCH_WINNER");

  if (active.length === 0) {
    const over = match.status === "COMPLETED" || match.status === "ABANDONED" || match.status === "NO_RESULT";
    const hint = over ? "This match is over, so betting has closed." : data.length ? "Every market on this match has closed." : "Markets open closer to the start.";
    return <EmptyState title="No markets open" hint={hint} />;
  }
  return (
    <div className="space-y-2.5">
      {!match.bettingEnabled && <p className="rounded-xl bg-muted px-3 py-2 text-sm font-semibold">Betting is paused for this match.</p>}
      {bookmaker && <RunnerTable variant="bookmaker" market={bookmaker} match={match} positions={positions?.[bookmaker.id]} />}
      {odds && <RunnerTable variant="odds" market={odds} match={match} positions={positions?.[odds.id]} />}
      <div role="tablist" aria-label="Market types" className="grid grid-cols-2 gap-1.5">
        {(["fancy", "premium"] as const).map((t) => (
          <button key={t} type="button" role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className={cn("rounded-lg py-2 text-sm font-extrabold uppercase tracking-wide", tab === t ? "bg-primary text-primary-foreground" : "bg-card ring-1 ring-foreground/10")}>
            {t}
            <span className="ml-1 font-semibold normal-case opacity-75">({t === "fancy" ? fancy.length : premium.length})</span>
          </button>
        ))}
      </div>
      {tab === "fancy" ? <FancyTable markets={fancy} match={match} /> : <PremiumList markets={premium} match={match} />}
    </div>
  );
}

export function MatchView({ id }: { id: string }) {
  const { data: match, isPending, error, refetch } = useQuery({ queryKey: qk.match(id), queryFn: () => matchesApi.get(id), refetchInterval: 30_000 });
  useLiveMatch(id);

  if (isPending) return <ListSkeleton rows={3} className="h-40" />;
  if (error) {
    if (error instanceof ApiError && error.status === 404) {
      return (
        <EmptyState
          title="Match not found"
          hint="It may have been removed from the schedule."
          action={
            <Button asChild variant="outline" size="sm">
              <Link href="/">Back to home</Link>
            </Button>
          }
        />
      );
    }
    return <ErrorState error={error} retry={() => void refetch()} />;
  }

  return (
    <div className="space-y-2.5">
      <h1 className="font-display text-lg font-extrabold text-primary">{match.teams.map((t) => t.name).join(" V ")}</h1>
      <ExchangeScoreboard match={match} />
      {match.stale && (
        <p role="status" className="flex items-center gap-2 rounded-xl bg-amber-500 px-3 py-2 text-sm font-bold text-black">
          <CloudOff className="size-4" aria-hidden /> The live score is late. Live betting is paused until it catches up.
        </p>
      )}
      <Markets match={match} />
      <Tabs defaultValue="commentary" className="pt-2">
        <TabsList className="scrollbar-none h-10! w-full justify-start overflow-x-auto rounded-xl">
          <TabsTrigger value="commentary">Ball by ball</TabsTrigger>
          <TabsTrigger value="scorecard">Scorecard</TabsTrigger>
          <TabsTrigger value="squads">Teams</TabsTrigger>
          <TabsTrigger value="stats">Stats</TabsTrigger>
        </TabsList>
        <TabsContent value="commentary">
          <CommentaryTab matchId={id} />
        </TabsContent>
        <TabsContent value="scorecard">
          <ScorecardTab matchId={id} />
        </TabsContent>
        <TabsContent value="squads">
          <SquadsTab matchId={id} teams={match.teams} />
        </TabsContent>
        <TabsContent value="stats">
          <StatsTab matchId={id} teams={match.teams} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
