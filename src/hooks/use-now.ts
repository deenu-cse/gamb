"use client";

import { useCallback, useSyncExternalStore } from "react";

/**
 * Current time, ticking every `intervalMs` (for countdowns). null on the server and during
 * hydration, so server and client markup always match.
 */
export function useNow(intervalMs = 1000): number | null {
  const subscribe = useCallback(
    (onTick: () => void) => {
      const t = setInterval(onTick, intervalMs);
      return () => clearInterval(t);
    },
    [intervalMs],
  );
  // Bucketed so the snapshot stays referentially stable between ticks.
  const snapshot = useCallback(() => Math.floor(Date.now() / intervalMs) * intervalMs, [intervalMs]);
  return useSyncExternalStore(subscribe, snapshot, () => null);
}
