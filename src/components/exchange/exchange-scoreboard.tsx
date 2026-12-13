"use client";

import { Countdown, isLive, StatusBadge } from "@/components/match/match-bits";
import { useCommentary } from "@/hooks/use-commentary";
import type { Ball, MatchLive } from "@/lib/api/types";
import { ballsToOvers, economy, formatDateTime, rate100, strikeRate } from "@/lib/format";
import { cn } from "@/lib/utils";
import { BallChip, ballCode } from "./ball-chip";

/** The big word for the last delivery, as exchanges show beside the score. */
function eventLabel(match: MatchLive, last: Ball | undefined): string {
  if (match.status === "INNINGS_BREAK") return "Innings Break";
  if (match.status === "RAIN_DELAY") return "Rain Stopped Play";
  if (match.status === "TOSS") return "Toss";
  if (!last) return "Ball Start";
  if (last.wicket) return "Wicket";
  if (last.extras.wides > 0) return "Wide";
  if (last.extras.noBalls > 0) return "No Ball";
  if (last.runsBat === 6) return "Six";
  if (last.runsBat === 4) return "Four";
  if (last.totalRuns === 0) return "Dot Ball";
  return `${last.totalRuns} Run${last.totalRuns === 1 ? "" : "s"}`;
}

function OverStrip({ label, balls }: { label: string; balls: Ball[] }) {
  const ordered = [...balls].sort((a, b) => a.seq - b.seq);
  const runs = ordered.reduce((s, b) => s + b.totalRuns, 0);
  return (
    <div className="flex min-w-0 items-center gap-1.5">
      <span className="shrink-0 text-xs font-bold">{label}</span>
      <div className="scrollbar-none flex gap-1 overflow-x-auto" aria-label={`${label}: ${ordered.map(ballCode).join(", ") || "no balls yet"}`}>
        {ordered.length === 0 ? <span className="text-xs text-muted-foreground">—</span> : ordered.map((b) => <BallChip key={b.id} code={ballCode(b)} className="size-6 text-[11px]" />)}
      </div>
      <span className="tabular shrink-0 text-xs font-bold">= {runs}</span>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="px-2 py-1 text-center">
      <p className="text-[10px] font-bold uppercase text-muted-foreground">{label}</p>
      <p className="tabular truncate text-xs font-extrabold">{value}</p>
    </div>
  );
}

/** Exchange-style score: score line with the last ball called out, this over and the last, then the crease. */
export function ExchangeScoreboard({ match }: { match: MatchLive }) {
  const s = match.currentState;
  const live = isLive(match.status) && s !== null;
  // Latest page of commentary, newest first: enough for this over, the last one and the last wicket.
  const commentary = useCommentary(match.id, live);
  const balls = commentary.data?.pages[0]?.data ?? [];
  const innings = s?.inningsNumber ?? 0;
  const thisInnings = balls.filter((b) => b.innings === innings);
  const last = thisInnings[0];
  const currentOver = last?.over ?? 0;
  const lastWicket = balls.find((b) => b.wicket);
  const batting = match.teams.find((t) => t.key === s?.battingTeamKey);
  const score = match.score.at(-1);

  return (
    <section aria-label="Score" className="overflow-hidden rounded-xl bg-card ring-1 ring-foreground/10">
      <div className="flex items-start justify-between gap-3 px-3 py-2.5">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <p className="font-display text-sm font-extrabold text-primary">{batting?.shortName ?? match.teams.map((t) => t.shortName).join(" v ")}</p>
            <StatusBadge match={match} />
          </div>
          {match.status === "UPCOMING" ? (
            <p className="mt-1 text-sm font-bold">
              <Countdown to={match.startTime} /> · {formatDateTime(match.startTime)}
            </p>
          ) : (
            <p className="mt-0.5 flex items-baseline gap-2">
              <span className="font-display tabular text-2xl font-extrabold leading-none">{s ? `${s.runs}/${s.wickets}` : score ? `${score.runs}/${score.wickets}` : "—"}</span>
              <span className="rounded bg-primary px-1.5 py-0.5 text-[11px] font-extrabold text-primary-foreground">Over {s ? ballsToOvers(s.balls) : (score?.overs ?? "0.0")}</span>
            </p>
          )}
          <p className="mt-1 truncate text-xs font-semibold text-muted-foreground" aria-live="polite">
            {live && s.runsNeeded != null && batting ? `${batting.shortName} need ${s.runsNeeded} run${s.runsNeeded === 1 ? "" : "s"} to win` : match.statusText}
          </p>
        </div>
        {live && (
          <div className="shrink-0 text-right">
            <p className={cn("font-display text-xl font-extrabold leading-tight", last?.wicket ? "text-down" : "text-primary")}>{eventLabel(match, last)}</p>
            <p className="tabular text-[11px] font-bold text-muted-foreground">CRR : {rate100(s.runRate100)}</p>
          </div>
        )}
      </div>

      {live && (
        <>
          <div className="grid gap-1.5 border-t px-3 py-2 sm:grid-cols-2">
            <OverStrip label="Current Over" balls={thisInnings.filter((b) => b.over === currentOver)} />
            <OverStrip label="Previous Over" balls={thisInnings.filter((b) => b.over === currentOver - 1)} />
          </div>
          <div className="grid grid-cols-4 divide-x border-t">
            <Stat label={s.target !== null ? "RRR" : "CRR"} value={s.target !== null ? rate100(s.requiredRunRate100) : rate100(s.runRate100)} />
            <Stat label="P'ship R" value={s.partnership.runs} />
            <Stat label="P'ship B" value={s.partnership.balls} />
            <Stat label="Last Wicket" value={lastWicket?.wicket?.playerOutName ?? "—"} />
          </div>
          {match.capabilities.ballByBall && (
            <div className="border-t px-3 py-2 text-xs">
              <table className="w-full table-fixed">
                <thead className="text-[10px] uppercase text-muted-foreground">
                  <tr>
                    <th scope="col" className="w-2/5 text-left font-bold">Batsmen</th>
                    {["R", "B", "4s", "6s", "SR"].map((h) => (
                      <th key={h} scope="col" className="text-right font-bold">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="tabular">
                  {[s.striker && { ...s.striker, on: true }, s.nonStriker && { ...s.nonStriker, on: false }].filter((b) => b !== null).map((b) => (
                    <tr key={b.id}>
                      <th scope="row" className="truncate text-left font-semibold">
                        {b.name}
                        {b.on && <span aria-label="on strike">*</span>}
                      </th>
                      <td className="text-right font-bold">{b.runs}</td>
                      <td className="text-right">{b.balls}</td>
                      <td className="text-right">{b.fours}</td>
                      <td className="text-right">{b.sixes}</td>
                      <td className="text-right">{strikeRate(b.runs, b.balls)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <table className="mt-1.5 w-full table-fixed">
                <thead className="text-[10px] uppercase text-muted-foreground">
                  <tr>
                    <th scope="col" className="w-2/5 text-left font-bold">Bowler</th>
                    {["O", "M", "R", "W", "Eco"].map((h) => (
                      <th key={h} scope="col" className="text-right font-bold">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="tabular">
                  {s.bowler ? (
                    <tr>
                      <th scope="row" className="truncate text-left font-semibold">{s.bowler.name}</th>
                      <td className="text-right">{ballsToOvers(s.bowler.balls)}</td>
                      <td className="text-right">{s.bowler.maidens}</td>
                      <td className="text-right">{s.bowler.runs}</td>
                      <td className="text-right font-bold">{s.bowler.wickets}</td>
                      <td className="text-right">{economy(s.bowler.runs, s.bowler.balls)}</td>
                    </tr>
                  ) : (
                    <tr>
                      <td colSpan={6} className="text-muted-foreground">End of over</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </section>
  );
}
