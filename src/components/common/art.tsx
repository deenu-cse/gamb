import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export type ArtName = "ball" | "bat" | "coin" | "gem" | "gift" | "stumps" | "trophy";

/** Original illustrations from public/art. Always decorative, so the text beside them carries the meaning. */
export function Art({ name, size, className }: { name: ArtName; size: number; className?: string }) {
  return <Image src={`/art/${name}.svg`} alt="" width={size} height={size} unoptimized className={cn("object-contain", className)} style={{ width: size, height: size }} />;
}

export function Brand({ size = "md" }: { size?: "md" | "lg" }) {
  const large = size === "lg";
  return (
    <Link href="/" aria-label="Gamb home" className="flex items-center gap-1.5">
      <Art name="ball" size={large ? 38 : 28} />
      <span className={cn("font-display text-gold font-extrabold tracking-wide", large ? "text-4xl" : "text-2xl")}>GAMB</span>
    </Link>
  );
}

/** Two-tone heading with a line running out to the right, used for every home page section. */
export function SectionTitle({ lead, accent, action }: { lead: string; accent: string; action?: ReactNode }) {
  return (
    <div className="flex items-center gap-3">
      <h2 className="font-display shrink-0 text-lg font-extrabold uppercase tracking-wide">
        {lead} <span className="text-gold">{accent}</span>
      </h2>
      <span aria-hidden className="h-px flex-1 bg-gradient-to-r from-primary/60 to-transparent" />
      {action}
    </div>
  );
}
