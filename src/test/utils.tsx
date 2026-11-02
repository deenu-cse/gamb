import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render } from "@testing-library/react";
import type { ReactElement } from "react";
import type { Market, Selection, User, Wallet } from "@/lib/api/types";
import { qk } from "@/lib/query-keys";
import type { SlipSelection } from "@/stores/betslip";
import { useBetSlip } from "@/stores/betslip";

export function testUser(over: Partial<User["preferences"]> = {}): User {
  return {
    id: "u1", name: "Tester", email: "t@example.com", avatar: null, role: "user", status: "active", emailVerified: true, hasPassword: true, googleLinked: false, totpEnabled: false,
    preferences: { oddsFormat: "decimal", acceptBetterOdds: false, theme: "dark", ...over },
    responsiblePlay: { dailyStakeLimit: null, dailyLossLimit: null, sessionReminderMinutes: null, cooldownUntil: null, selfExcludedUntil: null, pendingIncrease: null },
    lastLoginAt: null, createdAt: "2026-01-01T00:00:00Z",
  };
}

export const testWallet: Wallet = {
  unitsPerToken: 100, balance: 100_000, locked: 0, available: 100_000, lifetimeStaked: 0, lifetimeWon: 0, lifetimeBonuses: 0, netPnl: 0,
  dailyBonus: { amount: 10_000, available: true, nextAvailableAt: null }, updatedAt: "2026-01-01T00:00:00Z",
};

export function selection(over: Partial<Selection> = {}): Selection {
  return { id: "a", name: "India", odds: 185, status: "ACTIVE", teamKey: "india", playerId: null, ...over };
}

export function market(over: Partial<Market> = {}): Market {
  return {
    id: "m1", matchId: "x1", type: "MATCH_WINNER", key: "MATCH_WINNER", group: "MAIN", name: "Match Winner", status: "OPEN", suspendReason: null, inPlay: true, line: null, lineX10: null,
    selections: [selection()], betDelayMs: 4000, minStake: 1000, maxStake: 5_000_000, sortOrder: 1, result: null, version: 1, updatedAt: "2026-01-01T00:00:00Z",
    ...over,
  };
}

export function slipSelection(over: Partial<SlipSelection> = {}): SlipSelection {
  const marketId = over.marketId ?? "m1";
  const selectionId = over.selectionId ?? "a";
  return {
    key: `${marketId}:${selectionId}`, marketId, selectionId, matchId: "x1", matchTitle: "India v NZ", marketName: "Match Winner", selectionName: "India",
    line: null, odds: 185, acceptedOdds: 185, marketStatus: "OPEN", suspendReason: null, inPlay: false,
    ...over,
  };
}

export function resetSlip(selections: SlipSelection[] = []): void {
  useBetSlip.setState({ selections, stakes: {}, mode: "single", mobileOpen: false });
}

export function renderApp(ui: ReactElement, opts: { user?: User | null; wallet?: Wallet } = {}) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: 60_000 } } });
  client.setQueryData(qk.me, opts.user ?? null);
  if (opts.wallet) client.setQueryData(qk.wallet, opts.wallet);
  client.setQueryData(qk.bets("open"), { data: [], meta: {} });
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
}
