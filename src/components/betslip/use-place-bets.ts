"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRef } from "react";
import { toast } from "sonner";
import { ApiError, errorMessage } from "@/lib/api/client";
import { betsApi, type PlaceBetBody } from "@/lib/api/endpoints";
import type { Bet } from "@/lib/api/types";
import { parseTokens } from "@/lib/format";
import { qk } from "@/lib/query-keys";
import { useBetSlip, type SlipSelection } from "@/stores/betslip";

interface Slip {
  label: string;
  body: Omit<PlaceBetBody, "idempotencyKey">;
  /** Selections to drop from the slip once this bet is placed. */
  keys: string[];
}

function toLeg(s: SlipSelection) {
  return { marketId: s.marketId, selectionId: s.selectionId, odds: s.acceptedOdds };
}

export function buildSlips(selections: SlipSelection[], stakes: Record<string, string>, mode: "single" | "acca"): Slip[] {
  if (mode === "acca") {
    const stake = parseTokens(stakes.acca ?? "");
    return stake ? [{ label: `Combo of ${selections.length} picks`, body: { legs: selections.map(toLeg), stake }, keys: selections.map((s) => s.key) }] : [];
  }
  return selections.flatMap((s) => {
    const stake = parseTokens(stakes[s.key] ?? "");
    return stake ? [{ label: s.selectionName, body: { legs: [toLeg(s)], stake }, keys: [s.key] }] : [];
  });
}

/**
 * Places every bet on the slip. Each attempt keeps one idempotency key per slip contents, so a
 * retry after a lost response can never place a second bet.
 */
export function usePlaceBets() {
  const qc = useQueryClient();
  const keys = useRef(new Map<string, string>());

  return useMutation({
    mutationFn: async (slips: Slip[]) => {
      const placed: Bet[] = [];
      for (const slip of slips) {
        const signature = JSON.stringify(slip.body);
        const idempotencyKey = keys.current.get(signature) ?? crypto.randomUUID();
        keys.current.set(signature, idempotencyKey);
        try {
          const bet = await betsApi.place({ ...slip.body, idempotencyKey });
          keys.current.delete(signature);
          placed.push(bet);
          const { remove } = useBetSlip.getState();
          slip.keys.forEach(remove);
          if (bet.status === "PENDING_DELAY") toast.info("Bet placed", { description: `${slip.label}: we confirm it in a few seconds…` });
          else toast.success("Bet accepted", { description: slip.label });
        } catch (err) {
          // Only a network failure may have reached the server; anything else is final for this key.
          if (!(err instanceof ApiError && err.code === "NETWORK_ERROR")) keys.current.delete(signature);
          if (err instanceof ApiError && err.code === "ODDS_CHANGED") {
            const legs = (err.details as { legs?: Array<{ marketId: string; selectionId: string; current: number }> } | undefined)?.legs ?? [];
            const { applyOdds } = useBetSlip.getState();
            legs.forEach((l) => applyOdds(l.marketId, l.selectionId, l.current));
            toast.warning("Price changed", { description: "Check the new price and place your bet again." });
          } else {
            toast.error(`${slip.label}: not placed`, { description: errorMessage(err) });
          }
        }
      }
      return placed;
    },
    onSettled: () => {
      void qc.invalidateQueries({ queryKey: qk.betsAll });
      void qc.invalidateQueries({ queryKey: qk.wallet });
    },
  });
}
