"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useState } from "react";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { useMe } from "@/hooks/use-auth";
import { useMediaQuery } from "@/hooks/use-media-query";
import { betsApi } from "@/lib/api/endpoints";
import { priceText } from "@/lib/exchange";
import { formatTokens } from "@/lib/format";
import { qk } from "@/lib/query-keys";
import { cn } from "@/lib/utils";
import { useSlip } from "@/stores/slip";
import { SlipBox } from "./slip-box";

/** Matched (accepted) and confirming bets, newest first. */
function OpenBets() {
  const { data: me } = useMe();
  const q = useQuery({ queryKey: qk.bets("open"), queryFn: () => betsApi.list("open"), enabled: Boolean(me), staleTime: 10_000 });
  if (!me) return <p className="px-2 py-6 text-center text-sm text-muted-foreground">Log in to see your bets.</p>;
  const bets = q.data?.data ?? [];
  if (bets.length === 0) return <p className="px-2 py-6 text-center text-sm text-muted-foreground">You have no matched bets.</p>;
  return (
    <ul className="space-y-1.5">
      {bets.map((b) => {
        const leg = b.legs[0];
        const lay = b.side === "LAY";
        return (
          <li key={b.id} className={cn("rounded-lg px-2.5 py-2 text-[#141414]", lay ? "bg-lay" : "bg-back")}>
            <p className="flex items-center justify-between gap-2 text-xs font-extrabold">
              <span className="min-w-0 truncate">
                {lay ? "Lay" : "Back"} · {b.kind === "ACCA" ? `Combo of ${b.legs.length}` : leg?.selectionName}
              </span>
              <span className="tabular shrink-0">{priceText(b.odds)}</span>
            </p>
            <p className="truncate text-[11px] font-semibold opacity-75">{leg?.matchTitle}</p>
            <p className="tabular mt-0.5 flex justify-between text-[11px] font-bold">
              <span>Stake {formatTokens(b.stake)}</span>
              <span>{b.status === "PENDING_DELAY" ? "Confirming…" : `Risk ${formatTokens(b.liability)}`}</span>
            </p>
          </li>
        );
      })}
      <li>
        <Link href="/bets" className="block py-1 text-center text-xs font-bold text-primary hover:underline">
          All my bets
        </Link>
      </li>
    </ul>
  );
}

function Tabs({ tab, setTab }: { tab: "slip" | "open"; setTab: (t: "slip" | "open") => void }) {
  return (
    <div role="tablist" aria-label="Bets" className="grid grid-cols-2 gap-1 rounded-lg bg-muted p-1">
      {(["slip", "open"] as const).map((t) => (
        <button key={t} type="button" role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className={cn("rounded-md py-1.5 text-sm font-bold", tab === t ? "bg-primary text-primary-foreground" : "text-muted-foreground")}>
          {t === "slip" ? "Bet Slip" : "Open Bets"}
        </button>
      ))}
    </div>
  );
}

/** Desktop: always beside the markets. Clicking a price switches it to the slip. */
export function SlipPanel() {
  const [tab, setTab] = useState<"slip" | "open">("slip");
  const openedAt = useSlip((s) => s.pick?.openedAt);
  // A new click on a price brings the slip forward.
  const [seen, setSeen] = useState(openedAt);
  if (openedAt !== seen) {
    setSeen(openedAt);
    if (openedAt) setTab("slip");
  }
  return (
    <div className="space-y-2 rounded-xl bg-card p-2 ring-1 ring-foreground/10">
      <Tabs tab={tab} setTab={setTab} />
      {tab === "slip" ? <SlipBox /> : <OpenBets />}
    </div>
  );
}

/** Phones and tablets: the slip slides up as soon as a price is clicked. Desktop has the side panel instead. */
export function MobileSlip() {
  const pick = useSlip((s) => s.pick);
  const clear = useSlip((s) => s.clear);
  // The sheet renders in a portal outside this wrapper, so a CSS breakpoint alone can't hide it.
  const desktop = useMediaQuery("(min-width: 1024px)");
  return (
    <div className="lg:hidden">
      <Sheet open={pick !== null && !desktop} onOpenChange={(o) => !o && clear()}>
        <SheetContent side="bottom" className="max-h-[90dvh] overflow-y-auto rounded-t-2xl px-3 pb-6">
          <SheetHeader className="px-0">
            <SheetTitle>Bet Slip</SheetTitle>
          </SheetHeader>
          <SlipBox />
        </SheetContent>
      </Sheet>
    </div>
  );
}
