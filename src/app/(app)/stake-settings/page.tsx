import type { Metadata } from "next";
import { StakeSettings } from "@/components/account/stake-settings";

export const metadata: Metadata = { title: "Stake settings" };

export default function StakeSettingsPage() {
  return <StakeSettings />;
}
