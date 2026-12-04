"use client";

import { Check, CircleSlash, Clock, X } from "lucide-react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { useOddsFormat } from "@/hooks/use-odds-format";
import type { Bet, BetStatus } from "@/lib/api/types";
import { formatDateTime, formatTokens } from "@/lib/format";
import { marketQuestion, optionLabel } from "@/lib/market-copy";
import { cn } from "@/lib/utils";
import { CashoutButton } from "./cashout-dialog";

const STATUS: Record<BetStatus, { label: string; className: string }> = {
  PENDING_DELAY: { label: "Confirming", className: "bg-amber-500 text-black" },
  ACCEPTED: { label: "Running", className: "bg-primary text-primary-foreground" },
  REJECTED: { label: "Not accepted", className: "bg-muted text-muted-foreground" },
  WON: { label: "Won", className: "btn-game" },
  LOST: { label: "Lost", className: "bg-down text-black" },
  VOID: { label: "Cancelled", className: "bg-muted text-muted-foreground" },
  CASHED_OUT: { label: "Exited early", className: "bg-chart-1 text-white" },
};

const REJECT_REASON: Record<string, string> = {
  MARKET_SUSPENDED: "Betting paused while we were confirming your bet.",
  MARKET_CLOSED: "This question closed while we were confirming your bet.",
  ODDS_CHANGED: "The price changed while we were confirming your bet.",
  SELECTION_INACTIVE: "That answer is no longer available.",
};

function LegIcon({ result }: { result: Bet["legs"][number]["result"] }) {
  if (result === "WON" || result === "DEAD_HEAT") return <Check className="size-3.5 text-up" aria-label="Won" />;
  if (result === "LOST") return <X className="size-3.5 text-down" aria-label="Lost" />;
  if (result === "VOID") return <CircleSlash className="size-3.5 text-muted-foreground" aria-label="Cancelled" />;
  return <Clock className="size-3.5 text-muted-foreground" aria-label="Pending" />;
}

export function canCashOut(bet: Bet): boolean {
  // Lays are closed by backing the same team, so only back bets get an exit offer (matches the server).
  return bet.status === "ACCEPTED" && bet.kind === "SINGLE" && bet.side !== "LAY" && bet.legs[0]?.marketType === "MATCH_WINNER";
}

export function BetCard({ bet }: { bet: Bet }) {
  const fmt = useOddsFormat();
  const status = STATUS[bet.status];
  const settled = ["WON", "LOST", "VOID", "CASHED_OUT"].includes(bet.status);
  return (
    <Card className="gap-2 p-3">
      <div className="flex items-center justify-between gap-2">
        <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <span className={cn("rounded px-1.5 py-0.5 text-[10px] font-extrabold text-[#141414]", bet.side === "LAY" ? "bg-lay" : "bg-back")}>{bet.side === "LAY" ? "LAY" : "BACK"}</span>
          {bet.kind === "ACCA" ? `Combo of ${bet.legs.length} picks` : "Single bet"} · {formatDateTime(bet.placedAt)}
        </span>
        <Badge className={cn("border-0", status.className)}>{status.label}</Badge>
      </div>
      <ul className="space-y-1.5">
        {bet.legs.map((l) => {
          const wording = { type: l.marketType, name: l.marketName, line: l.line };
          return (
            <li key={l.marketId} className="flex items-start gap-2 text-sm">
              <span className="mt-0.5">
                <LegIcon result={l.result} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate font-extrabold">{optionLabel(wording, l.selectionName)}</p>
                <Link href={`/matches/${l.matchId}`} className="block truncate text-xs text-muted-foreground hover:underline">
                  {marketQuestion(wording)} · {l.matchTitle}
                </Link>
              </div>
              <span className="font-display tabular text-base font-extrabold text-primary">{fmt(l.odds)}</span>
            </li>
          );
        })}
      </ul>
      {bet.rejectReason && <p className="text-xs text-muted-foreground">{REJECT_REASON[bet.rejectReason] ?? "The bet could not be accepted."} Your tokens were returned.</p>}
      {bet.voidReason && <p className="text-xs text-muted-foreground">Cancelled: {bet.voidReason}</p>}
      <div className="tabular flex items-center justify-between gap-3 border-t pt-2 text-sm">
        <div className="flex gap-4">
          <span>
            <span className="text-xs text-muted-foreground">Bet </span>
            {formatTokens(bet.stake)}
          </span>
          {bet.side === "LAY" && (
            <span>
              <span className="text-xs text-muted-foreground">Risk </span>
              {formatTokens(bet.liability)}
            </span>
          )}
          {bet.kind === "ACCA" && (
            <span>
              <span className="text-xs text-muted-foreground">Price </span>
              {fmt(bet.odds)}
            </span>
          )}
          <span>
            <span className="text-xs text-muted-foreground">{settled ? "You got " : "You get if right "}</span>
            <span className="font-semibold">{formatTokens(settled ? bet.payout : bet.potentialReturn)}</span>
          </span>
        </div>
        {canCashOut(bet) && <CashoutButton bet={bet} />}
      </div>
    </Card>
  );
}
