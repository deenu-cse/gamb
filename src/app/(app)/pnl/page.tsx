import type { Metadata } from "next";
import { PnlView } from "@/components/account/pnl-view";

export const metadata: Metadata = { title: "Betting profit & loss" };

export default function PnlPage() {
  return <PnlView />;
}
