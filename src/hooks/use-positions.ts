"use client";

import { useQuery } from "@tanstack/react-query";
import { useMe } from "@/hooks/use-auth";
import { betsApi } from "@/lib/api/endpoints";
import { qk } from "@/lib/query-keys";

/** The signed-in user's book on a match. Refreshed whenever one of their bets changes (useUserRealtime). */
export function usePositions(matchId: string) {
  const { data: me } = useMe();
  return useQuery({ queryKey: qk.positions(matchId), queryFn: () => betsApi.positions(matchId), enabled: Boolean(me), staleTime: 15_000 });
}
