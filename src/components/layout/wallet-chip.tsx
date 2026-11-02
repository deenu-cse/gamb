"use client";

import Link from "next/link";
import { Art } from "@/components/common/art";
import { useWallet } from "@/hooks/use-wallet";
import { formatTokens } from "@/lib/format";

export function WalletChip() {
  const { data } = useWallet();
  return (
    <Link
      href="/wallet"
      className="tabular flex items-center gap-1.5 rounded-full bg-muted py-1 pl-1 pr-3 text-sm font-extrabold ring-1 ring-primary/70 transition-colors hover:bg-accent"
      aria-label={`Available balance: ${data ? formatTokens(data.available) : "loading"} tokens`}
    >
      <Art name="coin" size={24} />
      {data ? formatTokens(data.available, { compact: true }) : "…"}
    </Link>
  );
}
