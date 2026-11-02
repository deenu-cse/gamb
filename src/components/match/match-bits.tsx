"use client";

import { Badge } from "@/components/ui/badge";
import { useNow } from "@/hooks/use-now";
import type { MatchStatus, MatchSummary } from "@/lib/api/types";
import { countdown } from "@/lib/format";
import { cn } from "@/lib/utils";

const STATUS: Partial<Record<MatchStatus, string>> = {
  TOSS: "Toss",
  INNINGS_BREAK: "Innings break",
  RAIN_DELAY: "Rain break",
  COMPLETED: "Finished",
  ABANDONED: "Called off",
  NO_RESULT: "No result",
};

export function isLive(status: MatchStatus): boolean {
  return status === "LIVE" || status === "TOSS" || status === "INNINGS_BREAK" || status === "RAIN_DELAY";
}

/** Solid colours, because these sit on team posters as well as plain cards. */
export function StatusBadge({ match }: { match: Pick<MatchSummary, "status" | "stale" | "source"> }) {
  return (
    <span className="flex items-center gap-1">
      {match.status === "LIVE" ? (
        <Badge className="gap-1 border-0 bg-live font-extrabold text-white">
          <span className="live-dot size-1.5 rounded-full bg-white" aria-hidden />
          LIVE
        </Badge>
      ) : STATUS[match.status] ? (
        <Badge className="border-0 bg-black/60 text-white">{STATUS[match.status]}</Badge>
      ) : null}
      {match.stale && <Badge className="border-0 bg-amber-500 text-black">Score delayed</Badge>}
      {match.source === "replay" && <Badge className="border-0 bg-black/60 text-white">Demo</Badge>}
    </span>
  );
}

export function Countdown({ to, className }: { to: string; className?: string }) {
  const now = useNow();
  if (now === null) return <span className={className}>&nbsp;</span>;
  const ms = new Date(to).getTime() - now;
  return <span className={cn("tabular", className)}>{ms > 0 ? `Starts in ${countdown(ms)}` : "Starting soon"}</span>;
}
