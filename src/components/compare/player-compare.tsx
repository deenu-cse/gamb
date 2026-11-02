"use client";

import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Legend, PolarAngleAxis, PolarGrid, Radar, RadarChart, ResponsiveContainer, Tooltip } from "recharts";
import { EmptyState, ErrorState, ListSkeleton } from "@/components/common/states";
import { Card } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { compareApi, matchesApi } from "@/lib/api/endpoints";
import type { PlayerCompare, PlayerCompareSide } from "@/lib/api/types";
import { SearchPicker, type PickerItem } from "./search-picker";

const searchPlayers = async (q: string): Promise<PickerItem[]> => (await matchesApi.players(q)).map((p) => ({ id: p.id, label: p.name, hint: p.country }));

const AXES: Array<{ key: keyof PlayerCompareSide["radar"]; label: string }> = [
  { key: "battingAverage", label: "Average" },
  { key: "strikeRate", label: "Strike rate" },
  { key: "boundaryRate", label: "Boundaries" },
  { key: "economy", label: "Economy" },
  { key: "wicketsPerMatch", label: "Wickets" },
  { key: "bowlingStrikeRate", label: "Bowling SR" },
];

function n(v: number | undefined, div = 1): string {
  return v === undefined ? "—" : div === 1 ? String(v) : (v / div).toFixed(2);
}

function Table({ data }: { data: PlayerCompare }) {
  const f = data.format;
  const rows = (side: PlayerCompareSide) => {
    const bat = side.player.stats?.batting[f];
    const bowl = side.player.stats?.bowling[f];
    return [n(bat?.matches), n(bat?.runs), n(bat?.average100, 100), n(bat?.strikeRate100, 100), n(bat?.highScore), n(bowl?.wickets), n(bowl?.economy100, 100), n(bowl?.average100, 100)];
  };
  const labels = ["Matches", "Runs", "Batting avg", "Strike rate", "High score", "Wickets", "Economy", "Bowling avg"];
  const [a, b] = [rows(data.a), rows(data.b)];
  return (
    <table className="tabular w-full text-sm">
      <thead className="text-xs text-muted-foreground">
        <tr>
          <th scope="col" className="text-left font-medium">{f}</th>
          <th scope="col" className="max-w-24 truncate text-right font-medium">{data.a.player.name}</th>
          <th scope="col" className="max-w-24 truncate text-right font-medium">{data.b.player.name}</th>
        </tr>
      </thead>
      <tbody>
        {labels.map((l, i) => (
          <tr key={l} className="border-t">
            <th scope="row" className="py-1 text-left font-normal text-muted-foreground">{l}</th>
            <td className="py-1 text-right">{a[i]}</td>
            <td className="py-1 text-right">{b[i]}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function PlayerCompareView() {
  const [a, setA] = useState<PickerItem | null>(null);
  const [b, setB] = useState<PickerItem | null>(null);
  const [format, setFormat] = useState<PlayerCompare["format"]>("T20");
  const ready = a && b && a.id !== b.id;
  const { data, isFetching, error, refetch } = useQuery({ queryKey: ["compare-players", a?.id, b?.id, format], queryFn: () => compareApi.players(a?.id ?? "", b?.id ?? "", format), enabled: Boolean(ready) });
  const radar = data ? AXES.map((ax) => ({ axis: ax.label, [data.a.player.name]: data.a.radar[ax.key], [data.b.player.name]: data.b.radar[ax.key] })) : [];
  return (
    <div className="space-y-3 pt-2">
      <div className="grid gap-3 sm:grid-cols-2">
        <SearchPicker id="player-a" label="Player A" value={a} onChange={setA} search={searchPlayers} />
        <SearchPicker id="player-b" label="Player B" value={b} onChange={setB} search={searchPlayers} />
      </div>
      <Tabs value={format} onValueChange={(v) => setFormat(v as PlayerCompare["format"])}>
        <TabsList>
          <TabsTrigger value="T20">T20</TabsTrigger>
          <TabsTrigger value="ODI">ODI</TabsTrigger>
          <TabsTrigger value="TEST">Test</TabsTrigger>
        </TabsList>
      </Tabs>
      {!ready ? (
        <EmptyState title="Pick two players" hint="Search by name to compare their career numbers." />
      ) : isFetching && !data ? (
        <ListSkeleton rows={2} className="h-40" />
      ) : error ? (
        <ErrorState error={error} retry={() => void refetch()} />
      ) : data ? (
        <div className="grid gap-3 md:grid-cols-2">
          <Card className="gap-1 p-3">
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart data={radar} outerRadius="72%">
                  <PolarGrid stroke="var(--border)" />
                  <PolarAngleAxis dataKey="axis" tick={{ fill: "var(--muted-foreground)", fontSize: 11 }} />
                  <Radar dataKey={data.a.player.name} stroke="var(--chart-1)" fill="var(--chart-1)" fillOpacity={0.12} strokeWidth={2} isAnimationActive={false} />
                  <Radar dataKey={data.b.player.name} stroke="var(--chart-2)" fill="var(--chart-2)" fillOpacity={0.12} strokeWidth={2} isAnimationActive={false} />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Tooltip contentStyle={{ background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 8, fontSize: 12 }} />
                </RadarChart>
              </ResponsiveContainer>
            </div>
            <p className="text-xs text-muted-foreground">Each axis is scored 0–100 against a fixed reference, so bigger is better.</p>
          </Card>
          <Card className="p-3">
            <Table data={data} />
          </Card>
        </div>
      ) : null}
    </div>
  );
}
