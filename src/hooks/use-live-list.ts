"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import type { Market, MatchLive, MatchSummary } from "@/lib/api/types";
import { qk } from "@/lib/query-keys";
import { liveSocket, subscribeRooms } from "@/lib/socket";
import { useBetSlip } from "@/stores/betslip";

/** Keeps the home page lists live: scores on tiles and prices on featured markets. */
export function useLiveList(matchIds: string[]): void {
  const qc = useQueryClient();
  const ids = [...new Set(matchIds)].sort().join(",");
  useEffect(() => {
    if (!ids) return;
    const socket = liveSocket();
    const leave = subscribeRooms(ids.split(",").map((id) => `match:${id}`));
    const onScore = (view: MatchLive) => {
      qc.setQueryData<MatchSummary[]>(qk.matches("live"), (list) => list?.map((m) => (m.id === view.id ? { ...m, ...view } : m)));
      qc.setQueryData<Array<{ match: MatchSummary; market: Market }>>(qk.featured, (list) => list?.map((f) => (f.match.id === view.id ? { ...f, match: { ...f.match, ...view } } : f)));
    };
    const onMarket = (m: Market) => {
      qc.setQueryData<Array<{ match: MatchSummary; market: Market }>>(qk.featured, (list) => list?.map((f) => (f.market.id === m.id && f.market.version <= m.version ? { ...f, market: m } : f)));
      useBetSlip.getState().syncMarket(m);
    };
    const onStatus = () => {
      void qc.invalidateQueries({ queryKey: ["matches"] });
      void qc.invalidateQueries({ queryKey: qk.featured });
    };
    socket.on("score:update", onScore);
    socket.on("market:update", onMarket);
    socket.on("match:status", onStatus);
    return () => {
      socket.off("score:update", onScore);
      socket.off("market:update", onMarket);
      socket.off("match:status", onStatus);
      leave();
    };
  }, [ids, qc]);
}
