"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Brand } from "@/components/common/art";
import { Button } from "@/components/ui/button";
import { useMe } from "@/hooks/use-auth";
import { useNow } from "@/hooks/use-now";
import { cn } from "@/lib/utils";
import { ConnectionDot } from "./connection-dot";
import { DESKTOP_NAV, isActive } from "./nav-items";
import { NotificationsBell } from "./notifications-bell";
import { UserMenu } from "./user-menu";
import { WalletChip } from "./wallet-chip";

/** Live date and time, as exchanges show in the header. Blank until hydrated so server and client agree. */
function Clock() {
  const now = useNow(1000);
  if (now === null) return null;
  const d = new Date(now);
  return (
    <p className="tabular hidden text-right text-[11px] font-bold leading-tight text-muted-foreground md:block">
      {d.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}
      <br />
      <span className="text-foreground">{d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", second: "2-digit" })}</span>
    </p>
  );
}

export function Header() {
  const pathname = usePathname();
  const { data: me, isPending } = useMe();
  return (
    <header className="sticky top-0 z-40 border-b bg-sidebar/92 shadow-lg backdrop-blur">
      <div className="mx-auto flex h-14 max-w-[90rem] items-center gap-3 px-3 sm:px-4">
        <Brand />
        <nav aria-label="Main" className="ml-3 hidden items-center gap-1 md:flex">
          {DESKTOP_NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              aria-current={isActive(pathname, item.href) ? "page" : undefined}
              className={cn(
                "rounded-full px-3.5 py-1.5 text-sm font-bold text-muted-foreground transition-colors hover:bg-muted hover:text-foreground",
                isActive(pathname, item.href) && "bg-primary text-primary-foreground hover:bg-primary hover:text-primary-foreground",
              )}
            >
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <Clock />
          <ConnectionDot />
          {me ? (
            <>
              <WalletChip />
              <NotificationsBell />
              <UserMenu user={me} />
            </>
          ) : isPending ? (
            <div className="h-8 w-24 animate-pulse rounded-full bg-muted" />
          ) : (
            <>
              <Button asChild variant="ghost" size="sm">
                <Link href="/login">Log in</Link>
              </Button>
              <Button asChild size="sm">
                <Link href="/register">Sign up</Link>
              </Button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
