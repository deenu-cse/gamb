import type { Metadata } from "next";
import { LeaderboardView } from "@/components/common/leaderboard-view";

export const metadata: Metadata = { title: "Leaderboard" };

export default function LeaderboardPage() {
  return <LeaderboardView />;
}
