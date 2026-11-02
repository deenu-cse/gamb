"use client";

import { Loader2, Ticket, TriangleAlert } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { PlayTokenNote } from "@/components/common/states";
import { Button } from "@/components/ui/button";
import { useMe } from "@/hooks/use-auth";
import { useOddsFormat } from "@/hooks/use-odds-format";
import { useWallet } from "@/hooks/use-wallet";
import { comboOdds, formatTokens, parseTokens, potentialReturn } from "@/lib/format";
import { cn } from "@/lib/utils";
import { accaProblem, changedSelections, useBetSlip } from "@/stores/betslip";
import { PendingBets } from "./pending-bets";
import { SlipRow, StakeField } from "./slip-row";
import { buildSlips, usePlaceBets } from "./use-place-bets";

export function BetSlip() {
  const { selections, mode, stakes, setMode, setStake, remove, clear, acceptOddsChanges } = useBetSlip();
  const { data: me } = useMe();
  const { data: wallet } = useWallet(Boolean(me));
  const place = usePlaceBets();
  const fmt = useOddsFormat();
  const [confirmClear, setConfirmClear] = useState(false);

  const autoBetter = me?.preferences.acceptBetterOdds ?? false;
  const changed = changedSelections(selections, autoBetter);
  const unavailable = selections.some((s) => s.marketStatus !== "OPEN");
  const acca = mode === "acca";
  const accaIssue = acca ? accaProblem(selections) : null;
  const slips = buildSlips(selections, stakes, mode);

  const totalStake = slips.reduce((sum, s) => sum + s.body.stake, 0);
  const accaOdds = acca && !accaIssue ? comboOdds(selections.map((s) => s.odds)) : 0;
  const accaStake = parseTokens(stakes.acca ?? "") ?? 0;
  const totalReturn = acca
    ? potentialReturn(accaStake, accaOdds)
    : selections.reduce((sum, s) => sum + potentialReturn(parseTokens(stakes[s.key] ?? "") ?? 0, s.odds), 0);
  const overBalance = wallet ? totalStake > wallet.available : false;

  if (selections.length === 0) {
    return (
      <div className="space-y-3">
        <div className="flex flex-col items-center gap-1 py-6 text-center text-sm text-muted-foreground">
          <Ticket className="size-7" aria-hidden />
          <p className="font-bold text-foreground">No picks yet</p>
          <p className="text-xs">Tap an answer on any match to add it here.</p>
        </div>
        {me && <PendingBets />}
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div role="tablist" aria-label="Bet type" className="grid grid-cols-2 rounded-xl bg-muted p-1 text-sm">
        {(["single", "acca"] as const).map((m) => (
          <button key={m} role="tab" aria-selected={mode === m} onClick={() => setMode(m)} className={cn("rounded-lg py-1.5 font-bold text-muted-foreground", mode === m && "bg-primary text-primary-foreground shadow-sm")}>
            {m === "single" ? `Separate bets (${selections.length})` : "Combo bet"}
          </button>
        ))}
      </div>

      <ul className="max-h-[50dvh] space-y-2 overflow-y-auto">
        {selections.map((s) => (
          <SlipRow key={s.key} s={s} stake={stakes[s.key] ?? ""} onStake={(v) => setStake(s.key, v)} onRemove={() => remove(s.key)} showStake={!acca} available={wallet?.available} />
        ))}
      </ul>

      {acca && (
        <div>
          {accaIssue ? (
            <p className="text-xs font-bold text-primary">{accaIssue}</p>
          ) : (
            <>
              <p className="tabular flex justify-between text-sm">
                <span className="text-muted-foreground">Combo price</span>
                <span className="font-bold">{fmt(accaOdds)}</span>
              </p>
              <p className="text-xs text-muted-foreground">Every pick must be right to win. One wrong pick loses the bet.</p>
              <StakeField value={stakes.acca ?? ""} onChange={(v) => setStake("acca", v)} available={wallet?.available} />
            </>
          )}
        </div>
      )}

      {changed.length > 0 && (
        <div role="alert" className="flex items-center gap-2 rounded-xl bg-amber-500 p-2 text-xs font-bold text-black">
          <TriangleAlert className="size-4 shrink-0" aria-hidden />
          <span className="flex-1">Price changed on {changed.length === 1 ? "a pick" : `${changed.length} picks`}.</span>
          <Button size="xs" variant="outline" onClick={acceptOddsChanges}>
            Accept
          </Button>
        </div>
      )}

      <div className="tabular space-y-0.5 text-sm">
        <p className="flex justify-between">
          <span className="text-muted-foreground">Tokens you bet</span>
          <span className="font-bold">{formatTokens(totalStake)}</span>
        </p>
        <p className="flex items-center justify-between font-extrabold">
          <span>You get if right</span>
          <span className="font-display text-gold text-2xl leading-none">{formatTokens(totalReturn)}</span>
        </p>
        {overBalance && <p className="text-xs font-bold text-down">You only have {formatTokens(wallet?.available ?? 0)} tokens.</p>}
      </div>

      {me ? (
        <Button
          size="lg"
          className="w-full uppercase tracking-wide"
          disabled={slips.length === 0 || changed.length > 0 || unavailable || Boolean(accaIssue) || overBalance || place.isPending}
          onClick={() => place.mutate(slips)}
        >
          {place.isPending && <Loader2 className="animate-spin" aria-hidden />}
          {place.isPending ? "Placing…" : slips.length > 1 ? `Place ${slips.length} bets` : "Place bet"}
        </Button>
      ) : (
        <Button asChild size="lg" className="w-full">
          <Link href="/login">Log in to place bets</Link>
        </Button>
      )}

      <div className="flex items-center justify-between">
        <PlayTokenNote />
        <button
          type="button"
          className="shrink-0 text-xs text-muted-foreground underline-offset-2 hover:underline"
          onClick={() => {
            if (confirmClear || selections.length === 1) {
              clear();
              setConfirmClear(false);
            } else setConfirmClear(true);
          }}
        >
          {confirmClear ? "Sure?" : "Clear"}
        </button>
      </div>
      {me && <PendingBets />}
    </div>
  );
}
