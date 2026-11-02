"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { MonitorSmartphone } from "lucide-react";
import { toast } from "sonner";
import { ErrorState, ListSkeleton } from "@/components/common/states";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useLogout } from "@/hooks/use-auth";
import { errorMessage } from "@/lib/api/client";
import { usersApi } from "@/lib/api/endpoints";
import { relativeTime } from "@/lib/format";
import { qk } from "@/lib/query-keys";
import { Section } from "./account-sections";

function device(ua: string | null): string {
  if (!ua) return "Unknown device";
  const browser = /Edg\//.test(ua) ? "Edge" : /Chrome\//.test(ua) ? "Chrome" : /Firefox\//.test(ua) ? "Firefox" : /Safari\//.test(ua) ? "Safari" : "Browser";
  const os = /Windows/.test(ua) ? "Windows" : /Android/.test(ua) ? "Android" : /iPhone|iPad/.test(ua) ? "iOS" : /Mac OS/.test(ua) ? "macOS" : /Linux/.test(ua) ? "Linux" : "";
  return os ? `${browser} on ${os}` : browser;
}

export function SessionsSection() {
  const qc = useQueryClient();
  const logout = useLogout();
  const { data, isPending, error, refetch } = useQuery({ queryKey: qk.sessions, queryFn: usersApi.sessions });
  const revoke = useMutation({
    mutationFn: usersApi.revokeSession,
    onSuccess: () => {
      toast.success("Device signed out");
      void qc.invalidateQueries({ queryKey: qk.sessions });
    },
    onError: (err) => toast.error(errorMessage(err)),
  });
  return (
    <Section title="Active sessions" hint="Devices signed in to your account.">
      {isPending ? (
        <ListSkeleton rows={2} className="h-10" />
      ) : error ? (
        <ErrorState error={error} retry={() => void refetch()} />
      ) : (
        <ul className="divide-y text-sm">
          {data.map((s) => (
            <li key={s.id} className="flex items-center gap-3 py-2">
              <MonitorSmartphone className="size-4 shrink-0 text-muted-foreground" aria-hidden />
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">{device(s.userAgent)}</p>
                <p className="text-xs text-muted-foreground">
                  {s.ip ?? "Unknown IP"} · active {relativeTime(s.lastUsedAt)}
                </p>
              </div>
              {s.current ? (
                <Badge variant="secondary">This device</Badge>
              ) : (
                <Button variant="ghost" size="sm" disabled={revoke.isPending} onClick={() => revoke.mutate(s.id)}>
                  Sign out
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}
      <Button variant="outline" size="sm" className="w-fit" disabled={logout.isPending} onClick={() => logout.mutate(true)}>
        Log out of all devices
      </Button>
    </Section>
  );
}
