"use client";

import Link from "next/link";
import { Art } from "@/components/common/art";
import { useWallet } from "@/hooks/use-wallet";
import { formatTokens } from "@/lib/format";

/** Exchange header figures: tokens free to bet, and exposure (tokens locked in open bets). */
export function WalletChip() {
  const { data } = useWallet();
  return (
    <Link
      href="/wallet"
      className="tabular flex items-center gap-2 rounded-full bg-muted py-1 pl-1 pr-3 text-xs font-extrabold ring-1 ring-primary/70 transition-colors hover:bg-accent"
      aria-label={data ? `Balance ${formatTokens(data.available)} tokens, exposure ${formatTokens(data.locked)} tokens` : "Balance loading"}
    >
      <Art name="coin" size={24} />
      <span className="leading-tight">
        <span className="block">Bal: {data ? formatTokens(data.available, { compact: true }) : "…"}</span>
        <span className="block text-down">Exp: {data ? formatTokens(data.locked, { compact: true }) : "…"}</span>
      </span>
    </Link>
  );
}
