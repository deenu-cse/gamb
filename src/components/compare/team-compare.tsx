"use client";

import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { EmptyState, ErrorState, ListSkeleton } from "@/components/common/states";
import { Card } from "@/components/ui/card";
import { compareApi, matchesApi } from "@/lib/api/endpoints";
import type { CompareSide } from "@/lib/api/types";
import { cn } from "@/lib/utils";
import { SearchPicker, type PickerItem } from "./search-picker";

const searchTeams = async (q: string): Promise<PickerItem[]> => (await matchesApi.teams(q)).map((t) => ({ id: t.key, label: t.name, hint: t.shortName }));

function Form({ outcomes }: { outcomes: CompareSide["recentForm"] }) {
  if (outcomes.length === 0) return <p className="text-xs text-muted-foreground">No completed matches yet.</p>;
  return (
    <div className="flex flex-wrap gap-1" aria-label={`Recent form: ${outcomes.join(", ")}`}>
      {outcomes.map((o, i) => (
        <span key={`${i}-${o}`} className={cn("grid size-6 place-items-center rounded text-[11px] font-bold", o === "W" && "bg-up/20 text-up", o === "L" && "bg-down/20 text-down", (o === "T" || o === "NR") && "bg-muted text-muted-foreground")}>
          {o}
        </span>
      ))}
    </div>
  );
}

function Side({ side }: { side: CompareSide }) {
  return (
    <Card className="gap-2 p-3">
      <h3 className="truncate text-sm font-semibold">{side.name}</h3>
      <div>
        <p className="mb-1 text-xs text-muted-foreground">Recent form (latest first)</p>
        <Form outcomes={side.recentForm} />
      </div>
      <dl className="tabular grid grid-cols-2 gap-x-3 gap-y-0.5 text-sm">
        <dt className="text-muted-foreground">Avg. score</dt>
        <dd className="text-right font-medium">{side.batting.averageScore ?? "—"}</dd>
        <dt className="text-muted-foreground">Highest</dt>
        <dd className="text-right font-medium">{side.batting.highest ?? "—"}</dd>
        <dt className="text-muted-foreground">Innings</dt>
        <dd className="text-right font-medium">{side.batting.inningsPlayed}</dd>
      </dl>
    </Card>
  );
}

export function TeamCompareView() {
  const [a, setA] = useState<PickerItem | null>(null);
  const [b, setB] = useState<PickerItem | null>(null);
  const ready = a && b && a.id !== b.id;
  const { data, isFetching, error, refetch } = useQuery({ queryKey: ["compare-teams", a?.id, b?.id], queryFn: () => compareApi.teams(a?.id ?? "", b?.id ?? ""), enabled: Boolean(ready) });
  return (
    <div className="space-y-3 pt-2">
      <div className="grid gap-3 sm:grid-cols-2">
        <SearchPicker id="team-a" label="Team A" value={a} onChange={setA} search={searchTeams} />
        <SearchPicker id="team-b" label="Team B" value={b} onChange={setB} search={searchTeams} />
      </div>
      {!ready ? (
        <EmptyState title="Pick two teams" hint="Search by name to see their head-to-head and recent form." />
      ) : isFetching && !data ? (
        <ListSkeleton rows={2} className="h-32" />
      ) : error ? (
        <ErrorState error={error} retry={() => void refetch()} />
      ) : data ? (
        <>
          <Card className="tabular flex-row items-center justify-around p-3 text-center">
            <div>
              <p className="text-2xl font-bold">{data.headToHead.aWins}</p>
              <p className="text-xs text-muted-foreground">{data.a.name}</p>
            </div>
            <div>
              <p className="text-sm font-medium">{data.headToHead.played} played</p>
              {data.headToHead.other > 0 && <p className="text-xs text-muted-foreground">{data.headToHead.other} no result</p>}
            </div>
            <div>
              <p className="text-2xl font-bold">{data.headToHead.bWins}</p>
              <p className="text-xs text-muted-foreground">{data.b.name}</p>
            </div>
          </Card>
          <div className="grid gap-3 sm:grid-cols-2">
            <Side side={data.a} />
            <Side side={data.b} />
          </div>
        </>
      ) : null}
    </div>
  );
}
