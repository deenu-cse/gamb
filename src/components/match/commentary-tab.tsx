"use client";

import { useInfiniteQuery } from "@tanstack/react-query";
import { EmptyState, ErrorState, ListSkeleton } from "@/components/common/states";
import { Button } from "@/components/ui/button";
import { matchesApi } from "@/lib/api/endpoints";
import type { Ball } from "@/lib/api/types";
import { qk } from "@/lib/query-keys";
import { cn } from "@/lib/utils";
import { BallChip } from "./live-panel";

function code(b: Ball): string {
  if (b.wicket) return "W";
  if (b.extras.wides > 0) return "wd";
  if (b.extras.noBalls > 0) return "nb";
  if (b.extras.legByes > 0) return `${b.extras.legByes}lb`;
  if (b.extras.byes > 0) return `${b.extras.byes}b`;
  return b.runsBat === 0 ? "•" : String(b.runsBat);
}

/** Newest first, so live deliveries always land at the top without moving what you're reading below. */
export function CommentaryTab({ matchId }: { matchId: string }) {
  const q = useInfiniteQuery({
    queryKey: qk.commentary(matchId),
    queryFn: ({ pageParam }) => matchesApi.commentary(matchId, pageParam),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last) => last.meta.nextCursor ?? undefined,
  });
  if (q.isPending) return <ListSkeleton rows={5} className="h-12" />;
  if (q.error) return <ErrorState error={q.error} retry={() => void q.refetch()} />;
  const balls = q.data.pages.flatMap((p) => p.data);
  if (balls.length === 0) return <EmptyState title="Nothing here yet" hint="Every ball appears here once play starts." />;
  return (
    <div className="space-y-2">
      <ol className="divide-y rounded-2xl border bg-card" aria-live="polite" aria-relevant="additions">
        {balls.map((b) => (
          <li key={b.id} className={cn("flex gap-3 px-3 py-2 text-sm", b.wicket && "bg-down/10", b.isBoundary && "bg-primary/10")}>
            <span className="tabular w-9 shrink-0 pt-0.5 text-xs text-muted-foreground">{b.label}</span>
            <BallChip code={code(b)} />
            <p className="min-w-0 flex-1">{b.commentary}</p>
            <span className="tabular shrink-0 text-xs text-muted-foreground">
              {b.scoreAfter.runs}/{b.scoreAfter.wickets}
            </span>
          </li>
        ))}
      </ol>
      {q.hasNextPage && (
        <Button variant="outline" size="sm" className="w-full" disabled={q.isFetchingNextPage} onClick={() => void q.fetchNextPage()}>
          {q.isFetchingNextPage ? "Loading…" : "Older balls"}
        </Button>
      )}
    </div>
  );
}
