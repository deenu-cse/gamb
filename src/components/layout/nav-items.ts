import { BarChart3, GitCompareArrows, Home, Receipt, Trophy, UserRound, Wallet, type LucideIcon } from "lucide-react";

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
}

export const DESKTOP_NAV: NavItem[] = [
  { href: "/", label: "Home", icon: Home },
  { href: "/bets", label: "My bets", icon: Receipt },
  { href: "/compare", label: "Compare", icon: GitCompareArrows },
  { href: "/leaderboard", label: "Top players", icon: Trophy },
];

export const MOBILE_NAV: NavItem[] = [
  { href: "/", label: "Home", icon: Home },
  { href: "/bets", label: "My bets", icon: Receipt },
  { href: "/wallet", label: "Wallet", icon: Wallet },
  { href: "/leaderboard", label: "Top players", icon: BarChart3 },
  { href: "/profile", label: "Profile", icon: UserRound },
];

export function isActive(pathname: string, href: string): boolean {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}
