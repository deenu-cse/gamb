"use client";

import { BarChart3, BookOpen, Coins, LogOut, Receipt, Settings, Wallet } from "lucide-react";
import Link from "next/link";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useLogout } from "@/hooks/use-auth";
import type { User } from "@/lib/api/types";

/** The account pages, in the order exchanges list them. Also shown on the profile page for phones. */
export const ACCOUNT_LINKS = [
  { href: "/bets", label: "Open bets", icon: Receipt },
  { href: "/wallet", label: "Account statement", icon: Wallet },
  { href: "/pnl", label: "Betting profit & loss", icon: BarChart3 },
  { href: "/stake-settings", label: "Stake settings", icon: Coins },
  { href: "/rules", label: "Rules", icon: BookOpen },
  { href: "/profile", label: "Profile & password", icon: Settings },
];

export function UserMenu({ user }: { user: User }) {
  const logout = useLogout();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger aria-label="Account menu" className="hidden rounded-full md:block">
        <Avatar className="size-8">
          {user.avatar ? <AvatarImage src={user.avatar} alt="" /> : null}
          <AvatarFallback>{user.name.slice(0, 2).toUpperCase()}</AvatarFallback>
        </Avatar>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-52">
        <DropdownMenuLabel className="truncate">{user.name}</DropdownMenuLabel>
        <DropdownMenuSeparator />
        {ACCOUNT_LINKS.map(({ href, label, icon: Icon }) => (
          <DropdownMenuItem key={href} asChild>
            <Link href={href}>
              <Icon /> {label}
            </Link>
          </DropdownMenuItem>
        ))}
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => logout.mutate(false)}>
          <LogOut /> Log out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
