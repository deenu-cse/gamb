"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Art } from "@/components/common/art";
import { ErrorState, ListSkeleton, PageTitle, PlayTokenNote } from "@/components/common/states";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useNow } from "@/hooks/use-now";
import { useWallet } from "@/hooks/use-wallet";
import { errorMessage } from "@/lib/api/client";
import { walletApi } from "@/lib/api/endpoints";
import type { Wallet } from "@/lib/api/types";
import { countdown, formatTokens } from "@/lib/format";
import { qk } from "@/lib/query-keys";
import { cn } from "@/lib/utils";
import { TokenRequestCard } from "./token-request-card";
import { TransactionsList } from "./transactions-list";
import { WithdrawalCard } from "./withdrawal-card";

function Tile({ label, value, hint, tone, className }: { label: string; value: string; hint?: string; tone?: "up" | "down"; className?: string }) {
  return (
    <Card className={cn("gap-0.5 p-3", className)}>
      <p className="text-xs font-semibold text-muted-foreground">{label}</p>
      <p className={cn("font-display tabular text-2xl font-extrabold leading-tight", tone === "up" && "text-up", tone === "down" && "text-down")}>{value}</p>
      {hint && <p className="text-[11px] text-muted-foreground">{hint}</p>}
    </Card>
  );
}

function DailyBonus({ wallet }: { wallet: Wallet }) {
  const qc = useQueryClient();
  const now = useNow();
  const claim = useMutation({
    mutationFn: walletApi.claimDaily,
    onSuccess: (w) => {
      qc.setQueryData(qk.wallet, w);
      void qc.invalidateQueries({ queryKey: ["transactions"] });
      toast.success("Free tokens added", { description: `${formatTokens(w.dailyBonus.amount)} play tokens added` });
    },
    onError: (err) => toast.error("Couldn't claim the bonus", { description: errorMessage(err) }),
  });
  const { dailyBonus: bonus } = wallet;
  const next = bonus.nextAvailableAt ? new Date(bonus.nextAvailableAt).getTime() : null;
  const waiting = next !== null && now !== null && next > now;
  if (bonus.amount <= 0) return null;
  return (
    <Card className="flex-row items-center justify-between gap-3 p-3">
      <div className="flex items-center gap-2">
        <Art name="gift" size={44} />
        <div>
          <p className="font-display text-base font-extrabold">Free daily tokens</p>
          <p className="tabular text-xs text-muted-foreground">{formatTokens(bonus.amount)} tokens every 24 hours</p>
        </div>
      </div>
      <Button disabled={!bonus.available || claim.isPending || waiting} onClick={() => claim.mutate()}>
        {claim.isPending && <Loader2 className="animate-spin" aria-hidden />}
        {waiting ? <span className="tabular">{countdown(next - (now ?? 0))}</span> : bonus.available ? "Claim" : "Claimed"}
      </Button>
    </Card>
  );
}

export function WalletView() {
  const { data, isPending, error, refetch } = useWallet();
  return (
    <div className="space-y-3">
      <PageTitle>Wallet</PageTitle>
      {isPending ? (
        <ListSkeleton rows={2} className="h-20" />
      ) : error ? (
        <ErrorState error={error} retry={() => void refetch()} />
      ) : (
        <>
          <section aria-label="Your tokens" className="on-art sheen relative overflow-hidden rounded-3xl p-4 text-white shadow-xl ring-1 ring-white/20" style={{ background: "linear-gradient(120deg, #7b1fa2, #4a148c 55%, #e65100 130%)" }}>
            <p className="text-sm font-bold">Tokens ready to play</p>
            <p className="font-display tabular text-gold text-5xl font-extrabold leading-tight">{formatTokens(data.available)}</p>
            <p className="tabular text-sm font-semibold">
              {formatTokens(data.locked)} in running bets · {formatTokens(data.balance)} in total
            </p>
            <Art name="coin" size={96} className="absolute -right-2 -top-1 rotate-12 drop-shadow-2xl" />
          </section>
          <DailyBonus wallet={data} />
          <TokenRequestCard />
          <WithdrawalCard available={data.available} />
          <div className="grid grid-cols-2 gap-2 md:grid-cols-3">
            <Tile label="Tokens you have bet" value={formatTokens(data.lifetimeStaked)} />
            <Tile label="Tokens you got back" value={formatTokens(data.lifetimeWon)} />
            <Tile label="Up or down overall" value={formatTokens(data.netPnl, { sign: true })} tone={data.netPnl > 0 ? "up" : data.netPnl < 0 ? "down" : undefined} className="col-span-2 md:col-span-1" />
          </div>
          <PlayTokenNote />
        </>
      )}
      <TransactionsList />
    </div>
  );
}
