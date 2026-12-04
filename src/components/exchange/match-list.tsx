"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { EmptyState, ErrorState, ListSkeleton } from "@/components/common/states";
import { StatusBadge } from "@/components/match/match-bits";
import { useLiveList } from "@/hooks/use-live-list";
import { useNow } from "@/hooks/use-now";
import { matchesApi } from "@/lib/api/endpoints";
import type { Market, MatchSummary, Selection } from "@/lib/api/types";
import { priceText, startLabel, type BetSide } from "@/lib/exchange";
import { qk } from "@/lib/query-keys";
import { useSlip } from "@/stores/slip";
import { EmptyCell, PriceCell } from "./price-cell";

const GRID = "grid grid-cols-[minmax(0,1fr)_repeat(4,3.25rem)] items-center gap-1 sm:grid-cols-[minmax(0,1fr)_repeat(6,3.5rem)]";

function Prices({ market, selection, matchTitle }: { market: Market | undefined; selection: Selection | undefined; matchTitle: string }) {
  const open = useSlip((s) => s.open);
  if (!market || !selection) {
    return (
      <>
        <EmptyCell tone="back" />
        <EmptyCell tone="lay" />
      </>
    );
  }
  const live = market.status === "OPEN" && selection.status === "ACTIVE";
  const choose = (side: BetSide, odds: number) =>
    open({
      marketId: market.id, selectionId: selection.id, matchId: market.matchId, matchTitle, marketLabel: "Match Odds", selectionName: selection.name,
      side, fancy: null, odds, minStake: market.minStake, maxStake: market.maxStake, marketStatus: market.status, suspendReason: market.suspendReason,
    });
  return (
    <>
      <PriceCell tone="back" main={priceText(selection.odds)} label={`Back ${selection.name} at ${priceText(selection.odds)}`} disabled={!live} onClick={() => choose("BACK", selection.odds)} className="h-10" />
      {selection.layOdds === null ? (
        <EmptyCell tone="lay" className="h-10" />
      ) : (
        <PriceCell tone="lay" main={priceText(selection.layOdds)} label={`Lay ${selection.name} at ${priceText(selection.layOdds)}`} disabled={!live} onClick={() => choose("LAY", selection.layOdds as number)} className="h-10" />
      )}
    </>
  );
}

function Row({ match, market, now }: { match: MatchSummary; market: Market | undefined; now: number | null }) {
  const [a, b] = match.teams;
  const last = match.score.at(-1);
  const batting = match.teams.find((t) => t.key === last?.teamKey);
  const pick = (key: string | undefined) => market?.selections.find((s) => s.teamKey === key || s.id === key);
  const draw = market?.selections.find((s) => s.id === "draw");
  return (
    <li className={`${GRID} px-3 py-2`}>
      <Link href={`/matches/${match.id}`} className="flex min-w-0 items-center gap-2.5 rounded-md outline-none hover:text-primary focus-visible:ring-2 focus-visible:ring-ring">
        <span className="w-16 shrink-0 text-[11px] font-bold leading-tight text-primary">
          {match.status === "UPCOMING" ? (now === null ? "" : startLabel(match.startTime, new Date(now))) : last ? (
            <>
              {batting?.shortName ?? ""}
              <br />
              <span className="tabular">{last.runs}/{last.wickets}</span>
              <br />
              <span className="tabular font-semibold text-muted-foreground">{last.overs} Ov</span>
            </>
          ) : (
            <StatusBadge match={match} />
          )}
        </span>
        <span className="min-w-0 text-sm font-bold leading-snug">
          <span className="block truncate">{a?.name}</span>
          <span className="block truncate">{b?.name}</span>
        </span>
      </Link>
      <Prices market={market} selection={pick(a?.key)} matchTitle={match.title} />
      <span className="hidden sm:contents">
        <Prices market={draw ? market : undefined} selection={draw} matchTitle={match.title} />
      </span>
      <Prices market={market} selection={pick(b?.key)} matchTitle={match.title} />
    </li>
  );
}

function Section({ title, matches, markets, now }: { title: string; matches: MatchSummary[]; markets: Map<string, Market>; now: number | null }) {
  return (
    <section aria-label={title} className="overflow-hidden rounded-xl bg-card ring-1 ring-foreground/10">
      <h2 className="bg-primary px-3 py-2 font-display text-base font-extrabold text-primary-foreground">{title}</h2>
      <div className={`${GRID} bg-secondary px-3 py-1 text-center text-xs font-extrabold`}>
        <span className="text-left">Cricket</span>
        <span className="col-span-2">1</span>
        <span className="col-span-2 hidden sm:block">X</span>
        <span className="col-span-2">2</span>
      </div>
      {matches.length === 0 ? (
        <p className="px-3 py-6 text-center text-sm text-muted-foreground">No matches here right now.</p>
      ) : (
        <ul className="divide-y">
          {matches.map((m) => (
            <Row key={m.id} match={m} market={markets.get(m.id)} now={now} />
          ))}
        </ul>
      )}
    </section>
  );
}

/** Home: every in-play and upcoming match with its Match Odds back and lay prices, exchange style. */
export function MatchList() {
  const now = useNow(30_000);
  const live = useQuery({ queryKey: qk.matches("live"), queryFn: () => matchesApi.list("live", 50), refetchInterval: 30_000 });
  const upcoming = useQuery({ queryKey: qk.matches("upcoming"), queryFn: () => matchesApi.list("upcoming", 50), refetchInterval: 60_000 });
  const featured = useQuery({ queryKey: qk.featured, queryFn: () => matchesApi.featured(100), refetchInterval: 60_000 });
  useLiveList([...(live.data ?? []).map((m) => m.id), ...(featured.data ?? []).map((f) => f.match.id)]);
  const markets = new Map((featured.data ?? []).map((f) => [f.match.id, f.market]));

  if (live.isPending || upcoming.isPending) return <ListSkeleton rows={4} className="h-16" />;
  if (live.error || upcoming.error) return <ErrorState error={live.error ?? upcoming.error} retry={() => void Promise.all([live.refetch(), upcoming.refetch()])} />;
  if (live.data.length === 0 && upcoming.data.length === 0) return <EmptyState title="No matches listed" hint="New fixtures appear here as soon as they are scheduled." />;
  return (
    <div className="space-y-3">
      <Section title="In Play" matches={live.data} markets={markets} now={now} />
      <Section title="Upcoming" matches={upcoming.data} markets={markets} now={now} />
    </div>
  );
}
