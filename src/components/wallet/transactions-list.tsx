"use client";

import { useInfiniteQuery } from "@tanstack/react-query";
import { useState } from "react";
import { EmptyState, ErrorState, ListSkeleton } from "@/components/common/states";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { walletApi } from "@/lib/api/endpoints";
import { formatDateTime, formatTokens, LEDGER_LABEL } from "@/lib/format";
import { qk } from "@/lib/query-keys";
import { cn } from "@/lib/utils";

const FILTERS: Array<{ value: string; label: string }> = [
  { value: "ALL", label: "All activity" },
  { value: "WELCOME_BONUS,DAILY_BONUS", label: "Bonuses" },
  { value: "BET_STAKE,BET_REFUND,BET_STAKE_CAPTURE", label: "Bets" },
  { value: "BET_PAYOUT,CASHOUT", label: "Tokens won" },
  { value: "ADMIN_CREDIT,ADMIN_DEBIT", label: "Changes by Gamb team" },
  { value: "WITHDRAWAL_REQUEST,WITHDRAWAL_REFUND", label: "Withdrawals" },
];

export function TransactionsList() {
  const [filter, setFilter] = useState("ALL");
  const q = useInfiniteQuery({
    queryKey: qk.transactions(filter),
    queryFn: ({ pageParam }) => walletApi.transactions({ type: filter === "ALL" ? undefined : filter, cursor: pageParam, limit: 25 }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last) => last.meta.nextCursor ?? undefined,
  });
  // Every bet also moves tokens through a held balance. Those paired rows mean nothing to a player, so only
  // changes to spendable tokens are listed. The full ledger stays visible to staff in the admin app.
  const rows = q.data?.pages.flatMap((p) => p.data).filter((t) => t.bucket === "available") ?? [];
  return (
    <section className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-display text-base font-extrabold">Token history</h2>
        <Select value={filter} onValueChange={setFilter}>
          <SelectTrigger size="sm" className="w-44" aria-label="Filter token history">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {FILTERS.map((f) => (
              <SelectItem key={f.value} value={f.value}>
                {f.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      {q.isPending ? (
        <ListSkeleton rows={4} className="h-12" />
      ) : q.error ? (
        <ErrorState error={q.error} retry={() => void q.refetch()} />
      ) : rows.length === 0 && !q.hasNextPage ? (
        <EmptyState title="No token history yet" />
      ) : (
        <>
          <ul className="divide-y rounded-2xl border bg-card text-sm">
            {rows.map((t) => (
              <li key={t.id} className="flex items-center justify-between gap-3 px-3 py-2">
                <div className="min-w-0">
                  <p className="truncate font-medium">{LEDGER_LABEL[t.type] ?? t.type}</p>
                  <p className="text-xs text-muted-foreground">{formatDateTime(t.createdAt)}</p>
                </div>
                <div className="tabular text-right">
                  <p className={cn("font-semibold", t.signedAmount > 0 ? "text-up" : "text-foreground")}>{formatTokens(t.signedAmount, { sign: true })}</p>
                  {t.balanceAfter !== null && <p className="text-[11px] text-muted-foreground">{formatTokens(t.balanceAfter)}</p>}
                </div>
              </li>
            ))}
          </ul>
          {q.hasNextPage && (
            <Button variant="outline" size="sm" className="w-full" disabled={q.isFetchingNextPage} onClick={() => void q.fetchNextPage()}>
              {q.isFetchingNextPage ? "Loading…" : "Load more"}
            </Button>
          )}
        </>
      )}
    </section>
  );
}
