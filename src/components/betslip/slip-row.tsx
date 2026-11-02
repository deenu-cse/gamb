"use client";

import { ArrowDown, ArrowUp, Lock, X } from "lucide-react";
import { useId } from "react";
import { Input } from "@/components/ui/input";
import { useOddsFormat } from "@/hooks/use-odds-format";
import { formatTokens, parseTokens, potentialReturn, SUSPEND_LABEL } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { SlipSelection } from "@/stores/betslip";

const QUICK = [10, 50, 100, 500];

export function StakeField({ value, onChange, available, label = "Tokens to bet" }: { value: string; onChange: (v: string) => void; available?: number; label?: string }) {
  // The slip renders twice (desktop panel and phone sheet), so a fixed id would point the label at the hidden copy.
  const id = useId();
  const add = (tokens: number) => {
    const current = parseTokens(value) ?? 0;
    onChange(String((current + tokens * 100) / 100));
  };
  const invalid = value !== "" && parseTokens(value) === null;
  return (
    <div className="mt-2 space-y-1.5">
      <div className="flex items-center gap-2">
        <label htmlFor={id} className="shrink-0 text-xs font-bold text-muted-foreground">
          {label}
        </label>
        <Input
          id={id}
          inputMode="decimal"
          autoComplete="off"
          placeholder="0"
          value={value}
          aria-invalid={invalid}
          onChange={(e) => onChange(e.target.value)}
          className="tabular h-8 flex-1 text-right"
        />
      </div>
      <div className="flex gap-1">
        {QUICK.map((q) => (
          <button key={q} type="button" onClick={() => add(q)} className="tabular flex-1 rounded-lg bg-muted py-1.5 text-xs font-bold hover:bg-accent">
            +{q}
          </button>
        ))}
        {available !== undefined && available > 0 && (
          <button type="button" onClick={() => onChange(String(available / 100))} className="flex-1 rounded-lg bg-muted py-1.5 text-xs font-bold hover:bg-accent">
            Max
          </button>
        )}
      </div>
    </div>
  );
}

export function SlipRow({
  s,
  stake,
  onStake,
  onRemove,
  showStake,
  available,
}: {
  s: SlipSelection;
  stake: string;
  onStake: (v: string) => void;
  onRemove: () => void;
  showStake: boolean;
  available?: number;
}) {
  const fmt = useOddsFormat();
  const open = s.marketStatus === "OPEN";
  const moved = s.odds === s.acceptedOdds ? null : s.odds > s.acceptedOdds ? "up" : "down";
  const units = parseTokens(stake);
  return (
    <li className={cn("rounded-xl bg-muted/60 p-2.5 ring-1 ring-foreground/10", !open && "opacity-70")} data-testid="slip-row">
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-extrabold">
            {s.selectionName}
            {s.line ? ` ${s.line}` : ""}
          </p>
          <p className="truncate text-xs text-muted-foreground">{s.marketName}</p>
          <p className="truncate text-[11px] text-muted-foreground">{s.matchTitle}</p>
        </div>
        <span className={cn("font-display tabular flex items-center gap-0.5 text-base font-extrabold text-primary", moved === "up" && "text-up", moved === "down" && "text-down")}>
          {moved === "up" && <ArrowUp className="size-3" aria-label="Price went up" />}
          {moved === "down" && <ArrowDown className="size-3" aria-label="Price went down" />}
          {fmt(s.odds)}
        </span>
        <button type="button" onClick={onRemove} aria-label={`Remove ${s.selectionName}`} className="rounded p-0.5 text-muted-foreground hover:bg-muted hover:text-foreground">
          <X className="size-4" />
        </button>
      </div>
      {!open && (
        <p className="mt-1.5 flex items-center gap-1 text-xs text-amber-400">
          <Lock className="size-3" aria-hidden />
          {s.marketStatus === "SUSPENDED" ? (SUSPEND_LABEL[s.suspendReason ?? ""] ?? "Paused") : "This question has closed"}
        </p>
      )}
      {showStake && (
        <>
          <StakeField value={stake} onChange={onStake} available={available} />
          {units ? <p className="tabular mt-1 text-right text-xs font-bold text-muted-foreground">You get {formatTokens(potentialReturn(units, s.odds))} if right</p> : null}
        </>
      )}
    </li>
  );
}
