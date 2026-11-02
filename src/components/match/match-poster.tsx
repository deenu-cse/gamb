"use client";

import Image from "next/image";
import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { TeamLogo } from "@/components/common/team-logo";
import type { MatchSummary, TeamRef } from "@/lib/api/types";
import { formatDateTime } from "@/lib/format";
import { matchColors } from "@/lib/team-art";
import { cn } from "@/lib/utils";
import { Countdown, isLive, StatusBadge } from "./match-bits";

/** The two-colour stadium backdrop shared by match tiles, the home banner and the live score panel. */
export function PosterBackdrop({ teams }: { teams: Pick<TeamRef, "key">[] }) {
  const [a, b] = matchColors(teams[0]?.key, teams[1]?.key);
  return (
    <div aria-hidden className="absolute inset-0" style={{ "--team-a": a, "--team-b": b } as CSSProperties}>
      <div className="poster-split absolute inset-0" />
      {/* On wide banners the crop keeps the stands in frame instead of a wall of grass. */}
      <Image src="/art/stadium.svg" alt="" fill unoptimized className="object-cover object-[center_62%]" />
      <div className="poster-shade absolute inset-0" />
    </div>
  );
}

export function VsBadge({ size = 34 }: { size?: number }) {
  return (
    <span aria-hidden className="btn-gold font-display grid shrink-0 place-items-center rounded-full font-extrabold" style={{ width: size, height: size, fontSize: size * 0.38 }}>
      VS
    </span>
  );
}

function PosterTeam({ match, team, logo }: { match: MatchSummary; team: TeamRef | undefined; logo: number }) {
  if (!team) return <span />;
  const innings = match.score.filter((s) => s.teamKey === team.key);
  const won = match.result?.winnerKey === team.key;
  return (
    <div className="flex min-w-0 flex-col items-center gap-1">
      <TeamLogo team={team} size={logo} ringed />
      <span className="font-display max-w-full truncate text-sm font-extrabold leading-none drop-shadow">{team.shortName}</span>
      {innings.length > 0 && (
        <span className={cn("tabular text-xs font-extrabold leading-none drop-shadow", won && "text-primary")}>{innings.map((i) => `${i.runs}/${i.wickets}`).join(" & ")}</span>
      )}
    </div>
  );
}

function Caption({ match }: { match: MatchSummary }): ReactNode {
  if (match.status === "UPCOMING") return <Countdown to={match.startTime} />;
  return match.statusText || formatDateTime(match.startTime);
}

/** A match as a game tile: team colours, stadium, big logos. */
export function MatchPoster({ match, logo = 46, className }: { match: MatchSummary; logo?: number; className?: string }) {
  const [a, b] = match.teams;
  return (
    <Link
      href={`/matches/${match.id}`}
      aria-label={`${match.teams.map((t) => t.name).join(" versus ")}, ${match.format}`}
      className={cn("on-art group relative block aspect-4/3 overflow-hidden rounded-2xl text-white shadow-lg outline-none ring-1 ring-white/20 transition-transform hover:-translate-y-0.5 focus-visible:ring-2 focus-visible:ring-ring", className)}
    >
      <PosterBackdrop teams={match.teams} />
      <div className="relative flex h-full flex-col justify-between p-2">
        <div className="flex items-start justify-between gap-1">
          <StatusBadge match={match} />
          <span className="rounded-full bg-black/60 px-1.5 py-0.5 text-[10px] font-extrabold">{match.format}</span>
        </div>
        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-1">
          <PosterTeam match={match} team={a} logo={logo} />
          <VsBadge size={28} />
          <PosterTeam match={match} team={b} logo={logo} />
        </div>
        <p className="truncate text-center text-[11px] font-bold drop-shadow">
          <Caption match={match} />
        </p>
      </div>
      {isLive(match.status) && <span aria-hidden className="absolute inset-0 rounded-2xl ring-2 ring-live/80" />}
    </Link>
  );
}
