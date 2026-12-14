import { create } from "zustand";
import type { Market } from "@/lib/api/types";
import type { BetSide } from "@/lib/exchange";

/** A slip closes itself after this long, so a price can't be placed long after it was clicked. */
export const SLIP_SECONDS = 10;

export interface SlipPick {
  marketId: string;
  selectionId: string;
  matchId: string;
  matchTitle: string;
  /** "Match Odds", "Bookmaker", "6 Over Runs QAT", or a plain question. */
  marketLabel: string;
  /** "India", or "Yes 68" / "No 68" for a session. */
  selectionName: string;
  side: BetSide;
  /**
   * Session picks are back bets on Yes or No; they show a run and a rate instead of odds, and send
   * the x.5 line behind the run so the bet is struck exactly there (session runs move every ball).
   */
  fancy: { run: number; yes: boolean; lineX10: number } | null;
  /** Bookmaker prices are shown as a rate (odds − 100), like its table. */
  asRate?: boolean;
  odds: number;
  minStake: number;
  maxStake: number;
  marketStatus: Market["status"];
  suspendReason: string | null;
  openedAt: number;
}

interface SlipState {
  pick: SlipPick | null;
  /** As typed, in tokens. */
  stake: string;
  open: (p: Omit<SlipPick, "openedAt">) => void;
  setOdds: (odds: number) => void;
  setStake: (stake: string) => void;
  clear: () => void;
  /** Applies a live market update to the open pick. */
  syncMarket: (m: Pick<Market, "id" | "status" | "suspendReason">) => void;
}

const samePick = (a: SlipPick | null, b: Omit<SlipPick, "openedAt">) => a?.marketId === b.marketId && a.selectionId === b.selectionId && a.side === b.side;

/** The exchange slip holds one pick at a time, like the price you just clicked. */
export const useSlip = create<SlipState>()((set) => ({
  pick: null,
  stake: "",
  open: (p) => set((s) => ({ pick: { ...p, openedAt: Date.now() }, stake: samePick(s.pick, p) ? s.stake : "" })),
  setOdds: (odds) => set((s) => (s.pick ? { pick: { ...s.pick, odds } } : s)),
  setStake: (stake) => set({ stake }),
  clear: () => set({ pick: null, stake: "" }),
  syncMarket: (m) => set((s) => (s.pick?.marketId === m.id ? { pick: { ...s.pick, marketStatus: m.status, suspendReason: m.suspendReason } } : s)),
}));
