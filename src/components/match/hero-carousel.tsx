"use client";

import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Art, type ArtName } from "@/components/common/art";
import { TeamLogo } from "@/components/common/team-logo";
import type { MatchSummary, Wallet } from "@/lib/api/types";
import { formatTokens } from "@/lib/format";
import { cn } from "@/lib/utils";
import { Countdown, isLive, StatusBadge } from "./match-bits";
import { PosterBackdrop, VsBadge } from "./match-poster";

const SLIDE_MS = 6000;
const SLIDE = "on-art relative flex h-44 w-full shrink-0 snap-center overflow-hidden rounded-3xl text-white shadow-xl ring-1 ring-white/20 sm:h-52";

function Cta({ children }: { children: ReactNode }) {
  return (
    <span className="btn-game sheen mt-auto inline-flex w-fit items-center gap-1 rounded-xl px-4 py-2 text-sm uppercase tracking-wide">
      {children} <ChevronRight className="size-4" aria-hidden />
    </span>
  );
}

function MatchSlide({ match }: { match: MatchSummary }) {
  const [a, b] = match.teams;
  return (
    <Link href={`/matches/${match.id}`} className={SLIDE}>
      <PosterBackdrop teams={match.teams} />
      <div className="relative flex w-full flex-col p-3 sm:p-4">
        <div className="flex items-center justify-between gap-2">
          <span className="font-display rounded-full bg-black/60 px-2.5 py-0.5 text-xs font-extrabold uppercase tracking-wide">{isLive(match.status) ? "Live now" : "Next match"}</span>
          <StatusBadge match={match} />
        </div>
        <div className="flex flex-1 items-center justify-center gap-4">
          {a && <TeamLogo team={a} size={66} ringed />}
          <VsBadge size={40} />
          {b && <TeamLogo team={b} size={66} ringed />}
        </div>
        <div className="flex items-end justify-between gap-2">
          <div className="min-w-0">
            <p className="font-display truncate text-lg font-extrabold leading-tight drop-shadow">{match.teams.map((t) => t.shortName).join(" vs ")}</p>
            <p className="truncate text-xs font-bold drop-shadow">{match.status === "UPCOMING" ? <Countdown to={match.startTime} /> : match.statusText}</p>
          </div>
          <Cta>Play now</Cta>
        </div>
      </div>
    </Link>
  );
}

function PromoSlide({ href, art, title, body, cta, background }: { href: string; art: ArtName; title: string; body: string; cta: string; background: string }) {
  return (
    <Link href={href} className={SLIDE} style={{ background }}>
      <div className="relative z-10 flex w-3/5 flex-col p-4">
        <p className="font-display text-2xl font-extrabold uppercase leading-none drop-shadow">{title}</p>
        <p className="mt-1.5 text-sm font-bold leading-snug drop-shadow">{body}</p>
        <Cta>{cta}</Cta>
      </div>
      <Art name={art} size={150} className="absolute -right-2 bottom-1 rotate-6 drop-shadow-2xl sm:right-6" />
      <Art name="gem" size={26} className="absolute right-[38%] top-4 rotate-12 opacity-90" />
    </Link>
  );
}

/** Promo slides use real data only: the bonus line shows the amount the wallet actually offers. */
export function HeroCarousel({ match, wallet, signedIn }: { match: MatchSummary | undefined; wallet: Wallet | undefined; signedIn: boolean }) {
  const rail = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const bonus = wallet?.dailyBonus.amount ?? 0;

  const slides = [
    match && <MatchSlide key="match" match={match} />,
    <PromoSlide
      key="bonus"
      href={signedIn ? "/wallet" : "/register"}
      art="gift"
      title="Free tokens"
      body={signedIn ? (bonus > 0 ? `Claim ${formatTokens(bonus)} tokens every day` : "See your tokens and rewards") : "Sign up and start with free play tokens"}
      cta={signedIn ? "Open wallet" : "Sign up"}
      background="linear-gradient(120deg, #c2185b, #7b1fa2 70%)"
    />,
    <PromoSlide key="top" href="/leaderboard" art="trophy" title="Be number one" body="See who won the most tokens this week" cta="Top players" background="linear-gradient(120deg, #e65100, #b71c6b 80%)" />,
    <PromoSlide key="compare" href="/compare" art="bat" title="Pick smarter" body="Compare two teams or players side by side" cta="Compare" background="linear-gradient(120deg, #00838f, #1a237e 80%)" />,
  ].filter(Boolean);

  useEffect(() => {
    if (paused || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => {
      const el = rail.current;
      if (!el) return;
      const next = (Math.round(el.scrollLeft / el.clientWidth) + 1) % slides.length;
      el.scrollTo({ left: next * el.clientWidth, behavior: "smooth" });
    }, SLIDE_MS);
    return () => clearInterval(t);
  }, [paused, slides.length]);

  return (
    <section aria-label="Highlights" onPointerEnter={() => setPaused(true)} onPointerLeave={() => setPaused(false)} onFocus={() => setPaused(true)} onBlur={() => setPaused(false)}>
      <div
        ref={rail}
        onScroll={(e) => setActive(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}
        className="scrollbar-none flex snap-x snap-mandatory gap-0 overflow-x-auto"
      >
        {slides}
      </div>
      <div className="mt-2 flex justify-center gap-1.5" aria-hidden>
        {slides.map((_, i) => (
          <span key={i} className={cn("h-1.5 rounded-full transition-all", i === active ? "w-5 bg-primary" : "w-1.5 bg-muted-foreground/40")} />
        ))}
      </div>
    </section>
  );
}
