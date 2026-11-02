"use client";

import { Lock } from "lucide-react";
import { motion } from "motion/react";
import { useEffect, useState } from "react";
import { useOddsFormat } from "@/hooks/use-odds-format";
import type { Market, Selection } from "@/lib/api/types";
import { marketQuestion, optionLabel } from "@/lib/market-copy";
import { cn } from "@/lib/utils";
import { slipKey, useBetSlip } from "@/stores/betslip";

type Flash = "up" | "down" | null;

/** Which way the price just moved; clears itself after a moment. */
export function usePriceFlash(odds: number, holdMs = 1500): Flash {
  const [previous, setPrevious] = useState(odds);
  const [flash, setFlash] = useState<Flash>(null);
  if (odds !== previous) {
    setPrevious(odds);
    setFlash(odds > previous ? "up" : "down");
  }
  useEffect(() => {
    if (!flash) return;
    const t = setTimeout(() => setFlash(null), holdMs);
    return () => clearTimeout(t);
  }, [flash, odds, holdMs]);
  return flash;
}

export interface OddsButtonProps {
  market: Market;
  selection: Selection;
  matchTitle: string;
  /** Shown above the price, e.g. a team name. Omit for compact grids. */
  label?: string;
  className?: string;
}

export function OddsButton({ market, selection, matchTitle, label, className }: OddsButtonProps) {
  const fmt = useOddsFormat();
  const key = slipKey(market.id, selection.id);
  const selected = useBetSlip((s) => s.selections.some((x) => x.key === key));
  const toggle = useBetSlip((s) => s.toggle);
  const flash = usePriceFlash(selection.odds);

  const open = market.status === "OPEN" && selection.status === "ACTIVE";
  const state = open ? "open" : market.status === "SUSPENDED" ? "suspended" : "closed";
  const name = label ?? selection.name;

  return (
    <button
      type="button"
      disabled={!open}
      aria-pressed={selected}
      aria-label={open ? `${name} at ${fmt(selection.odds)}${selected ? ", in your picks" : ""}` : `${name}, ${state}`}
      data-state={state}
      data-flash={flash ?? undefined}
      onClick={() =>
        toggle({
          marketId: market.id,
          selectionId: selection.id,
          matchId: market.matchId,
          matchTitle,
          // The slip stores plain wording, so the line already sits inside the answer.
          marketName: marketQuestion(market),
          selectionName: optionLabel(market, selection.name),
          line: null,
          odds: selection.odds,
          marketStatus: market.status,
          suspendReason: market.suspendReason,
          inPlay: market.inPlay,
        })
      }
      className={cn(
        "relative flex min-h-14 min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-xl bg-odds px-2 py-1.5 shadow-[inset_0_1px_0_rgb(255_255_255/16%),0_2px_0_rgb(0_0_0/30%)] transition-colors duration-300",
        open && "hover:bg-odds-hover",
        selected && "btn-gold",
        !open && "cursor-not-allowed opacity-55",
        // A locked button shows no price, so a colour flash on it would mean nothing.
        open && flash === "up" && !selected && "bg-up/30 ring-2 ring-up/70",
        open && flash === "down" && !selected && "bg-down/30 ring-2 ring-down/70",
        className,
      )}
    >
      {label && <span className={cn("max-w-full truncate text-xs font-bold leading-tight", selected ? "text-[#2e1600]" : "text-foreground")}>{label}</span>}
      {open ? (
        <motion.span key={selection.odds} initial={flash ? { y: flash === "up" ? 5 : -5, opacity: 0.4 } : false} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.2 }} className={cn("font-display tabular text-lg font-extrabold leading-none", selected ? "text-[#2e1600]" : "text-primary")}>
          {fmt(selection.odds)}
        </motion.span>
      ) : (
        <Lock className="size-4" aria-hidden />
      )}
    </button>
  );
}
