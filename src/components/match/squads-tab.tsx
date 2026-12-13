"use client";

import { useQuery } from "@tanstack/react-query";
import Image from "next/image";
import { EmptyState, ErrorState, ListSkeleton } from "@/components/common/states";
import { TeamLogo } from "@/components/common/team-logo";
import { Card } from "@/components/ui/card";
import { matchesApi } from "@/lib/api/endpoints";
import type { SquadPlayer, TeamRef } from "@/lib/api/types";
import { qk } from "@/lib/query-keys";

const ROLE: Record<string, string> = { BATTER: "Batter", WK_BATTER: "Wicketkeeper", BOWLER: "Bowler", BAT_ALLROUNDER: "Batter who bowls", BOWL_ALLROUNDER: "Bowler who bats" };

/** The provider's photo when it has one, otherwise initials. */
function PlayerPhoto({ player }: { player: SquadPlayer }) {
  const initials = player.name.split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase();
  return (
    <span aria-hidden className="font-display relative grid size-9 shrink-0 place-items-center overflow-hidden rounded-full bg-accent text-xs font-extrabold text-accent-foreground">
      {initials}
      {player.imageUrl && <Image src={player.imageUrl} alt="" width={36} height={36} unoptimized className="absolute inset-0 size-full object-cover" />}
    </span>
  );
}

export function SquadsTab({ matchId, teams }: { matchId: string; teams: TeamRef[] }) {
  // Season squads give way to the playing XIs around the toss, so don't hold on to them for long.
  const { data, isPending, error, refetch } = useQuery({ queryKey: qk.squads(matchId), queryFn: () => matchesApi.squads(matchId), staleTime: 300_000 });
  if (isPending) return <ListSkeleton rows={2} className="h-48" />;
  if (error) return <ErrorState error={error} retry={() => void refetch()} />;
  if (data.length === 0) return <EmptyState title="Teams aren't out yet" hint="They appear here once announced." />;
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {data.map((squad) => {
        const team = teams.find((t) => t.key === squad.teamKey);
        return (
          <Card key={squad.teamKey} className="gap-2 p-3">
            <h3 className="flex items-center gap-2 text-base font-extrabold">
              {team && <TeamLogo team={team} size={28} />}
              <span className="min-w-0 flex-1 truncate">{team?.name ?? squad.teamKey}</span>
              <span className="shrink-0 text-xs font-bold text-muted-foreground">{squad.lineup ? "Playing XI" : "Squad"}</span>
            </h3>
            <ul className="divide-y text-sm">
              {squad.players.map((p) => (
                <li key={p.playerId} className="flex items-center gap-2.5 py-1.5">
                  <PlayerPhoto player={p} />
                  <span className="min-w-0 flex-1 truncate font-bold">{p.name}</span>
                  <span className="shrink-0 text-xs text-muted-foreground">{ROLE[p.role] ?? ""}</span>
                </li>
              ))}
            </ul>
          </Card>
        );
      })}
    </div>
  );
}
