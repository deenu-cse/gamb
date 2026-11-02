"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Brand } from "@/components/common/art";
import { Button } from "@/components/ui/button";
import { useMe } from "@/hooks/use-auth";
import { cn } from "@/lib/utils";
import { ConnectionDot } from "./connection-dot";
import { DESKTOP_NAV, isActive } from "./nav-items";
import { NotificationsBell } from "./notifications-bell";
import { UserMenu } from "./user-menu";
import { WalletChip } from "./wallet-chip";

export function Header() {
  const pathname = usePathname();
  const { data: me, isPending } = useMe();
  return (
    <header className="sticky top-0 z-40 border-b bg-sidebar/92 shadow-lg backdrop-blur">
      <div className="mx-auto flex h-14 max-w-7xl items-center gap-3 px-3 sm:px-4">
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
