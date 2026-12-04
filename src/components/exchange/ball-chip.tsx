import type { Ball } from "@/lib/api/types";
import { cn } from "@/lib/utils";

const BALL_TONE: Record<string, string> = {
  W: "bg-down text-white",
  "6": "btn-gold",
  "4": "bg-chart-1 text-white",
  "•": "bg-muted text-muted-foreground",
};

/** What a delivery shows in a circle: W, wd, nb, 2lb, 1b, a dot, or the runs off the bat. */
export function ballCode(b: Pick<Ball, "wicket" | "extras" | "runsBat">): string {
  if (b.wicket) return "W";
  if (b.extras.wides > 0) return "wd";
  if (b.extras.noBalls > 0) return "nb";
  if (b.extras.legByes > 0) return `${b.extras.legByes}lb`;
  if (b.extras.byes > 0) return `${b.extras.byes}b`;
  return b.runsBat === 0 ? "•" : String(b.runsBat);
}

export function BallChip({ code, className }: { code: string; className?: string }) {
  return <span className={cn("tabular grid size-7 shrink-0 place-items-center rounded-full text-xs font-extrabold", BALL_TONE[code] ?? "bg-accent text-accent-foreground", className)}>{code}</span>;
}
