"use client";

import { useQuery } from "@tanstack/react-query";
import { ChevronDown } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { EmptyState, ErrorState, ListSkeleton, PageTitle } from "@/components/common/states";
import { useNow } from "@/hooks/use-now";
import { betsApi } from "@/lib/api/endpoints";
import type { PnlMatch } from "@/lib/api/types";
import { formatDateTime, formatTokens } from "@/lib/format";
import { qk } from "@/lib/query-keys";
import { cn } from "@/lib/utils";

const RANGES = [
  { days: 1, label: "Today" },
  { days: 7, label: "7 days" },
  { days: 30, label: "30 days" },
  { days: 90, label: "90 days" },
] as const;

const tone = (n: number) => (n > 0 ? "text-up" : n < 0 ? "text-down" : "text-muted-foreground");

function MatchRow({ m }: { m: PnlMatch }) {
  const [open, setOpen] = useState(false);
  return (
    <li>
      <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open} className="flex w-full items-center gap-3 px-3 py-2.5 text-left hover:bg-muted/50">
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-bold">{m.matchTitle}</span>
          <span className="block text-[11px] text-muted-foreground">
            {m.bets} bet{m.bets === 1 ? "" : "s"} · last settled {formatDateTime(m.lastSettledAt)}
          </span>
        </span>
        <span className={cn("tabular text-sm font-extrabold", tone(m.pnl))}>{formatTokens(m.pnl, { sign: true })}</span>
        <ChevronDown className={cn("size-4 shrink-0 transition-transform", open && "rotate-180")} aria-hidden />
      </button>
      {open && (
        <ul className="bg-muted/40 px-3 pb-2">
          {m.markets.map((mk) => (
            <li key={`${mk.marketType}:${mk.marketName}`} className="flex items-center justify-between gap-3 py-1.5 text-xs">
              <span className="min-w-0 truncate">
                {mk.marketName} <span className="text-muted-foreground">({mk.bets})</span>
              </span>
              <span className={cn("tabular font-bold", tone(mk.pnl))}>{formatTokens(mk.pnl, { sign: true })}</span>
            </li>
          ))}
          {m.matchId && (
            <li>
              <Link href={`/matches/${m.matchId}`} className="text-xs font-bold text-primary hover:underline">
                Open match
              </Link>
            </li>
          )}
        </ul>
      )}
    </li>
  );
}

/** Betting profit and loss by match and market, over a chosen window. */
export function PnlView() {
  const [days, setDays] = useState<(typeof RANGES)[number]["days"]>(7);
  const now = useNow(60_000);
  // Rounded to the minute so the query key doesn't change on every render.
  const to = now === null ? null : new Date(now + 60_000).toISOString();
  const from = now === null ? null : new Date(now - days * 86_400_000).toISOString();
  const q = useQuery({ queryKey: qk.pnl(from ?? "", to ?? ""), queryFn: () => betsApi.pnl(from as string, to as string), enabled: from !== null && to !== null });
  const total = q.data?.reduce((s, m) => s + m.pnl, 0) ?? 0;

  return (
    <div className="max-w-3xl">
      <PageTitle hint="What your settled bets paid back, minus what they put at risk. Cancelled bets don't count.">Betting profit &amp; loss</PageTitle>
      <div role="tablist" aria-label="Period" className="mb-3 flex gap-1.5">
        {RANGES.map((r) => (
          <button key={r.days} type="button" role="tab" aria-selected={days === r.days} onClick={() => setDays(r.days)} className={cn("rounded-md px-3 py-1.5 text-xs font-bold", days === r.days ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground")}>
            {r.label}
          </button>
        ))}
      </div>
      {q.isPending ? (
        <ListSkeleton rows={4} className="h-14" />
      ) : q.error ? (
        <ErrorState error={q.error} retry={() => void q.refetch()} />
      ) : q.data.length === 0 ? (
        <EmptyState title="No betting profit or loss yet" hint="Settled bets in this period show up here, by match." />
      ) : (
        <div className="overflow-hidden rounded-xl bg-card ring-1 ring-foreground/10">
          <p className="flex items-center justify-between bg-secondary px-3 py-2 text-sm font-extrabold">
            <span>Total</span>
            <span className={cn("tabular", tone(total))}>{formatTokens(total, { sign: true })}</span>
          </p>
          <ul className="divide-y">
            {q.data.map((m) => (
              <MatchRow key={m.matchId ?? "combo"} m={m} />
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
