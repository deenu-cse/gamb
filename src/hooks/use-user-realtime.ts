"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { toast } from "sonner";
import { authApi } from "@/lib/api/endpoints";
import type { Bet, Notification, Wallet } from "@/lib/api/types";
import { formatTokens } from "@/lib/format";
import { qk } from "@/lib/query-keys";
import { connectUserSocket, disconnectUserSocket } from "@/lib/socket";

/**
 * While signed in: wallet, bets and notifications arrive over `/user`. If the handshake is refused
 * because the 15-minute access cookie expired, refresh the session and reconnect (with backoff).
 */
export function useUserRealtime(signedIn: boolean): void {
  const qc = useQueryClient();
  useEffect(() => {
    if (!signedIn) {
      disconnectUserSocket();
      return;
    }
    const socket = connectUserSocket();
    let attempt = 0;
    let retry: ReturnType<typeof setTimeout> | undefined;

    const onWallet = (w: Wallet) => qc.setQueryData(qk.wallet, w);
    const onBet = (bet: Bet) => {
      void qc.invalidateQueries({ queryKey: qk.betsAll });
      void qc.invalidateQueries({ queryKey: qk.positionsAll });
      if (bet.status === "ACCEPTED" && bet.acceptAt) toast.success("Bet accepted", { description: bet.legs[0]?.selectionName });
      if (bet.status === "REJECTED") toast.error("Bet not accepted", { description: "Things changed while we were confirming your bet. Your tokens were returned." });
    };
    const onNotification = (n: Notification) => {
      void qc.invalidateQueries({ queryKey: qk.notifications });
      if (n.type === "TOKEN_REQUEST") void qc.invalidateQueries({ queryKey: qk.tokenRequests });
      if (n.type === "WITHDRAWAL") {
        void qc.invalidateQueries({ queryKey: qk.withdrawals });
        void qc.invalidateQueries({ queryKey: qk.wallet });
      }
      if (n.type === "BET_SETTLED") {
        const payout = Number(n.data?.payout ?? 0);
        (n.title === "Bet won" ? toast.success : toast)(n.title, { description: payout > 0 ? `${formatTokens(payout)} tokens returned` : n.body });
      } else if (n.type !== "BET_REJECTED") {
        toast(n.title, { description: n.body });
      }
    };
    const onConnected = () => {
      attempt = 0;
      void qc.invalidateQueries({ queryKey: qk.wallet });
    };
    // The server only drops a socket like this when an admin ended the session or suspended the account.
    const onDisconnect = (reason: string) => {
      if (reason === "io server disconnect") void qc.invalidateQueries({ queryKey: qk.me });
    };
    const onConnectError = (err: Error) => {
      // Network errors: Socket.IO's own reconnection handles them. A refused handshake doesn't retry by itself.
      if (err.message !== "UNAUTHENTICATED") return;
      clearTimeout(retry);
      attempt += 1;
      const delay = Math.min(15_000, 500 * 2 ** attempt);
      retry = setTimeout(async () => {
        try {
          await authApi.me(); // triggers the silent refresh → fresh access cookie for the handshake
        } catch {
          return; // session is gone; the app's auth state takes over
        }
        socket.connect();
      }, delay);
    };

    socket.on("wallet:update", onWallet);
    socket.on("bet:update", onBet);
    socket.on("notification:new", onNotification);
    socket.on("connect", onConnected);
    socket.on("disconnect", onDisconnect);
    socket.on("connect_error", onConnectError);
    return () => {
      clearTimeout(retry);
      socket.off("wallet:update", onWallet);
      socket.off("bet:update", onBet);
      socket.off("notification:new", onNotification);
      socket.off("connect", onConnected);
      socket.off("disconnect", onDisconnect);
      socket.off("connect_error", onConnectError);
    };
  }, [signedIn, qc]);
}
