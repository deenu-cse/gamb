import { create } from "zustand";

export type ConnectionState = "connecting" | "connected" | "reconnecting" | "offline";

interface ConnectionStore {
  live: ConnectionState;
  user: ConnectionState | "anonymous";
  set: (patch: Partial<Pick<ConnectionStore, "live" | "user">>) => void;
}

export const useConnection = create<ConnectionStore>()((set) => ({
  live: "connecting",
  user: "anonymous",
  set: (patch) => set(patch),
}));
