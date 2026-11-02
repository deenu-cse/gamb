import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { Market } from "@/lib/api/types";

export interface SlipSelection {
  key: string; // `${marketId}:${selectionId}`
  marketId: string;
  selectionId: string;
  matchId: string;
  matchTitle: string;
  marketName: string;
  selectionName: string;
  line: string | null;
  /** Latest odds we've seen for this selection (live via sockets). */
  odds: number;
  /** Odds the user agreed to; differs from `odds` after a price move until they accept. */
  acceptedOdds: number;
  marketStatus: Market["status"];
  suspendReason: string | null;
  inPlay: boolean;
}

export type SlipMode = "single" | "acca";

interface SlipState {
  selections: SlipSelection[];
  mode: SlipMode;
  /** Stake inputs as typed (tokens, not units), per selection key; "acca" for the accumulator. */
  stakes: Record<string, string>;
  mobileOpen: boolean;
  toggle: (s: Omit<SlipSelection, "key" | "acceptedOdds">) => void;
  remove: (key: string) => void;
  clear: () => void;
  setStake: (key: string, value: string) => void;
  setMode: (mode: SlipMode) => void;
  setMobileOpen: (open: boolean) => void;
  /** Apply a live market update to any slip selections on it. */
  syncMarket: (m: Pick<Market, "id" | "status" | "suspendReason" | "selections">) => void;
  acceptOddsChanges: () => void;
  /** Record a price the server told us about (ODDS_CHANGED rejection). */
  applyOdds: (marketId: string, selectionId: string, odds: number) => void;
}

export const slipKey = (marketId: string, selectionId: string): string => `${marketId}:${selectionId}`;
export const MAX_SLIP = 10;

export const useBetSlip = create<SlipState>()(
  persist(
    (set) => ({
      selections: [],
      mode: "single",
      stakes: {},
      mobileOpen: false,
      toggle: (s) =>
        set((state) => {
          const key = slipKey(s.marketId, s.selectionId);
          if (state.selections.some((x) => x.key === key)) {
            return { selections: state.selections.filter((x) => x.key !== key) };
          }
          // One selection per market: picking another outcome replaces the previous one.
          const rest = state.selections.filter((x) => x.marketId !== s.marketId);
          if (rest.length >= MAX_SLIP) return state;
          return { selections: [...rest, { ...s, key, acceptedOdds: s.odds }] };
        }),
      remove: (key) => set((state) => ({ selections: state.selections.filter((x) => x.key !== key) })),
      clear: () => set({ selections: [], stakes: {} }),
      setStake: (key, value) => set((state) => ({ stakes: { ...state.stakes, [key]: value } })),
      setMode: (mode) => set({ mode }),
      setMobileOpen: (mobileOpen) => set({ mobileOpen }),
      syncMarket: (m) =>
        set((state) => {
          if (!state.selections.some((x) => x.marketId === m.id)) return state;
          return {
            selections: state.selections.map((x) => {
              if (x.marketId !== m.id) return x;
              const sel = m.selections.find((s) => s.id === x.selectionId);
              return { ...x, odds: sel?.odds ?? x.odds, marketStatus: sel && sel.status !== "ACTIVE" ? "CLOSED" : m.status, suspendReason: m.suspendReason };
            }),
          };
        }),
      acceptOddsChanges: () => set((state) => ({ selections: state.selections.map((x) => ({ ...x, acceptedOdds: x.odds })) })),
      applyOdds: (marketId, selectionId, odds) =>
        set((state) => ({ selections: state.selections.map((x) => (x.marketId === marketId && x.selectionId === selectionId ? { ...x, odds } : x)) })),
    }),
    {
      name: "gamb-betslip",
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => ({ selections: s.selections, mode: s.mode, stakes: s.stakes }),
      // The server renders an empty slip; Providers rehydrates after mount to avoid a hydration mismatch.
      skipHydration: true,
    },
  ),
);

/**
 * Selections the user must re-confirm: the price dropped, or it rose and they don't auto-accept
 * better odds. (A rise with auto-accept on is simply taken by the backend at the higher price.)
 */
export function changedSelections(selections: SlipSelection[], acceptBetterOdds = false): SlipSelection[] {
  return selections.filter((s) => s.odds < s.acceptedOdds || (s.odds > s.acceptedOdds && !acceptBetterOdds));
}

/** Accumulators need 2+ selections from different matches (the backend rejects same-match legs). */
export function accaProblem(selections: SlipSelection[]): string | null {
  if (selections.length < 2) return "Add at least two picks for a combo bet";
  if (new Set(selections.map((s) => s.matchId)).size !== selections.length) return "Combo picks must be from different matches";
  return null;
}
