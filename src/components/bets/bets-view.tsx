"use client";

import { useInfiniteQuery } from "@tanstack/react-query";
import { Receipt } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { EmptyState, ErrorState, ListSkeleton, PageTitle } from "@/components/common/states";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { betsApi } from "@/lib/api/endpoints";
import { qk } from "@/lib/query-keys";
import { BetCard } from "./bet-card";

type Bucket = "open" | "settled" | "all";

export function BetsView() {
  const [bucket, setBucket] = useState<Bucket>("open");
  const q = useInfiniteQuery({
    queryKey: qk.bets(`list:${bucket}`),
    queryFn: ({ pageParam }) => betsApi.list(bucket, pageParam),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last) => last.meta.nextCursor ?? undefined,
  });
  const bets = q.data?.pages.flatMap((p) => p.data) ?? [];

  return (
    <div>
      <PageTitle>My bets</PageTitle>
      <Tabs value={bucket} onValueChange={(v) => setBucket(v as Bucket)} className="mb-3">
        <TabsList>
          <TabsTrigger value="open">Running</TabsTrigger>
          <TabsTrigger value="settled">Finished</TabsTrigger>
          <TabsTrigger value="all">All</TabsTrigger>
        </TabsList>
      </Tabs>
      {q.isPending ? (
        <ListSkeleton rows={3} className="h-32" />
      ) : q.error ? (
        <ErrorState error={q.error} retry={() => void q.refetch()} />
      ) : bets.length === 0 ? (
        <EmptyState
          icon={Receipt}
          title={bucket === "open" ? "No running bets" : "No bets here yet"}
          hint="Pick an answer on any match to get started."
          action={
            <Button asChild size="sm">
              <Link href="/">See matches</Link>
            </Button>
          }
        />
      ) : (
        <div className="space-y-2">
          {bets.map((b) => (
            <BetCard key={b.id} bet={b} />
          ))}
          {q.hasNextPage && (
            <Button variant="outline" size="sm" className="w-full" disabled={q.isFetchingNextPage} onClick={() => void q.fetchNextPage()}>
              {q.isFetchingNextPage ? "Loading…" : "Load more"}
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
