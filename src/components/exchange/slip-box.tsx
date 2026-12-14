"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Loader2, Minus, Plus } from "lucide-react";
import Link from "next/link";
import { useEffect, useId, useRef } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useMe } from "@/hooks/use-auth";
import { useNow } from "@/hooks/use-now";
import { useWallet } from "@/hooks/use-wallet";
import { ApiError, errorMessage } from "@/lib/api/client";
import { betsApi } from "@/lib/api/endpoints";
import { compactAmount, liabilityFor, noRateOf, priceText, profitFor, rateOf, stepOdds } from "@/lib/exchange";
import { formatTokens, parseTokens, SUSPEND_LABEL } from "@/lib/format";
import { qk } from "@/lib/query-keys";
import { cn } from "@/lib/utils";
import { SLIP_SECONDS, useSlip } from "@/stores/slip";

/** Shown to visitors; signed-in users get their own presets from Stake Settings. Tokens. */
const VISITOR_STAKES = [100, 200, 300, 500, 1000, 2000];

/**
 * The exchange bet slip: one pick, an odds stepper (sessions show their run and rate instead),
 * a stake box with quick stakes, and Place Bet showing what the bet can win or lose. It closes
 * itself after SLIP_SECONDS so an old price can't be placed.
 */
export function SlipBox() {
  const { pick, stake, setStake, setOdds, clear } = useSlip();
  const { data: me } = useMe();
  const { data: wallet } = useWallet(Boolean(me));
  const qc = useQueryClient();
  const now = useNow(250);
  // One idempotency key per exact slip, so a retry after a lost response can't place twice.
  const keyRef = useRef<{ sig: string; key: string } | null>(null);
  // The slip renders twice (side panel and phone sheet), so a fixed id would label the hidden copy.
  const stakeId = useId();

  const units = parseTokens(stake);
  const remaining = pick && now !== null ? Math.max(0, Math.ceil((pick.openedAt + SLIP_SECONDS * 1000 - now) / 1000)) : SLIP_SECONDS;

  const place = useMutation({
    mutationFn: async () => {
      if (!pick || !units) throw new Error("Enter a stake");
      const line = pick.fancy?.lineX10;
      const sig = JSON.stringify([pick.marketId, pick.selectionId, pick.side, pick.odds, line ?? null, units]);
      if (keyRef.current?.sig !== sig) keyRef.current = { sig, key: crypto.randomUUID() };
      // A session bet carries the run on screen: its lines move every ball.
      const leg = { marketId: pick.marketId, selectionId: pick.selectionId, odds: pick.odds, ...(line === undefined ? {} : { lineX10: line }) };
      return betsApi.place({ legs: [leg], stake: units, side: pick.side, idempotencyKey: keyRef.current.key, acceptBetterOdds: true });
    },
    onSuccess: (bet) => {
      keyRef.current = null;
      const fancy = pick?.fancy;
      clear();
      const title = bet.status === "PENDING_DELAY" ? "Bet placed, confirming…" : "Bet placed";
      if (fancy) {
        toast.success(title, { description: `${fancy.yes ? "Yes" : "No"} ${fancy.run} at rate ${fancy.yes ? rateOf(bet.odds) : noRateOf(bet.odds)}` });
        return;
      }
      const price = pick?.asRate ? `rate ${rateOf(bet.odds)}` : priceText(bet.odds);
      toast.success(title, { description: `${bet.side === "LAY" ? "Lay" : "Back"} ${bet.legs[0]?.selectionName ?? ""} at ${price}` });
    },
    onError: (err) => {
      if (!(err instanceof ApiError && err.code === "NETWORK_ERROR")) keyRef.current = null;
      if (err instanceof ApiError && err.code === "ODDS_CHANGED" && pick?.fancy) {
        toast.error("Run changed", { description: "The session moved on. Click the new run to bet again." });
        return;
      }
      toast.error(err instanceof ApiError && err.code === "ODDS_CHANGED" ? "Price changed" : "Bet not placed", { description: errorMessage(err) });
    },
    onSettled: () => {
      void qc.invalidateQueries({ queryKey: qk.wallet });
      void qc.invalidateQueries({ queryKey: qk.betsAll });
      void qc.invalidateQueries({ queryKey: qk.positionsAll });
    },
  });

  useEffect(() => {
    if (pick && remaining === 0 && !place.isPending) {
      clear();
      toast("Bet slip expired", { description: "Click the price again to place it at today's odds." });
    }
  }, [pick, remaining, place.isPending, clear]);

  if (!pick) return <p className="px-2 py-6 text-center text-sm text-muted-foreground">Click on any price to place a bet.</p>;

  const blue = pick.fancy ? pick.fancy.yes : pick.side === "BACK";
  const profit = units ? profitFor(pick.side, units, pick.odds) : 0;
  const risk = units ? liabilityFor(pick.side, units, pick.odds) : 0;
  const tooSmall = units !== null && units < pick.minStake;
  const tooBig = units !== null && units > pick.maxStake;
  const tooMuch = wallet !== undefined && risk > wallet.available;
  const paused = pick.marketStatus !== "OPEN";
  const add = (tokens: number) => setStake(String(((units ?? 0) + tokens * 100) / 100));
  // The first six presets fit the slip; all ten are editable in Stake Settings.
  const quick = me ? me.preferences.stakePresets.slice(0, 6).map((u) => u / 100) : VISITOR_STAKES;

  return (
    <div className={cn("space-y-2.5 rounded-xl p-2.5 text-[#141414]", blue ? "bg-back-soft dark:bg-back/25" : "bg-lay-soft dark:bg-lay/25")}>
      <div className="flex items-start justify-between gap-2 text-foreground">
        <div className="min-w-0">
          <p className="truncate text-sm font-extrabold">
            <span className={cn("mr-1.5 rounded px-1.5 py-0.5 text-[10px] font-extrabold text-[#141414]", blue ? "bg-back" : "bg-lay")}>{pick.fancy ? (pick.fancy.yes ? "YES" : "NO") : pick.side}</span>
            {pick.selectionName}
          </p>
          <p className="truncate text-[11px] font-semibold text-muted-foreground">
            {pick.marketLabel} · {pick.matchTitle}
          </p>
        </div>
        <span className="tabular shrink-0 rounded-full bg-background/70 px-2 py-0.5 text-xs font-bold" aria-label={`${remaining} seconds left`}>
          {remaining}s
        </span>
      </div>

      <div className="grid grid-cols-2 gap-2 text-foreground">
        {pick.fancy ? (
          <div className="rounded-md bg-background/70 px-2 py-1.5 text-center">
            <p className="text-[10px] font-bold uppercase text-muted-foreground">Run / Rate</p>
            <p className="tabular text-sm font-extrabold">
              {pick.fancy.run} / {pick.fancy.yes ? rateOf(pick.odds) : noRateOf(pick.odds)}
            </p>
          </div>
        ) : (
          <div className="flex items-center overflow-hidden rounded-md bg-background/70">
            <button type="button" aria-label="Lower odds" onClick={() => setOdds(stepOdds(pick.odds, -1))} className="grid h-10 w-9 place-items-center bg-down/80 text-white">
              <Minus className="size-4" aria-hidden />
            </button>
            <span className="tabular flex-1 text-center text-sm font-extrabold" aria-label={pick.asRate ? "Rate" : "Odds"}>{pick.asRate ? rateOf(pick.odds) : priceText(pick.odds)}</span>
            <button type="button" aria-label="Raise odds" onClick={() => setOdds(stepOdds(pick.odds, 1))} className="grid h-10 w-9 place-items-center bg-up/80 text-white">
              <Plus className="size-4" aria-hidden />
            </button>
          </div>
        )}
        <label className="sr-only" htmlFor={stakeId}>Stake</label>
        <input
          id={stakeId}
          inputMode="decimal"
          autoComplete="off"
          value={stake}
          onChange={(e) => setStake(e.target.value)}
          placeholder={`Max bet: ${compactAmount(pick.maxStake)}`}
          aria-invalid={stake !== "" && units === null}
          className="tabular h-10 w-full min-w-0 rounded-md bg-background/90 px-2 text-right text-sm font-bold text-foreground outline-none ring-primary focus-visible:ring-2"
        />
      </div>

      <div className="grid grid-cols-3 gap-1.5">
        {quick.map((q) => (
          <button key={q} type="button" onClick={() => add(q)} className="tabular rounded-md bg-background/80 py-1.5 text-xs font-bold text-foreground hover:bg-background">
            +{q}
          </button>
        ))}
      </div>

      {(paused || tooSmall || tooBig || tooMuch) && (
        <p role="alert" className="text-xs font-bold text-down">
          {paused
            ? `Paused: ${SUSPEND_LABEL[pick.suspendReason ?? ""] ?? "market closed"}`
            : tooSmall
              ? `Minimum bet is ${formatTokens(pick.minStake)}`
              : tooBig
                ? `Maximum bet is ${formatTokens(pick.maxStake)}`
                : `You only have ${formatTokens(wallet?.available ?? 0)} available`}
        </p>
      )}

      <div className="grid grid-cols-2 gap-2">
        <Button variant="outline" className="h-11 border-down/60 bg-background/70 text-down" onClick={clear}>
          Cancel Bet
        </Button>
        {me ? (
          <Button className="h-11 flex-col gap-0 leading-tight" disabled={!units || paused || tooSmall || tooBig || tooMuch || place.isPending} onClick={() => place.mutate()}>
            <span className="flex items-center gap-1">
              {place.isPending && <Loader2 className="size-4 animate-spin" aria-hidden />}
              Place Bet
            </span>
            <span className="tabular text-[11px] font-semibold opacity-90">{units ? `Profit ${formatTokens(profit)} · Risk ${formatTokens(risk)}` : "Profit 0"}</span>
          </Button>
        ) : (
          <Button asChild className="h-11">
            <Link href="/login">Log in to bet</Link>
          </Button>
        )}
      </div>
    </div>
  );
}
