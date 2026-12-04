"use client";

import { useInfiniteQuery } from "@tanstack/react-query";
import { matchesApi } from "@/lib/api/endpoints";
import { qk } from "@/lib/query-keys";

/** Ball-by-ball, newest first, paged. One cache shared by the score panel and the commentary tab, kept live by useLiveMatch. */
export function useCommentary(matchId: string, enabled = true) {
  return useInfiniteQuery({
    queryKey: qk.commentary(matchId),
    queryFn: ({ pageParam }) => matchesApi.commentary(matchId, pageParam),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last) => last.meta.nextCursor ?? undefined,
    enabled,
  });
}
