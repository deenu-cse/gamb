"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Bell } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { notificationsApi } from "@/lib/api/endpoints";
import { relativeTime } from "@/lib/format";
import { qk } from "@/lib/query-keys";
import { cn } from "@/lib/utils";

export function useNotifications() {
  return useQuery({ queryKey: qk.notifications, queryFn: () => notificationsApi.list(), staleTime: 30_000 });
}

export function NotificationsBell() {
  const qc = useQueryClient();
  const { data } = useNotifications();
  const unread = Number(data?.meta.unread ?? 0);
  const readAll = useMutation({ mutationFn: notificationsApi.readAll, onSuccess: () => qc.invalidateQueries({ queryKey: qk.notifications }) });
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" aria-label={unread ? `Notifications, ${unread} unread` : "Notifications"} className="relative">
          <Bell className="size-5" aria-hidden />
          {unread > 0 && (
            <span className="tabular absolute -right-0.5 -top-0.5 grid min-w-4 place-items-center rounded-full bg-down px-1 text-[10px] font-bold text-white">
              {unread > 9 ? "9+" : unread}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 p-0">
        <div className="flex items-center justify-between border-b px-3 py-2">
          <span className="text-sm font-semibold">Notifications</span>
          {unread > 0 && (
            <button className="text-xs text-primary hover:underline" onClick={() => readAll.mutate()}>
              Mark all read
            </button>
          )}
        </div>
        <ul className="max-h-80 overflow-y-auto">
          {data?.data.length ? (
            data.data.slice(0, 8).map((n) => (
              <li key={n.id} className={cn("border-b px-3 py-2 text-sm last:border-0", !n.read && "bg-primary/5")}>
                <p className="font-medium">{n.title}</p>
                <p className="text-xs text-muted-foreground">{n.body}</p>
                <p className="mt-0.5 text-[11px] text-muted-foreground">{relativeTime(n.createdAt)}</p>
              </li>
            ))
          ) : (
            <li className="px-3 py-6 text-center text-sm text-muted-foreground">No notifications yet</li>
          )}
        </ul>
        <Link href="/notifications" className="block border-t px-3 py-2 text-center text-xs text-primary hover:underline">
          See all
        </Link>
      </PopoverContent>
    </Popover>
  );
}
