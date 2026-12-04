import type { ReactNode } from "react";
import { MobileSlip, SlipPanel } from "@/components/exchange/slip-panel";
import { Sidebar } from "@/components/exchange/sidebar";
import { BottomNav } from "./bottom-nav";
import { Header } from "./header";
import { MaintenanceBanner } from "./maintenance-banner";

/** Exchange layout: competitions on the left, markets in the middle, the bet slip on the right. Phones get the slip as a sheet. */
export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <Header />
      <MaintenanceBanner />
      <div className="mx-auto flex w-full max-w-[90rem] flex-1 gap-3 px-3 py-3 pb-28 sm:px-4 lg:pb-6">
        <aside className="hidden w-56 shrink-0 xl:block">
          <div className="sticky top-[4.25rem]">
            <Sidebar />
          </div>
        </aside>
        <main id="main" className="min-w-0 flex-1">
          {children}
        </main>
        <aside className="hidden w-80 shrink-0 lg:block">
          <div className="sticky top-[4.25rem]">
            <SlipPanel />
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
