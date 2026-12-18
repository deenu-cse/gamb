"use client";

import { useState } from "react";
import type { Market, MatchLive } from "@/lib/api/types";
import { priceText } from "@/lib/exchange";
import { SUSPEND_LABEL } from "@/lib/format";
import { marketQuestion, optionLabel } from "@/lib/market-copy";
import { cn } from "@/lib/utils";
import { useSlip } from "@/stores/slip";

/** Everything that isn't a runner table or a session, in sportsbook style: back-only prices by category. */
const CATEGORIES: Array<{ id: string; label: string; types: string[] | null }> = [
  { id: "all", label: "All", types: null },
  { id: "toss", label: "Toss", types: ["TOSS_WINNER"] },
  { id: "partnership", label: "Partnership", types: ["OPENING_PARTNERSHIP"] },
  { id: "batsmen", label: "Top batsman", types: ["TOP_BATSMAN"] },
  { id: "bowlers", label: "Top bowler", types: ["TOP_BOWLER"] },
  { id: "wicket", label: "Wickets", types: ["DISMISSAL_METHOD"] },
  { id: "special", label: "Special", types: ["CUSTOM"] },
];

export function PremiumList({ markets, match }: { markets: Market[]; match: Pick<MatchLive, "title"> }) {
  const [tab, setTab] = useState("all");
  const pick = useSlip((s) => s.pick);
  const open = useSlip((s) => s.open);
  const types = CATEGORIES.find((c) => c.id === tab)?.types ?? null;
  const shown = types ? markets.filter((m) => types.includes(m.type)) : markets;

  return (
    <section aria-label="Premium markets" className="space-y-2">
      <div role="tablist" aria-label="Premium categories" className="scrollbar-none flex gap-1 overflow-x-auto">
        {CATEGORIES.filter((c) => c.types === null || markets.some((m) => c.types?.includes(m.type))).map((c) => (
          <button key={c.id} type="button" role="tab" aria-selected={tab === c.id} onClick={() => setTab(c.id)} className={cn("shrink-0 rounded-md px-3 py-1.5 text-xs font-bold", tab === c.id ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground")}>
            {c.label}
          </button>
        ))}
      </div>
      {shown.length === 0 && <p className="rounded-xl bg-card px-3 py-6 text-center text-sm text-muted-foreground ring-1 ring-foreground/10">Nothing in this category right now.</p>}
      {shown.map((m) => {
        const live = m.status === "OPEN";
        return (
          <div key={m.id} className="overflow-hidden rounded-xl bg-card ring-1 ring-foreground/10">
            <h3 className="flex items-center justify-between gap-2 bg-primary/90 px-3 py-1.5 text-sm font-extrabold text-primary-foreground">
              <span className="min-w-0 truncate">{marketQuestion(m)}</span>
              {!live && <span className="shrink-0 text-[11px] font-bold">{SUSPEND_LABEL[m.suspendReason ?? ""] ?? "Paused"}</span>}
            </h3>
            <ul className="divide-y">
              {m.selections.map((s) => {
                const picked = pick?.marketId === m.id && pick.selectionId === s.id;
                return (
                  <li key={s.id} className="flex items-center gap-2 px-3 py-1">
                    <span className="min-w-0 flex-1 truncate text-sm font-semibold">{optionLabel(m, s.name)}</span>
                    <button
                      type="button"
                      disabled={!live || s.status !== "ACTIVE"}
                      aria-label={`Back ${optionLabel(m, s.name)} at ${priceText(s.odds)}`}
                      aria-pressed={picked}
                      onClick={() =>
                        open({
                          marketId: m.id, selectionId: s.id, matchId: m.matchId, matchTitle: match.title, marketLabel: marketQuestion(m), selectionName: optionLabel(m, s.name),
                          side: "BACK", fancy: null, odds: s.odds, minStake: m.minStake, maxStake: m.maxStake, marketStatus: m.status, suspendReason: m.suspendReason,
                        })
                      }
                      className={cn("tabular w-24 shrink-0 rounded-md bg-back py-1.5 text-sm font-extrabold text-[#141414] disabled:opacity-50", picked && "ring-2 ring-primary")}
                    >
                      {priceText(s.odds)}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}
    </section>
  );
}
