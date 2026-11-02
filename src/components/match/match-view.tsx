"use client";

import { useQuery } from "@tanstack/react-query";
import { CloudOff } from "lucide-react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { EmptyState, ErrorState, ListSkeleton } from "@/components/common/states";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useLiveMatch } from "@/hooks/use-live-match";
import { ApiError } from "@/lib/api/client";
import { matchesApi } from "@/lib/api/endpoints";
import { qk } from "@/lib/query-keys";
import { CommentaryTab } from "./commentary-tab";
import { MarketsTab } from "./markets-tab";
import { Scoreboard } from "./scoreboard";
import { ScorecardTab } from "./scorecard-tab";
import { SquadsTab } from "./squads-tab";

// Recharts is heavy and only needed on this tab.
const StatsTab = dynamic(() => import("./stats-tab").then((m) => m.StatsTab), { loading: () => <ListSkeleton rows={2} className="h-56" /> });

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
    <div className="space-y-3">
      <Scoreboard match={match} />
      {match.stale && (
        <p role="status" className="flex items-center gap-2 rounded-xl bg-amber-500 px-3 py-2 text-sm font-bold text-black">
          <CloudOff className="size-4" aria-hidden /> The live score is late. Live betting is paused until it catches up.
        </p>
      )}
      <Tabs defaultValue="markets">
        <TabsList className="scrollbar-none h-11! w-full justify-start overflow-x-auto rounded-xl">
          <TabsTrigger value="markets">Play</TabsTrigger>
          <TabsTrigger value="commentary">Ball by ball</TabsTrigger>
          <TabsTrigger value="scorecard">Scorecard</TabsTrigger>
          <TabsTrigger value="squads">Teams</TabsTrigger>
          <TabsTrigger value="stats">Stats</TabsTrigger>
        </TabsList>
        <TabsContent value="markets">
          <MarketsTab match={match} />
        </TabsContent>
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
