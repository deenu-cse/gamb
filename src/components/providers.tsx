"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { Toaster } from "sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useMe } from "@/hooks/use-auth";
import { useSlipMarketsLive } from "@/hooks/use-live-match";
import { useUserRealtime } from "@/hooks/use-user-realtime";
import { ApiError, onSessionLost } from "@/lib/api/client";
import { qk } from "@/lib/query-keys";
import { isProtected } from "@/lib/routes";
import { useBetSlip } from "@/stores/betslip";
import { applyTheme } from "./theme-script";
import { SessionReminder } from "./session-reminder";

function makeClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 15_000,
        refetchOnWindowFocus: true,
        // Client errors (4xx) won't fix themselves on retry.
        retry: (count, err) => !(err instanceof ApiError && err.status >= 400 && err.status < 500) && count < 2,
      },
      mutations: { retry: false },
    },
  });
}

let browserClient: QueryClient | undefined;
function getQueryClient(): QueryClient {
  if (typeof window === "undefined") return makeClient();
  browserClient ??= makeClient();
  return browserClient;
}

/** Things that need the signed-in user: realtime channel, theme preference, session reminder. */
function SessionEffects() {
  const { data: me } = useMe();
  const router = useRouter();
  const pathname = usePathname();
  // The route guard only runs on navigation, so a session that dies on an open page lands here.
  useEffect(() => onSessionLost(() => isProtected(pathname) && router.replace(`/login?next=${encodeURIComponent(pathname)}`)), [router, pathname]);
  useUserRealtime(Boolean(me));
  useSlipMarketsLive();
  useEffect(() => {
    if (me?.preferences.theme) applyTheme(me.preferences.theme);
  }, [me?.preferences.theme]);
  return me?.responsiblePlay.sessionReminderMinutes ? <SessionReminder minutes={me.responsiblePlay.sessionReminderMinutes} /> : null;
}

export function Providers({ children }: { children: ReactNode }) {
  const [client] = useState(getQueryClient);
  useEffect(() => onSessionLost(() => client.setQueryData(qk.me, null)), [client]);
  useEffect(() => {
    void useBetSlip.persist.rehydrate();
  }, []);
  return (
    <QueryClientProvider client={client}>
      <TooltipProvider delayDuration={200}>
        {children}
        <SessionEffects />
        <Toaster theme="dark" position="top-center" richColors closeButton />
      </TooltipProvider>
    </QueryClientProvider>
  );
}
