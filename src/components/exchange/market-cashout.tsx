"use client";

import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { canCashOut } from "@/components/bets/bet-card";
import { CashoutOffer } from "@/components/bets/cashout-dialog";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useMe } from "@/hooks/use-auth";
import { betsApi } from "@/lib/api/endpoints";
import { priceText } from "@/lib/exchange";
import { formatTokens } from "@/lib/format";
import { qk } from "@/lib/query-keys";

/**
 * "Cashout" in a Match Odds header, as exchanges show it: appears once the user holds a back bet
 * on this market and opens a live exit offer for each one. Shares the Open Bets cache.
 */
export function MarketCashout({ marketId }: { marketId: string }) {
  const { data: me } = useMe();
  const [open, setOpen] = useState(false);
  const q = useQuery({ queryKey: qk.bets("open"), queryFn: () => betsApi.list("open"), enabled: Boolean(me), staleTime: 10_000 });
  const bets = (q.data?.data ?? []).filter((b) => canCashOut(b) && b.legs[0]?.marketId === marketId);
  if (bets.length === 0) return null;
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <button type="button" className="btn-gold rounded-md px-2 py-0.5 text-[11px] uppercase tracking-wide">
          Cashout
        </button>
      </DialogTrigger>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>Cash out</DialogTitle>
          <DialogDescription>Close a Match Odds bet now for the tokens on offer. Offers move with the match.</DialogDescription>
        </DialogHeader>
        {open && (
          <ul className="space-y-4">
            {bets.map((b) => (
              <li key={b.id} className="space-y-2 rounded-xl bg-muted/50 p-3">
                <p className="text-sm font-bold">
                  Back {b.legs[0]?.selectionName} · {formatTokens(b.stake)} at {priceText(b.odds)}
                </p>
                <CashoutOffer bet={b} onDone={() => bets.length === 1 && setOpen(false)} />
              </li>
            ))}
          </ul>
        )}
      </DialogContent>
    </Dialog>
  );
}
