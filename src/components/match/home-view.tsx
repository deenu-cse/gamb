"use client";

import { useQuery } from "@tanstack/react-query";
import { Receipt } from "lucide-react";
import Link from "next/link";
import { Art, SectionTitle, type ArtName } from "@/components/common/art";
import { EmptyState, ErrorState, ListSkeleton } from "@/components/common/states";
import { Card } from "@/components/ui/card";
import { useMe } from "@/hooks/use-auth";
import { useLiveList } from "@/hooks/use-live-list";
import { useWallet } from "@/hooks/use-wallet";
import { betsApi, matchesApi } from "@/lib/api/endpoints";
import { formatTokens } from "@/lib/format";
import { marketQuestion } from "@/lib/market-copy";
import { qk } from "@/lib/query-keys";
import { HeroCarousel } from "./hero-carousel";
import { MatchPoster } from "./match-poster";
import { OddsButton } from "./odds-button";

const SHORTCUTS: Array<{ href: string; label: string; art: ArtName }> = [
  { href: "#live", label: "Live", art: "ball" },
  { href: "/bets", label: "My bets", art: "stumps" },
  { href: "/wallet", label: "Free tokens", art: "gift" },
  { href: "/leaderboard", label: "Top players", art: "trophy" },
  { href: "/compare", label: "Compare", art: "bat" },
];

function Shortcuts() {
  return (
    <nav aria-label="Shortcuts" className="grid grid-cols-5 gap-1">
      {SHORTCUTS.map((s) => (
        <Link key={s.href} href={s.href} className="flex flex-col items-center gap-1 rounded-xl py-1 text-center text-[11px] font-bold leading-tight outline-none hover:text-primary focus-visible:ring-2 focus-visible:ring-ring">
          <span className="grid size-12 place-items-center rounded-2xl bg-secondary shadow-[inset_0_1px_0_rgb(255_255_255/18%)] ring-1 ring-primary/30">
            <Art name={s.art} size={30} />
          </span>
          {s.label}
        </Link>
      ))}
    </nav>
  );
}

function OpenBetsSummary() {
  const { data } = useQuery({ queryKey: qk.bets("open"), queryFn: () => betsApi.list("open"), staleTime: 15_000 });
  const open = data?.data ?? [];
  if (open.length === 0) return null;
  const potential = open.reduce((s, b) => s + b.potentialReturn, 0);
  return (
    <Link href="/bets" className="block">
      <Card className="flex-row items-center justify-between gap-3 p-3 transition-colors hover:bg-accent">
        <span className="flex items-center gap-2 text-sm font-extrabold">
          <Receipt className="size-4 text-primary" aria-hidden />
          {open.length} running bet{open.length === 1 ? "" : "s"}
        </span>
        <span className="tabular text-sm font-bold text-muted-foreground">
          You could get <span className="text-primary">{formatTokens(potential)}</span>
        </span>
      </Card>
    </Link>
  );
}

/** Ranked like a top-games row: a big outlined number beside each quick pick. */
function TopPicks() {
  const { data, isPending, error, refetch } = useQuery({ queryKey: qk.featured, queryFn: () => matchesApi.featured(6), refetchInterval: 60_000 });
  if (isPending) return <ListSkeleton rows={2} className="h-24" />;
  if (error) return <ErrorState error={error} retry={() => void refetch()} />;
  if (data.length === 0) return <EmptyState title="No picks open right now" hint="New picks appear as soon as the next match is listed." />;
  return (
    <ol className="grid gap-2 sm:grid-cols-2">
      {data.map(({ match, market }, i) => (
        <li key={market.id} className="flex items-center gap-1">
          <span aria-hidden className="font-display w-9 shrink-0 text-center text-5xl font-extrabold text-transparent [-webkit-text-stroke:1.5px_var(--primary)]">
            {i + 1}
          </span>
          <Card className="min-w-0 flex-1 gap-2 p-2.5">
            <Link href={`/matches/${match.id}`} className="min-w-0 hover:underline">
              <p className="font-display truncate text-sm font-bold leading-tight">{marketQuestion(market)}</p>
              <p className="truncate text-[11px] font-semibold text-muted-foreground">{match.teams.map((t) => t.name).join(" vs ")}</p>
            </Link>
            <div className="flex gap-2">
              {market.selections.map((s) => (
                <OddsButton key={s.id} market={market} selection={s} matchTitle={match.title} label={match.teams.find((t) => t.key === s.teamKey)?.shortName ?? s.name} />
              ))}
            </div>
          </Card>
        </li>
      ))}
    </ol>
  );
}

export function HomeView() {
  const { data: me } = useMe();
  const { data: wallet } = useWallet(Boolean(me));
  const live = useQuery({ queryKey: qk.matches("live"), queryFn: () => matchesApi.list("live"), refetchInterval: 30_000 });
  const upcoming = useQuery({ queryKey: qk.matches("upcoming"), queryFn: () => matchesApi.list("upcoming", 12), refetchInterval: 60_000 });
  const recent = useQuery({ queryKey: qk.matches("recent"), queryFn: () => matchesApi.list("recent", 6), refetchInterval: 120_000 });
  const featured = useQuery({ queryKey: qk.featured, queryFn: () => matchesApi.featured(6), refetchInterval: 60_000 });
  useLiveList([...(live.data ?? []).map((m) => m.id), ...(featured.data ?? []).map((f) => f.match.id)]);

  return (
    <div className="space-y-5">
      <HeroCarousel match={live.data?.[0] ?? upcoming.data?.[0]} wallet={wallet} signedIn={Boolean(me)} />
      <Shortcuts />
      {me && <OpenBetsSummary />}

      <section id="live" className="scroll-mt-20 space-y-2">
        <SectionTitle lead="Live" accent="matches" />
        {live.isPending ? (
          <ListSkeleton rows={1} className="h-40" />
        ) : live.error ? (
          <ErrorState error={live.error} retry={() => void live.refetch()} />
        ) : live.data.length === 0 ? (
          <EmptyState title="No live match right now" hint="Pick an upcoming match below, or come back at the next start time." />
        ) : (
          <div className="scrollbar-none -mx-3 flex snap-x gap-2 overflow-x-auto px-3 sm:-mx-0 sm:px-0">
            {live.data.map((m) => (
              <MatchPoster key={m.id} match={m} logo={56} className="w-72 shrink-0 snap-start" />
            ))}
          </div>
        )}
      </section>

      <section className="space-y-2">
        <SectionTitle lead="Top" accent="picks" />
        <TopPicks />
      </section>

      <section className="space-y-2">
        <SectionTitle lead="Coming" accent="up" />
        {upcoming.isPending ? (
          <ListSkeleton rows={2} className="h-32" />
        ) : upcoming.error ? (
          <ErrorState error={upcoming.error} retry={() => void upcoming.refetch()} />
        ) : upcoming.data.length === 0 ? (
          <EmptyState title="No matches listed yet" />
        ) : (
          <div className="grid grid-cols-2 gap-2 xl:grid-cols-3">
            {upcoming.data.map((m) => (
              <MatchPoster key={m.id} match={m} />
            ))}
          </div>
        )}
      </section>

      {(recent.data?.length ?? 0) > 0 && (
        <section className="space-y-2">
          <SectionTitle lead="Recent" accent="results" />
          <div className="grid grid-cols-2 gap-2 xl:grid-cols-3">
            {recent.data?.map((m) => (
              <MatchPoster key={m.id} match={m} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
