import type { Metadata } from "next";
import { BetsView } from "@/components/bets/bets-view";

export const metadata: Metadata = { title: "My bets" };

export default function BetsPage() {
  return <BetsView />;
}
