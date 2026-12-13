"use client";

import { useQueryClient, type InfiniteData } from "@tanstack/react-query";
import { useEffect } from "react";
import type { ApiResponse } from "@/lib/api/client";
import type { Ball, Market, MatchLive } from "@/lib/api/types";
import { qk } from "@/lib/query-keys";
import { liveSocket, subscribeRooms } from "@/lib/socket";
import { useSlip } from "@/stores/slip";

/** Merges a pushed market into the cached list (kept sorted the way the API sorts it). */
export function mergeMarket(list: Market[] | undefined, m: Market): Market[] | undefined {
  if (!list) return list;
  if (m.status === "PENDING") return list;
  const i = list.findIndex((x) => x.id === m.id);
  if (i >= 0) {
    // Out-of-order delivery: never replace a newer version with an older one.
    if ((list[i]?.version ?? -1) > m.version) return list;
    const next = [...list];
    next[i] = m;
    return next;
  }
  return [...list, m].sort((a, b) => a.sortOrder - b.sortOrder);
}

/**
 * Keeps a match page live: joins `match:<id>`, patches the scoreboard, markets and commentary
 * caches from socket events, and refetches the heavier views (scorecard, charts) after deliveries.
 */
export function useLiveMatch(matchId: string): void {
  const qc = useQueryClient();
  useEffect(() => {
    const socket = liveSocket();
    const leave = subscribeRooms([`match:${matchId}`]);
    let refetchTimer: ReturnType<typeof setTimeout> | undefined;
    const refetchHeavy = () => {
      clearTimeout(refetchTimer);
      refetchTimer = setTimeout(() => {
        void qc.invalidateQueries({ queryKey: qk.scorecard(matchId) });
        void qc.invalidateQueries({ queryKey: qk.overs(matchId) });
      }, 1500);
    };

    const onScore = (view: MatchLive) => {
      if (view.id === matchId) qc.setQueryData(qk.match(matchId), view);
    };
    const onMarket = (m: Market) => {
      if (m.matchId !== matchId) return;
      qc.setQueryData<Market[]>(qk.markets(matchId), (list) => mergeMarket(list, m));
      useSlip.getState().syncMarket(m);
    };
    const onBall = (ball: Ball) => {
      qc.setQueryData<InfiniteData<ApiResponse<Ball[]>>>(qk.commentary(matchId), (data) => {
        if (!data?.pages[0]) return data;
        const first = data.pages[0];
        // A ball we already have comes again when the feed fills in its details (e.g. the catcher): replace it.
        const at = data.pages.findIndex((p) => p.data.some((b) => b.id === ball.id));
        if (at >= 0) return { ...data, pages: data.pages.map((p, i) => (i === at ? { ...p, data: p.data.map((b) => (b.id === ball.id ? ball : b)) } : p)) };
        return { ...data, pages: [{ ...first, data: [ball, ...first.data] }, ...data.pages.slice(1)] };
      });
      refetchHeavy();
    };
    const onStale = (p: { matchId: string; stale: boolean }) => {
      if (p.matchId === matchId) qc.setQueryData<MatchLive>(qk.match(matchId), (m) => (m ? { ...m, stale: p.stale } : m));
    };
    const onStatus = () => {
      void qc.invalidateQueries({ queryKey: qk.match(matchId) });
      void qc.invalidateQueries({ queryKey: qk.markets(matchId) });
    };
    // After a reconnect we may have missed events: refetch everything once.
    const onReconnect = () => {
      void qc.invalidateQueries({ queryKey: qk.match(matchId) });
      void qc.invalidateQueries({ queryKey: qk.markets(matchId) });
      void qc.invalidateQueries({ queryKey: qk.commentary(matchId) });
    };

    socket.on("score:update", onScore);
    socket.on("market:update", onMarket);
    socket.on("ball:event", onBall);
    socket.on("match:stale", onStale);
    socket.on("match:status", onStatus);
    socket.io.on("reconnect", onReconnect);
    return () => {
      clearTimeout(refetchTimer);
      socket.off("score:update", onScore);
      socket.off("market:update", onMarket);
      socket.off("ball:event", onBall);
      socket.off("match:stale", onStale);
      socket.off("match:status", onStatus);
      socket.io.off("reconnect", onReconnect);
      leave();
    };
  }, [matchId, qc]);
}

/** Keeps the open slip's market state live (a suspension disables Place Bet) wherever the user is. */
export function useSlipMarketsLive(): void {
  const marketId = useSlip((s) => s.pick?.marketId);
  useEffect(() => {
    if (!marketId) return;
    const socket = liveSocket();
    const leave = subscribeRooms([`market:${marketId}`]);
    const onMarket = (m: Market) => useSlip.getState().syncMarket(m);
    socket.on("market:update", onMarket);
    return () => {
      socket.off("market:update", onMarket);
      leave();
    };
  }, [marketId]);
}
