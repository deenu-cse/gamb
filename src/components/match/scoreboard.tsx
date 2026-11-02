"use client";

import { Art } from "@/components/common/art";
import { TeamLogo } from "@/components/common/team-logo";
import type { CurrentState, MatchLive, TeamRef } from "@/lib/api/types";
import { count, formatDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import { LivePanel } from "./live-panel";
import { Countdown, isLive, StatusBadge } from "./match-bits";
import { PosterBackdrop, VsBadge } from "./match-poster";

function TeamSide({ match, team, batting }: { match: MatchLive; team: TeamRef | undefined; batting: boolean }) {
  if (!team) return <span />;
  const innings = match.score.filter((i) => i.teamKey === team.key);
  const last = innings.at(-1);
  return (
    <div className="flex min-w-0 flex-col items-center gap-1 text-center">
      <TeamLogo team={team} size={62} ringed />
      <p className="font-display mt-0.5 max-w-full truncate text-sm font-extrabold leading-none drop-shadow sm:text-base">{team.name}</p>
      <p className={cn("font-display tabular text-2xl font-extrabold leading-none drop-shadow sm:text-3xl", batting && "text-primary")}>{innings.length ? innings.map((i) => `${i.runs}/${i.wickets}`).join(" & ") : "—"}</p>
      <p className="tabular text-[11px] font-bold leading-none drop-shadow">{last ? `${last.overs} overs` : "Yet to bat"}</p>
      {batting && (
        <span className="mt-0.5 flex items-center gap-1 rounded-full bg-black/55 py-0.5 pl-1 pr-2 text-[10px] font-extrabold">
          <Art name="bat" size={12} className="rotate-45" /> Batting
        </span>
      )}
    </div>
  );
}

/** One clear sentence about the match right now. */
function headline(match: MatchLive, s: CurrentState | null): string {
  if (!isLive(match.status) || !s || s.runsNeeded === null) return match.statusText;
  const team = match.teams.find((t) => t.key === s.battingTeamKey)?.name ?? "Batting team";
  const from = s.ballsRemaining === null ? "" : ` from ${count(s.ballsRemaining, "ball")}`;
  return `${team} need ${count(s.runsNeeded, "run")}${from}`;
}

export function Scoreboard({ match }: { match: MatchLive }) {
  const s = match.currentState;
  const inProgress = isLive(match.status);
  const [a, b] = match.teams;
  const subtitle = [match.matchLabel, match.series.name, match.venue?.name].filter(Boolean).join(" · ");
  return (
    <div className="space-y-2">
      <section aria-label="Score" className="on-art relative overflow-hidden rounded-3xl text-white shadow-xl ring-1 ring-white/20">
        <PosterBackdrop teams={match.teams} />
        <div className="relative flex flex-col gap-2 p-3 sm:p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="rounded-full bg-black/60 px-2 py-0.5 text-[11px] font-extrabold">{match.format}</span>
            <StatusBadge match={match} />
          </div>
          <h1 className="sr-only">{match.teams.map((t) => t.name).join(" vs ")}</h1>
          <div className="grid grid-cols-[1fr_auto_1fr] items-start gap-2">
            <TeamSide match={match} team={a} batting={inProgress && s?.battingTeamKey === a?.key} />
            <span className="pt-3">
              <VsBadge size={38} />
            </span>
            <TeamSide match={match} team={b} batting={inProgress && s?.battingTeamKey === b?.key} />
          </div>
          <p aria-live="polite" className="font-display mx-auto mt-1 max-w-full rounded-full bg-black/65 px-3 py-1 text-center text-sm font-bold leading-snug">
            {match.status === "UPCOMING" ? (
              <>
                <Countdown to={match.startTime} /> · {formatDateTime(match.startTime)}
              </>
            ) : (
              headline(match, s)
            )}
          </p>
          {subtitle && <p className="truncate text-center text-[11px] font-semibold drop-shadow">{subtitle}</p>}
        </div>
      </section>
      <LivePanel match={match} />
    </div>
  );
}
