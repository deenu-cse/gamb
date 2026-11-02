"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Art } from "@/components/common/art";
import { cn } from "@/lib/utils";
import { isActive, MOBILE_NAV } from "./nav-items";

const CENTRE = "/wallet";

export function BottomNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="Primary" className="fixed inset-x-0 bottom-0 z-40 border-t bg-sidebar/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-6px_20px_rgb(0_0_0/25%)] backdrop-blur md:hidden">
      <ul className="grid grid-cols-5">
        {MOBILE_NAV.map(({ href, label, icon: Icon }) => {
          const active = isActive(pathname, href);
          return (
            <li key={href}>
              <Link href={href} aria-current={active ? "page" : undefined} className={cn("relative flex flex-col items-center gap-0.5 pb-1.5 pt-2 text-[11px] font-bold text-muted-foreground", active && "text-primary")}>
                {href === CENTRE ? (
                  // The wallet sits raised in the middle, like the main button on a game console.
                  <span className="btn-gold -mt-6 grid size-12 place-items-center rounded-full ring-4 ring-sidebar">
                    <Art name="coin" size={30} />
                  </span>
                ) : (
                  <Icon className="size-5" aria-hidden />
                )}
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
