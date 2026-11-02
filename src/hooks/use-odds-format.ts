"use client";

import { useCallback } from "react";
import { formatOdds } from "@/lib/format";
import { useMe } from "./use-auth";

/** Formats ×100 odds the way this user prefers (decimal for visitors). */
export function useOddsFormat(): (odds: number) => string {
  const { data: me } = useMe();
  const format = me?.preferences.oddsFormat ?? "decimal";
  return useCallback((odds: number) => formatOdds(odds, format), [format]);
}
