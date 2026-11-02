"use client";

import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { liveSocket } from "@/lib/socket";
import { cn } from "@/lib/utils";
import { useConnection, type ConnectionState } from "@/stores/connection";
import { useEffect } from "react";

const LABEL: Record<ConnectionState, string> = {
  connecting: "Connecting to live updates…",
  connected: "Live updates connected",
  reconnecting: "Reconnecting to live updates…",
  offline: "Live updates offline. Prices may be out of date.",
};

/** Small realtime health indicator in the header. Rendering it also opens the /live socket. */
export function ConnectionDot() {
  const live = useConnection((s) => s.live);
  useEffect(() => {
    liveSocket();
  }, []);
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span role="status" aria-label={LABEL[live]} className="grid size-6 place-items-center">
          <span className={cn("size-2 rounded-full", live === "connected" && "bg-up", (live === "connecting" || live === "reconnecting") && "animate-pulse bg-amber-400", live === "offline" && "bg-down")} />
        </span>
      </TooltipTrigger>
      <TooltipContent>{LABEL[live]}</TooltipContent>
    </Tooltip>
  );
}
