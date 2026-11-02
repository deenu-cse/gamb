"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { ApiError } from "@/lib/api/client";
import { authApi } from "@/lib/api/endpoints";
import type { User } from "@/lib/api/types";
import { qk } from "@/lib/query-keys";

/** The logged-in user, or null when signed out. Never throws for "not logged in". */
export function useMe() {
  return useQuery<User | null>({
    queryKey: qk.me,
    queryFn: async () => {
      try {
        return await authApi.me();
      } catch (err) {
        if (err instanceof ApiError && err.status === 401) return null;
        throw err;
      }
    },
    staleTime: 60_000,
    retry: (count, err) => !(err instanceof ApiError && err.status < 500) && count < 2,
  });
}

/** After login/register/google: seed the cache and go where the user was heading. */
export function useSignedIn() {
  const qc = useQueryClient();
  const router = useRouter();
  return (user: User, next?: string | null) => {
    qc.setQueryData(qk.me, user);
    void qc.invalidateQueries({ queryKey: qk.wallet });
    const dest = next && next.startsWith("/") && !next.startsWith("//") ? next : "/";
    router.replace(dest);
    router.refresh();
  };
}

export function useLogout() {
  const qc = useQueryClient();
  const router = useRouter();
  return useMutation({
    mutationFn: async (all: boolean) => {
      await (all ? authApi.logoutAll() : authApi.logout());
    },
    onSettled: () => {
      qc.setQueryData(qk.me, null);
      qc.removeQueries({ predicate: (q) => !["matches", "match", "markets", "featured", "status"].includes(String(q.queryKey[0])) });
      router.replace("/login");
      router.refresh();
    },
  });
}
