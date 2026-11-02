"use client";

import { useQuery } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { betsApi } from "@/lib/api/endpoints";
import { optionLabel } from "@/lib/market-copy";
import { qk } from "@/lib/query-keys";

/** In-play bets waiting out their delay. Cleared by `bet:update` over the user socket. */
export function PendingBets() {
  const { data } = useQuery({ queryKey: qk.bets("open"), queryFn: () => betsApi.list("open"), staleTime: 10_000 });
  const pending = data?.data.filter((b) => b.status === "PENDING_DELAY") ?? [];
  if (pending.length === 0) return null;
  return (
    <ul className="space-y-1" aria-live="polite">
      {pending.map((b) => {
        const leg = b.legs[0];
        return (
          <li key={b.id} className="flex items-center gap-2 rounded-xl bg-muted px-2 py-1.5 text-xs">
            <Loader2 className="size-3.5 animate-spin text-primary" aria-hidden />
            <span className="min-w-0 flex-1 truncate">{leg && optionLabel({ type: leg.marketType, name: leg.marketName, line: leg.line }, leg.selectionName)}</span>
            <span className="text-muted-foreground">Confirming…</span>
          </li>
        );
      })}
    </ul>
  );
}
