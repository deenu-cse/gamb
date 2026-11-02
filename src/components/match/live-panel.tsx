"use client";

import { Art } from "@/components/common/art";
import { Card } from "@/components/ui/card";
import type { CurrentState, MatchLive } from "@/lib/api/types";
import { ballsToOvers, count, rate100 } from "@/lib/format";
import { matchColors } from "@/lib/team-art";
import { cn } from "@/lib/utils";
import { isLive } from "./match-bits";

const BALL_TONE: Record<string, string> = {
  W: "bg-down text-white",
  "6": "btn-gold",
  "4": "bg-chart-1 text-white",
  "•": "bg-muted text-muted-foreground",
};

export function BallChip({ code }: { code: string }) {
  return <span className={cn("tabular grid size-7 shrink-0 place-items-center rounded-full text-xs font-extrabold", BALL_TONE[code] ?? "bg-accent text-accent-foreground")}>{code}</span>;
}

function Fact({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-xl bg-muted px-2 py-1.5 text-center">
      <dd className="font-display tabular text-lg font-extrabold leading-tight">{value}</dd>
      <dt className="text-[11px] font-semibold leading-tight text-muted-foreground">{label}</dt>
    </div>
  );
}

function Batter({ name, runs, balls, fours, sixes, onStrike }: { name: string; runs: number; balls: number; fours: number; sixes: number; onStrike: boolean }) {
  return (
    <li className="flex items-center gap-2 py-1.5">
      <span className="grid size-7 shrink-0 place-items-center">{onStrike ? <Art name="bat" size={24} className="rotate-45" /> : <span className="size-1.5 rounded-full bg-muted-foreground" aria-hidden />}</span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-bold leading-tight">
          {name}
          {onStrike && <span className="sr-only"> (facing the ball)</span>}
        </p>
        <p className="tabular text-[11px] font-semibold text-muted-foreground">
          {count(fours, "four")} · {count(sixes, "six", "sixes")}
        </p>
      </div>
      <p className="tabular shrink-0 text-right">
        <span className="font-display text-xl font-extrabold">{runs}</span>
        <span className="ml-1 text-xs font-semibold text-muted-foreground">off {balls}</span>
      </p>
    </li>
  );
}

function Players({ s }: { s: CurrentState }) {
  const batters = [s.striker && { ...s.striker, onStrike: true }, s.nonStriker && { ...s.nonStriker, onStrike: false }].filter((b) => b !== null);
  return (
    <Card className="gap-1 p-3">
      <h2 className="font-display text-sm font-extrabold">At the crease</h2>
      <ul className="divide-y">
        {batters.map((b) => (
          <Batter key={b.id} {...b} />
        ))}
        {batters.length === 0 && <li className="py-1.5 text-sm text-muted-foreground">New batters coming in…</li>}
        <li className="flex items-center gap-2 py-1.5">
          <span className="grid size-7 shrink-0 place-items-center">
            <Art name="ball" size={20} />
          </span>
          {s.bowler ? (
            <>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold leading-tight">{s.bowler.name}</p>
                <p className="tabular text-[11px] font-semibold text-muted-foreground">Bowled {ballsToOvers(s.bowler.balls)} overs</p>
              </div>
              <p className="tabular shrink-0 text-right">
                <span className="font-display text-xl font-extrabold">{s.bowler.wickets}</span>
                <span className="ml-1 text-xs font-semibold text-muted-foreground">
                  {s.bowler.wickets === 1 ? "wicket" : "wickets"} · {count(s.bowler.runs, "run")}
                </span>
              </p>
            </>
          ) : (
            <p className="text-sm text-muted-foreground">End of the over</p>
          )}
        </li>
      </ul>
    </Card>
  );
}

function LastBalls({ balls }: { balls: string[] }) {
  if (balls.length === 0) return null;
  return (
    <div>
      <div className="flex items-center gap-2">
        <h3 className="shrink-0 text-xs font-extrabold">Last balls</h3>
        <div className="flex gap-1" aria-label={`Last balls: ${balls.join(", ")}`}>
          {balls.map((code, i) => (
            <BallChip key={`${i}-${code}`} code={code} />
          ))}
        </div>
      </div>
      <p className="mt-1 text-[11px] font-semibold text-muted-foreground">• no run · W out · wd wide · nb no ball</p>
    </div>
  );
}

/** Odds-free read of the match: the same model as the prices, in percent. */
function WhoIsWinning({ match }: { match: MatchLive }) {
  const bps = match.currentState?.winProbabilityBps;
  const [a, b] = match.teams;
  if (bps === null || bps === undefined || !a || !b) return null;
  const pa = Math.round(bps / 100);
  const [colorA, colorB] = matchColors(a.key, b.key);
  return (
    <div>
      <div className="tabular mb-1 flex justify-between text-xs font-extrabold">
        <span>
          {a.shortName} {pa}%
        </span>
        <span className="font-semibold text-muted-foreground">Chance of winning</span>
        <span>
          {100 - pa}% {b.shortName}
        </span>
      </div>
      <div role="img" aria-label={`Chance of winning: ${a.name} ${pa}%, ${b.name} ${100 - pa}%`} className="flex h-2.5 gap-0.5 overflow-hidden rounded-full">
        <div className="rounded-l-full transition-[width] duration-500" style={{ width: `${pa}%`, backgroundColor: colorA }} />
        <div className="flex-1 rounded-r-full" style={{ backgroundColor: colorB }} />
      </div>
    </div>
  );
}

/** Everything below the score: who is playing, how fast the runs are coming, and who is ahead. */
export function LivePanel({ match }: { match: MatchLive }) {
  const s = match.currentState;
  if (!s || !isLive(match.status)) {
    return s?.winProbabilityBps == null ? null : (
      <Card className="p-3">
        <WhoIsWinning match={match} />
      </Card>
    );
  }
  return (
    <div className="grid gap-2 lg:grid-cols-2">
      {match.capabilities.ballByBall && <Players s={s} />}
      <Card className="gap-2.5 p-3">
        <dl className="grid grid-cols-3 gap-1.5">
          <Fact label="Runs per over" value={rate100(s.runRate100)} />
          {s.target !== null && <Fact label="Need per over" value={rate100(s.requiredRunRate100)} />}
          {s.target !== null && <Fact label="Target" value={s.target} />}
          <Fact label="This pair added" value={s.partnership.runs} />
          {s.ballsRemaining !== null && <Fact label="Balls left" value={s.ballsRemaining} />}
        </dl>
        <LastBalls balls={s.lastSixBalls} />
        <WhoIsWinning match={match} />
      </Card>
    </div>
  );
}
