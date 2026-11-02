"use client";

import { io, type ManagerOptions, type Socket, type SocketOptions } from "socket.io-client";
import { API_PROXY } from "@/lib/api/client";
import { useConnection } from "@/stores/connection";

const SOCKET_URL = (process.env.NEXT_PUBLIC_SOCKET_URL ?? process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000").replace(/\/$/, "");

const common: Partial<ManagerOptions & SocketOptions> = {
  withCredentials: true, // the httpOnly access cookie authenticates /user
  transports: ["websocket", "polling"],
  reconnection: true,
  reconnectionDelay: 500,
  reconnectionDelayMax: 8000,
  autoConnect: false,
};

/**
 * In proxy mode the login cookies belong to this site, so the signed-in socket has to reach the API
 * through it too. Rewrites can't carry WebSockets, so it polls. The public /live socket needs no
 * cookie and stays a direct WebSocket.
 */
const signedIn: { base: string; options: Partial<ManagerOptions & SocketOptions> } = API_PROXY
  ? { base: "", options: { ...common, transports: ["polling"], addTrailingSlash: false } }
  : { base: SOCKET_URL, options: common };

let live: Socket | null = null;
let user: Socket | null = null;
const rooms = new Map<string, number>();

/** Public namespace: match and market rooms. Rooms are re-joined automatically after a reconnect. */
export function liveSocket(): Socket {
  if (live) return live;
  live = io(`${SOCKET_URL}/live`, common);
  const status = useConnection.getState().set;
  live.on("connect", () => {
    status({ live: "connected" });
    if (rooms.size > 0) live?.emit("subscribe", { rooms: [...rooms.keys()] });
  });
  live.on("disconnect", (reason) => status({ live: reason === "io client disconnect" ? "offline" : "reconnecting" }));
  live.io.on("reconnect_attempt", () => status({ live: "reconnecting" }));
  live.io.on("reconnect_failed", () => status({ live: "offline" }));
  live.connect();
  return live;
}

/** Ref-counted room subscription; returns the unsubscribe function. */
export function subscribeRooms(names: string[]): () => void {
  const s = liveSocket();
  const fresh: string[] = [];
  for (const r of names) {
    const n = rooms.get(r) ?? 0;
    rooms.set(r, n + 1);
    if (n === 0) fresh.push(r);
  }
  if (fresh.length > 0 && s.connected) s.emit("subscribe", { rooms: fresh });
  return () => {
    const gone: string[] = [];
    for (const r of names) {
      const n = (rooms.get(r) ?? 1) - 1;
      if (n <= 0) {
        rooms.delete(r);
        gone.push(r);
      } else rooms.set(r, n);
    }
    if (gone.length > 0 && s.connected) s.emit("unsubscribe", { rooms: gone });
  };
}

/** Authenticated namespace: wallet, bets, notifications for the logged-in user. */
export function connectUserSocket(): Socket {
  if (user) return user;
  user = io(`${signedIn.base}/user`, signedIn.options);
  const status = useConnection.getState().set;
  user.on("connect", () => status({ user: "connected" }));
  user.on("disconnect", () => status({ user: "reconnecting" }));
  user.on("connect_error", () => status({ user: "reconnecting" }));
  user.connect();
  return user;
}

export function disconnectUserSocket(): void {
  user?.removeAllListeners();
  user?.disconnect();
  user = null;
  useConnection.getState().set({ user: "anonymous" });
}
