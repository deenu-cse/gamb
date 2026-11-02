"use client";

import { useQuery } from "@tanstack/react-query";
import { Trophy } from "lucide-react";
import { useState } from "react";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useMe } from "@/hooks/use-auth";
import { leaderboardApi } from "@/lib/api/endpoints";
import type { LeaderboardRow } from "@/lib/api/types";
import { formatTokens } from "@/lib/format";
import { qk } from "@/lib/query-keys";
import { cn } from "@/lib/utils";
import { Art } from "./art";
import { EmptyState, ErrorState, ListSkeleton, PageTitle } from "./states";

type Period = "daily" | "weekly" | "all";
type Metric = "profit" | "roi";

const initials = (name: string) => name.split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase();

function Avatar({ name, size }: { name: string; size: number }) {
  return (
    <span aria-hidden className="font-display grid shrink-0 place-items-center rounded-full bg-accent font-extrabold text-accent-foreground ring-2 ring-primary" style={{ width: size, height: size, fontSize: size * 0.38 }}>
      {initials(name)}
    </span>
  );
}

const score = (r: LeaderboardRow, metric: Metric) => (metric === "roi" ? `${(r.roiBps / 100).toFixed(1)}%` : formatTokens(r.netProfit, { sign: true, compact: true }));

/** Middle step is the winner, as on a real podium. */
const STEPS = [
  { place: 1, order: "order-1", height: "h-16", medal: "#c7ced9" },
  { place: 0, order: "order-2", height: "h-24", medal: "#ffc21a" },
  { place: 2, order: "order-3", height: "h-12", medal: "#d98a4b" },
];

function Podium({ rows, metric, meId }: { rows: LeaderboardRow[]; metric: Metric; meId: string | undefined }) {
  return (
    <ol className="mb-3 grid grid-cols-3 items-end gap-2" aria-label="Top three players">
      {STEPS.map(({ place, order, height, medal }) => {
        const r = rows[place];
        if (!r) return <li key={place} className={order} />;
        return (
          <li key={r.userId} className={cn("flex min-w-0 flex-col items-center gap-1", order)}>
            {place === 0 && <Art name="trophy" size={40} />}
            <Avatar name={r.name} size={place === 0 ? 60 : 48} />
            <p className="max-w-full truncate text-xs font-extrabold">
              {r.name}
              {r.userId === meId && <span className="text-primary"> (you)</span>}
            </p>
            <p className={cn("tabular text-sm font-extrabold", metric === "profit" && r.netProfit < 0 ? "text-down" : "text-up")}>{score(r, metric)}</p>
            <div className={cn("font-display grid w-full place-items-start justify-center rounded-t-xl pt-1 text-2xl font-extrabold text-[#2e1600]", height)} style={{ backgroundColor: medal }}>
              {r.rank}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

function Row({ r, mine }: { r: LeaderboardRow; mine: boolean }) {
  return (
    <tr className={cn("border-b last:border-0", mine && "bg-primary/15")} aria-current={mine ? "true" : undefined}>
      <td className="font-display tabular w-11 px-3 py-2 text-base font-extrabold text-primary">{r.rank}</td>
      <th scope="row" className="truncate py-2 text-left font-bold">
        {r.name}
        {mine && <span className="ml-1 text-xs font-bold text-primary">(you)</span>}
      </th>
      <td className={cn("tabular px-3 py-2 text-right font-extrabold", r.netProfit > 0 && "text-up", r.netProfit < 0 && "text-down")}>{formatTokens(r.netProfit, { sign: true })}</td>
      <td className="tabular px-3 py-2 text-right">{(r.roiBps / 100).toFixed(1)}%</td>
      <td className="tabular hidden px-3 py-2 text-right text-muted-foreground sm:table-cell">{r.bets}</td>
    </tr>
  );
}

export function LeaderboardView() {
  const { data: me } = useMe();
  const [period, setPeriod] = useState<Period>("weekly");
  const [metric, setMetric] = useState<Metric>("profit");
  const q = useQuery({ queryKey: qk.leaderboard(period, metric), queryFn: () => leaderboardApi.get(period, metric), refetchInterval: 60_000 });
  const board = q.data?.data;
  const meInList = board?.rows.some((r) => r.userId === me?.id);
  return (
    <div>
      <PageTitle hint={metric === "roi" ? `Return needs at least ${String(q.data?.meta.roiMinBets ?? 5)} finished bets.` : "Ranked on tokens won, minus tokens lost."}>Top players</PageTitle>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <Tabs value={period} onValueChange={(v) => setPeriod(v as Period)}>
          <TabsList>
            <TabsTrigger value="daily">Today</TabsTrigger>
            <TabsTrigger value="weekly">This week</TabsTrigger>
            <TabsTrigger value="all">All time</TabsTrigger>
          </TabsList>
        </Tabs>
        <Tabs value={metric} onValueChange={(v) => setMetric(v as Metric)}>
          <TabsList>
            <TabsTrigger value="profit">Tokens won</TabsTrigger>
            <TabsTrigger value="roi">Best return</TabsTrigger>
          </TabsList>
        </Tabs>
      </div>
      {q.isPending ? (
        <ListSkeleton rows={6} className="h-10" />
      ) : q.error ? (
        <ErrorState error={q.error} retry={() => void q.refetch()} />
      ) : !board || board.rows.length === 0 ? (
        <EmptyState icon={Trophy} title="Nobody here yet" hint="Finished bets count towards this list." />
      ) : (
        <>
          <Podium rows={board.rows} metric={metric} meId={me?.id} />
          <div className="overflow-hidden rounded-2xl border bg-card">
            <table className="w-full table-fixed text-sm">
              <thead className="border-b text-xs text-muted-foreground">
                <tr>
                  <th scope="col" className="w-11 px-3 py-2 text-left font-bold">#</th>
                  <th scope="col" className="text-left font-bold">Player</th>
                  <th scope="col" className="w-28 px-3 py-2 text-right font-bold">Tokens</th>
                  <th scope="col" className="w-20 px-3 py-2 text-right font-bold">Return</th>
                  <th scope="col" className="hidden w-16 px-3 py-2 text-right font-bold sm:table-cell">Bets</th>
                </tr>
              </thead>
              <tbody>
                {board.rows.map((r) => (
                  <Row key={r.userId} r={r} mine={r.userId === me?.id} />
                ))}
                {board.me && !meInList && <Row r={board.me} mine />}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
