"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useNow } from "@/hooks/use-now";
import { useOddsFormat } from "@/hooks/use-odds-format";
import { errorMessage } from "@/lib/api/client";
import { betsApi } from "@/lib/api/endpoints";
import type { Bet } from "@/lib/api/types";
import { formatTokens } from "@/lib/format";
import { qk } from "@/lib/query-keys";

/** A live exit offer for one open bet, refreshed while on screen, with a button to take it. */
export function CashoutOffer({ bet, onDone }: { bet: Bet; onDone: () => void }) {
  const qc = useQueryClient();
  const fmt = useOddsFormat();
  const now = useNow(500);
  const quote = useQuery({
    queryKey: ["cashout-quote", bet.id],
    queryFn: () => betsApi.quote(bet.id),
    // Quotes last 10 s; keep a fresh one on screen while the dialog is open.
    refetchInterval: 8_000,
    gcTime: 0,
    retry: false,
  });
  const cashout = useMutation({
    mutationFn: (token: string) => betsApi.cashout(bet.id, token),
    onSuccess: (b) => {
      toast.success("Bet closed", { description: `${formatTokens(b.payout)} tokens added to your wallet` });
      void qc.invalidateQueries({ queryKey: qk.betsAll });
      void qc.invalidateQueries({ queryKey: qk.wallet });
      onDone();
    },
    onError: (err) => {
      toast.error("Could not exit the bet", { description: errorMessage(err) });
      void quote.refetch();
    },
  });

  if (quote.error) return <p className="py-4 text-sm text-muted-foreground">{errorMessage(quote.error)}</p>;
  if (!quote.data) return <Loader2 className="mx-auto my-6 size-6 animate-spin text-primary" aria-label="Getting an offer" />;
  const q = quote.data;
  const secs = now === null ? 10 : Math.max(0, Math.ceil((new Date(q.expiresAt).getTime() - now) / 1000));
  const profit = q.amount - q.stake;
  return (
    <>
      <div className="tabular space-y-1 text-sm">
        <p className="text-center text-3xl font-bold text-primary">{formatTokens(q.amount)}</p>
        <p className="text-center text-xs text-muted-foreground">tokens now · {formatTokens(profit, { sign: true })} compared with your bet</p>
        <dl className="mt-3 grid grid-cols-2 gap-1 text-xs text-muted-foreground">
          <dt>Price you took</dt>
          <dd className="text-right">{fmt(q.placedOdds)}</dd>
          <dt>Price now</dt>
          <dd className="text-right">{fmt(q.currentOdds)}</dd>
          <dt>If you stay and win</dt>
          <dd className="text-right">{formatTokens(bet.potentialReturn)}</dd>
        </dl>
      </div>
      <DialogFooter>
        <Button className="w-full" disabled={secs === 0 || cashout.isPending || quote.isFetching} onClick={() => cashout.mutate(q.quoteToken)}>
          {cashout.isPending ? "Closing your bet…" : secs === 0 ? "Getting a new offer…" : `Take this offer (${secs}s)`}
        </Button>
      </DialogFooter>
    </>
  );
}

export function CashoutButton({ bet }: { bet: Bet }) {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant="gold">
          Exit early
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>Exit this bet now?</DialogTitle>
          <DialogDescription>Take these tokens now and the bet ends. The offer changes with the match.</DialogDescription>
        </DialogHeader>
        {open && <CashoutOffer bet={bet} onDone={() => setOpen(false)} />}
      </DialogContent>
    </Dialog>
  );
}
