"use client";

import { cn } from "@/lib/utils";

/**
 * One clickable price in exchange colours: blue to back (or Yes), pink to lay (or No).
 * `sub` is the small line under the price: a rate for sessions, or a limit.
 */
export function PriceCell({
  tone,
  main,
  sub,
  label,
  onClick,
  disabled,
  picked,
  className,
}: {
  tone: "back" | "lay";
  main: string;
  sub?: string;
  /** Accessible name, e.g. "Back India at 1.85". */
  label: string;
  onClick: () => void;
  disabled?: boolean;
  picked?: boolean;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      aria-pressed={picked}
      className={cn(
        "flex h-11 min-w-0 flex-col items-center justify-center rounded-md px-1 text-[#141414] transition-[filter,box-shadow] disabled:cursor-not-allowed",
        tone === "back" ? "bg-back" : "bg-lay",
        !disabled && "hover:brightness-95",
        picked && "ring-2 ring-primary ring-offset-1 ring-offset-card",
        className,
      )}
    >
      <span className="tabular text-sm font-extrabold leading-none">{main}</span>
      {sub && <span className="tabular mt-0.5 text-[10px] font-semibold leading-none opacity-75">{sub}</span>}
    </button>
  );
}

/** An empty depth cell: same shape as a price, nothing to click. */
export function EmptyCell({ tone, className }: { tone: "back" | "lay"; className?: string }) {
  return <span aria-hidden className={cn("h-11 rounded-md", tone === "back" ? "bg-back-soft" : "bg-lay-soft", className)} />;
}

/** Covers a row's prices while betting is paused, in the exchange style. */
export function SuspendedOverlay({ text = "SUSPENDED" }: { text?: string }) {
  return (
    <div className="absolute inset-0 z-10 grid place-items-center rounded-md bg-gradient-to-r from-back to-lay text-xs font-extrabold tracking-wide text-[#141414]">
      {text}
    </div>
  );
}
