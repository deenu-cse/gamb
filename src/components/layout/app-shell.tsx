import type { ReactNode } from "react";
import { BetSlipPanel, MobileSlip } from "@/components/betslip/slip-containers";
import { BottomNav } from "./bottom-nav";
import { Header } from "./header";
import { MaintenanceBanner } from "./maintenance-banner";

/** Main frame: header, content, sticky bet slip on desktop; bottom nav + slip sheet on mobile. */
export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <Header />
      <MaintenanceBanner />
      <div className="mx-auto flex w-full max-w-7xl flex-1 gap-4 px-3 py-4 pb-32 sm:px-4 lg:pb-6">
        <main id="main" className="min-w-0 flex-1">
          {children}
        </main>
        <aside className="hidden w-80 shrink-0 lg:block">
          <div className="sticky top-[4.25rem]">
            <BetSlipPanel />
          </div>
        </aside>
      </div>
      <footer className="hidden border-t py-3 text-center text-xs text-muted-foreground lg:block">
        Gamb uses play tokens only. Tokens have no cash value. You can&apos;t buy, sell or withdraw them.
      </footer>
      <MobileSlip />
      <BottomNav />
    </div>
  );
}
