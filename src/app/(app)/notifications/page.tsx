"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Bell } from "lucide-react";
import { useNotifications } from "@/components/layout/notifications-bell";
import { EmptyState, ErrorState, ListSkeleton, PageTitle } from "@/components/common/states";
import { Button } from "@/components/ui/button";
import { notificationsApi } from "@/lib/api/endpoints";
import { relativeTime } from "@/lib/format";
import { qk } from "@/lib/query-keys";
import { cn } from "@/lib/utils";

export default function NotificationsPage() {
  const qc = useQueryClient();
  const { data, isPending, error, refetch } = useNotifications();
  const refresh = () => qc.invalidateQueries({ queryKey: qk.notifications });
  const read = useMutation({ mutationFn: notificationsApi.read, onSuccess: refresh });
  const readAll = useMutation({ mutationFn: notificationsApi.readAll, onSuccess: refresh });
  const unread = Number(data?.meta.unread ?? 0);
  return (
    <div>
      <div className="flex items-start justify-between gap-2">
        <PageTitle>Notifications</PageTitle>
        {unread > 0 && (
          <Button variant="outline" size="sm" onClick={() => readAll.mutate()}>
            Mark all read
          </Button>
        )}
      </div>
      {isPending ? (
        <ListSkeleton rows={4} className="h-16" />
      ) : error ? (
        <ErrorState error={error} retry={() => void refetch()} />
      ) : data.data.length === 0 ? (
        <EmptyState icon={Bell} title="Nothing yet" hint="Bet results, free tokens and account changes will show up here." />
      ) : (
        <ul className="divide-y rounded-lg border bg-card">
          {data.data.map((n) => (
            <li key={n.id}>
              <button type="button" disabled={n.read} onClick={() => read.mutate(n.id)} className={cn("block w-full px-3 py-2.5 text-left text-sm", !n.read && "bg-primary/5 hover:bg-primary/10")}>
                <span className="flex justify-between gap-3">
                  <span className="font-medium">{n.title}</span>
                  <span className="shrink-0 text-xs text-muted-foreground">{relativeTime(n.createdAt)}</span>
                </span>
                <span className="block text-muted-foreground">{n.body}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
