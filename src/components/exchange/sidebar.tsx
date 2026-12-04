"use client";

import { useQuery } from "@tanstack/react-query";
import { ChevronDown } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Art } from "@/components/common/art";
import { matchesApi } from "@/lib/api/endpoints";
import type { MatchSummary } from "@/lib/api/types";
import { qk } from "@/lib/query-keys";
import { cn } from "@/lib/utils";

function Competition({ name, matches }: { name: string; matches: MatchSummary[] }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(matches.some((m) => pathname === `/matches/${m.id}`));
  return (
    <li>
      <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open} className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs font-bold hover:bg-muted">
        <span className="min-w-0 flex-1 truncate">{name}</span>
        <ChevronDown className={cn("size-3.5 shrink-0 transition-transform", open && "rotate-180")} aria-hidden />
      </button>
      {open && (
        <ul className="pb-1">
          {matches.map((m) => {
            const active = pathname === `/matches/${m.id}`;
            return (
              <li key={m.id}>
                <Link href={`/matches/${m.id}`} aria-current={active ? "page" : undefined} className={cn("block truncate py-1.5 pl-6 pr-3 text-xs text-muted-foreground hover:text-foreground", active && "font-bold text-primary")}>
                  {m.teams.map((t) => t.shortName).join(" v ")}
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </li>
  );
}

/** Left column: in-play and upcoming matches grouped by competition. Shares the home page's caches. */
export function Sidebar() {
  const live = useQuery({ queryKey: qk.matches("live"), queryFn: () => matchesApi.list("live", 50), refetchInterval: 30_000 });
  const upcoming = useQuery({ queryKey: qk.matches("upcoming"), queryFn: () => matchesApi.list("upcoming", 50), refetchInterval: 60_000 });
  const groups = new Map<string, MatchSummary[]>();
  for (const m of [...(live.data ?? []), ...(upcoming.data ?? [])]) {
    const key = m.series.name ?? "Other matches";
    groups.set(key, [...(groups.get(key) ?? []), m]);
  }
  return (
    <nav aria-label="Competitions" className="overflow-hidden rounded-xl bg-card ring-1 ring-foreground/10">
      <p className="flex items-center gap-2 bg-secondary px-3 py-2 text-sm font-extrabold">
        <Art name="ball" size={18} /> Cricket
      </p>
      {groups.size === 0 ? (
        <p className="px-3 py-4 text-xs text-muted-foreground">{live.isPending || upcoming.isPending ? "Loading…" : "No matches listed."}</p>
      ) : (
        <ul className="divide-y">
          {[...groups].map(([name, matches]) => (
            <Competition key={name} name={name} matches={matches} />
          ))}
        </ul>
      )}
    </nav>
  );
}
