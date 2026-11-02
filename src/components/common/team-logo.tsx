import Image from "next/image";
import type { TeamRef } from "@/lib/api/types";
import { logoAt, teamColor } from "@/lib/team-art";
import { cn } from "@/lib/utils";

type LogoTeam = Pick<TeamRef, "name" | "shortName" | "logoUrl"> & { key?: string };

/** The short name on the team's colour sits behind the logo, so a slow or missing image never leaves a blank disc. */
export function TeamLogo({ team, size = 28, ringed = false, className }: { team: LogoTeam; size?: number; ringed?: boolean; className?: string }) {
  return (
    <span
      aria-hidden
      className={cn("font-display relative grid shrink-0 place-items-center overflow-hidden rounded-full font-extrabold text-white", ringed && "shadow-lg ring-3 ring-primary", className)}
      style={{ width: size, height: size, fontSize: Math.max(9, size * 0.32), backgroundColor: teamColor(team.key ?? team.name) }}
    >
      {team.shortName.slice(0, 3)}
      {team.logoUrl && <Image src={logoAt(team.logoUrl, size)} alt="" width={size} height={size} unoptimized className="absolute inset-0 size-full object-cover" />}
    </span>
  );
}
