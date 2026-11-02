"use client";

import { useQuery } from "@tanstack/react-query";
import { Wrench } from "lucide-react";
import { statusApi } from "@/lib/api/endpoints";
import { qk } from "@/lib/query-keys";

export function MaintenanceBanner() {
  const { data } = useQuery({ queryKey: qk.status, queryFn: statusApi.get, refetchInterval: 60_000, staleTime: 30_000 });
  if (!data?.maintenance.enabled) return null;
  return (
    <div role="alert" className="flex items-center justify-center gap-2 bg-amber-500/15 px-4 py-2 text-sm text-amber-300">
      <Wrench className="size-4" aria-hidden />
      {data.maintenance.message || "Betting is paused for maintenance. You can still browse matches."}
    </div>
  );
}
