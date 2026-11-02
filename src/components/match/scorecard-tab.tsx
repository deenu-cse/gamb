"use client";

import { useQuery } from "@tanstack/react-query";
import { EmptyState, ErrorState, ListSkeleton } from "@/components/common/states";
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { matchesApi } from "@/lib/api/endpoints";
import type { Innings, TeamRef } from "@/lib/api/types";
import { ballsToOvers, economy, strikeRate } from "@/lib/format";
import { qk } from "@/lib/query-keys";

function InningsCard({ inn, teams }: { inn: Innings; teams: TeamRef[] }) {
  const team = teams.find((t) => t.key === inn.battingTeamKey);
  const notBatted = inn.batting.length === 0;
  return (
    <Card className="gap-2 p-3">
      <h3 className="flex items-baseline justify-between text-sm font-semibold">
        <span>{team?.name ?? "Innings"}</span>
        <span className="tabular">
          {inn.runs}/{inn.wickets} <span className="text-xs font-normal text-muted-foreground">({ballsToOvers(inn.balls)} ov)</span>
        </span>
      </h3>
      {notBatted ? (
        <p className="text-sm text-muted-foreground">Batting details aren&apos;t available for this match.</p>
      ) : (
        <>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Batter</TableHead>
                {["R", "B", "4s", "6s", "SR"].map((h) => (
                  <TableHead key={h} className="text-right">{h}</TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody className="tabular">
              {inn.batting.map((b) => (
                <TableRow key={b.playerId}>
                  <TableCell className="max-w-48 whitespace-normal">
                    <span className="font-medium">{b.name}</span>
                    <span className="block text-xs text-muted-foreground">{b.dismissal ?? (b.balls > 0 ? "not out" : "did not bat")}</span>
                  </TableCell>
                  <TableCell className="text-right font-semibold">{b.runs}</TableCell>
                  <TableCell className="text-right">{b.balls}</TableCell>
                  <TableCell className="text-right">{b.fours}</TableCell>
                  <TableCell className="text-right">{b.sixes}</TableCell>
                  <TableCell className="text-right">{strikeRate(b.runs, b.balls)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          {inn.extras && (
            <p className="tabular text-xs text-muted-foreground">
              Extra runs: {inn.extras.total} ({inn.extras.wides} wides, {inn.extras.noBalls} no balls, {inn.extras.legByes + inn.extras.byes} byes)
            </p>
          )}
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Bowler</TableHead>
                {["O", "M", "R", "W", "Econ"].map((h) => (
                  <TableHead key={h} className="text-right">{h}</TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody className="tabular">
              {inn.bowling.map((b) => (
                <TableRow key={b.playerId}>
                  <TableCell className="max-w-40 font-medium whitespace-normal">{b.name}</TableCell>
                  <TableCell className="text-right">{ballsToOvers(b.balls)}</TableCell>
                  <TableCell className="text-right">{b.maidens}</TableCell>
                  <TableCell className="text-right">{b.runs}</TableCell>
                  <TableCell className="text-right font-semibold">{b.wickets}</TableCell>
                  <TableCell className="text-right">{economy(b.runs, b.balls)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          {inn.fallOfWickets.length > 0 && (
            <p className="text-xs text-muted-foreground">
              <span className="font-medium">Wickets fell at: </span>
              {inn.fallOfWickets.map((f) => `${f.wicket}-${f.runs} (${f.playerName ?? "?"}, ${ballsToOvers(f.balls)})`).join(", ")}
            </p>
          )}
        </>
      )}
    </Card>
  );
}

export function ScorecardTab({ matchId }: { matchId: string }) {
  const { data, isPending, error, refetch } = useQuery({ queryKey: qk.scorecard(matchId), queryFn: () => matchesApi.scorecard(matchId) });
  if (isPending) return <ListSkeleton rows={2} className="h-64" />;
  if (error) return <ErrorState error={error} retry={() => void refetch()} />;
  if (data.innings.length === 0) return <EmptyState title="No scores yet" hint="This fills in once play starts." />;
  return (
    <div className="space-y-3">
      {[...data.innings].reverse().map((inn) => (
        <InningsCard key={inn.number} inn={inn} teams={data.teams} />
      ))}
      <p className="text-xs font-semibold text-muted-foreground">R runs · B balls · SR runs per 100 balls · O overs · M overs with no runs · W wickets · Econ runs given per over</p>
    </div>
  );
}
