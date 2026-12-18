import { Gamepad2, GitCompareArrows, Home, Receipt, UserRound, Wallet, type LucideIcon } from "lucide-react";

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
}

export const DESKTOP_NAV: NavItem[] = [
  { href: "/", label: "Home", icon: Home },
  { href: "/bets", label: "My bets", icon: Receipt },
  { href: "/compare", label: "Compare", icon: GitCompareArrows },
  { href: "/games", label: "Games", icon: Gamepad2 },
];

export const MOBILE_NAV: NavItem[] = [
  { href: "/", label: "Home", icon: Home },
  { href: "/bets", label: "My bets", icon: Receipt },
  { href: "/wallet", label: "Wallet", icon: Wallet },
  { href: "/games", label: "Games", icon: Gamepad2 },
  { href: "/profile", label: "Profile", icon: UserRound },
];

export function isActive(pathname: string, href: string): boolean {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}
