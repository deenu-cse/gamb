"use client";

import { Ticket } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { useBetSlip } from "@/stores/betslip";
import { BetSlip } from "./bet-slip";

/** Desktop: the slip sticks to the right of the page. */
export function BetSlipPanel() {
  return (
    <Card className="gap-3 p-3">
      <h2 className="font-display flex items-center gap-1.5 text-base font-extrabold">
        <Ticket className="size-4 text-primary" aria-hidden /> Your picks
      </h2>
      <BetSlip />
    </Card>
  );
}

/** Mobile: a bar above the bottom nav that opens the slip as a sheet. */
export function MobileSlip() {
  const count = useBetSlip((s) => s.selections.length);
  const open = useBetSlip((s) => s.mobileOpen);
  const setOpen = useBetSlip((s) => s.setMobileOpen);
  return (
    <div className="lg:hidden">
      {count > 0 && (
        <button type="button" onClick={() => setOpen(true)} className="btn-gold fixed inset-x-3 bottom-[4.75rem] z-40 flex items-center justify-between rounded-xl px-4 py-2.5 text-sm md:bottom-3">
          <span className="flex items-center gap-2">
            <Ticket className="size-4" aria-hidden /> Your picks
          </span>
          <span className="tabular grid size-6 place-items-center rounded-full bg-black/20">{count}</span>
        </button>
      )}
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="bottom" className="max-h-[90dvh] overflow-y-auto rounded-t-2xl px-3 pb-6">
          <SheetHeader className="px-0">
            <SheetTitle>Your picks</SheetTitle>
          </SheetHeader>
          <BetSlip />
        </SheetContent>
      </Sheet>
    </div>
  );
}
