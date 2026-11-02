"use client";

import { useQuery } from "@tanstack/react-query";
import { Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { EmptyState, ErrorState, ListSkeleton } from "@/components/common/states";
import { Card } from "@/components/ui/card";
import { matchesApi } from "@/lib/api/endpoints";
import type { OversSeries, TeamRef } from "@/lib/api/types";
import { qk } from "@/lib/query-keys";

const SERIES = ["var(--chart-1)", "var(--chart-2)"];
const AXIS = { tick: { fill: "var(--muted-foreground)", fontSize: 11 }, stroke: "var(--border)", tickLine: false } as const;
const TOOLTIP = {
  contentStyle: { background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 8, fontSize: 12, color: "var(--popover-foreground)" },
  labelStyle: { color: "var(--muted-foreground)" },
  itemStyle: { color: "var(--popover-foreground)" },
} as const;

interface Row {
  over: number;
  [series: string]: number;
}

/** One row per over, with a column per innings: what both charts plot. */
function pivot(series: OversSeries[], names: string[], field: "cumulative" | "runs"): Row[] {
  const maxOver = Math.max(0, ...series.flatMap((s) => s.overs.map((o) => o.over)));
  return Array.from({ length: maxOver }, (_, i) => {
    const row: Row = { over: i + 1 };
    series.forEach((s, idx) => {
      const o = s.overs.find((x) => x.over === i + 1);
      if (o) row[names[idx] ?? ""] = o[field];
    });
    return row;
  });
}

/** Draws a dot above a bar when that over had a wicket, on that innings' own bar. */
function wicketDot(series: OversSeries | undefined, rows: Row[], color: string) {
  const fell = new Set(series?.overs.filter((o) => o.wickets > 0).map((o) => o.over));
  function WicketDot(props: { x?: number | string; y?: number | string; width?: number | string; index?: number }) {
    const over = rows[props.index ?? -1]?.over;
    if (over === undefined || !fell.has(over)) return <g />;
    return <circle cx={Number(props.x) + Number(props.width) / 2} cy={Number(props.y) - 7} r={4} fill={color} stroke="var(--card)" strokeWidth={2} />;
  }
  return WicketDot;
}

export function StatsTab({ matchId, teams }: { matchId: string; teams: TeamRef[] }) {
  const { data, isPending, error, refetch } = useQuery({ queryKey: qk.overs(matchId), queryFn: () => matchesApi.overs(matchId) });
  if (isPending) return <ListSkeleton rows={2} className="h-56" />;
  if (error) return <ErrorState error={error} retry={() => void refetch()} />;
  if (data.every((s) => s.overs.length === 0)) return <EmptyState title="No charts yet" hint="The worm and manhattan build up over by over." />;

  const names = data.map((s) => teams.find((t) => t.key === s.teamKey)?.name ?? `Innings ${s.innings}`);
  const worm = pivot(data, names, "cumulative");
  const manhattan = pivot(data, names, "runs");

  return (
    <div className="space-y-3">
      <Card className="gap-2 p-3">
        <h3 className="text-sm font-semibold">Run worm</h3>
        <div className="h-60">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={worm} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
              <CartesianGrid stroke="var(--border)" vertical={false} />
              <XAxis dataKey="over" {...AXIS} />
              <YAxis {...AXIS} width={48} />
              <Tooltip {...TOOLTIP} labelFormatter={(o) => `After over ${String(o)}`} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              {names.map((n, i) => (
                <Line key={n} type="monotone" dataKey={n} stroke={SERIES[i]} strokeWidth={2} dot={false} activeDot={{ r: 4 }} connectNulls={false} isAnimationActive={false} />
              ))}
            </LineChart>
          </ResponsiveContainer>
        </div>
      </Card>

      <Card className="gap-2 p-3">
        <h3 className="text-sm font-semibold">Manhattan</h3>
        <div className="h-60">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={manhattan} margin={{ top: 14, right: 12, left: -18, bottom: 0 }} barGap={2} barCategoryGap="20%">
              <CartesianGrid stroke="var(--border)" vertical={false} />
              <XAxis dataKey="over" {...AXIS} />
              <YAxis {...AXIS} width={48} />
              <Tooltip {...TOOLTIP} cursor={{ fill: "var(--accent)", opacity: 0.4 }} labelFormatter={(o) => `Over ${String(o)}`} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              {names.map((n, i) => (
                <Bar key={n} dataKey={n} fill={SERIES[i]} radius={[3, 3, 0, 0]} maxBarSize={16} isAnimationActive={false} label={wicketDot(data[i], manhattan, SERIES[i] ?? "")} />
              ))}
            </BarChart>
          </ResponsiveContainer>
        </div>
        <p className="text-xs text-muted-foreground">A dot on a bar marks an over with a wicket.</p>
      </Card>

      <details className="rounded-lg border bg-card px-3 py-2 text-sm">
        <summary className="cursor-pointer font-medium">View as table</summary>
        <table className="tabular mt-2 w-full text-right text-xs">
          <thead className="text-muted-foreground">
            <tr>
              <th scope="col" className="text-left font-medium">Over</th>
              {names.flatMap((n) => [
                <th key={`${n}-r`} scope="col" className="font-medium">{n} runs</th>,
                <th key={`${n}-t`} scope="col" className="font-medium">Total</th>,
                <th key={`${n}-w`} scope="col" className="font-medium">Wkts</th>,
              ])}
            </tr>
          </thead>
          <tbody>
            {worm.map((row) => (
              <tr key={row.over}>
                <th scope="row" className="text-left font-normal">{row.over}</th>
                {data.flatMap((s) => {
                  const o = s.overs.find((x) => x.over === row.over);
                  return [<td key={`${s.innings}r`}>{o?.runs ?? "—"}</td>, <td key={`${s.innings}t`}>{o?.cumulative ?? "—"}</td>, <td key={`${s.innings}w`}>{o?.wickets ?? "—"}</td>];
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </div>
  );
}
