"use client";

import { useState } from "react";
import { Art } from "@/components/common/art";
import { ErrorState, ListSkeleton, PageTitle } from "@/components/common/states";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useWallet } from "@/hooks/use-wallet";
import { formatTokens } from "@/lib/format";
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

export function WalletView() {
  const [action, setAction] = useState<"deposit" | "withdrawal">("deposit");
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
          <div role="tablist" aria-label="Wallet actions" className="grid grid-cols-2 gap-2 rounded-xl bg-muted p-1">
            {(["deposit", "withdrawal"] as const).map((next) => (
              <Button key={next} type="button" role="tab" aria-selected={action === next} variant={action === next ? "default" : "ghost"} onClick={() => setAction(next)} className="capitalize">
                {next}
              </Button>
            ))}
          </div>
          {action === "deposit" ? <TokenRequestCard /> : <WithdrawalCard available={data.available} />}
          <div className="grid grid-cols-2 gap-2 md:grid-cols-3">
            <Tile label="Tokens you have bet" value={formatTokens(data.lifetimeStaked)} />
            <Tile label="Tokens you got back" value={formatTokens(data.lifetimeWon)} />
            <Tile label="Up or down overall" value={formatTokens(data.netPnl, { sign: true })} tone={data.netPnl > 0 ? "up" : data.netPnl < 0 ? "down" : undefined} className="col-span-2 md:col-span-1" />
          </div>
        </>
      )}
      <TransactionsList />
    </div>
  );
}
