"use client";

import { useQuery } from "@tanstack/react-query";
import { walletApi } from "@/lib/api/endpoints";
import { qk } from "@/lib/query-keys";

/** Wallet summary. Kept fresh by `wallet:update` over the user socket. */
export function useWallet(enabled = true) {
  return useQuery({ queryKey: qk.wallet, queryFn: walletApi.get, enabled, staleTime: 30_000 });
}
