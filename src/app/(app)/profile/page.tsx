"use client";

import { ErrorState, ListSkeleton, PageTitle } from "@/components/common/states";
import { AccountSection, PasswordSection, PreferencesSection } from "@/components/profile/account-sections";
import { ResponsiblePlaySection } from "@/components/profile/responsible-play";
import { SessionsSection } from "@/components/profile/sessions-section";
import { WhatsAppSection } from "@/components/profile/whatsapp-section";
import { useLogout, useMe } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { ACCOUNT_LINKS } from "@/components/layout/user-menu";
import Link from "next/link";

export default function ProfilePage() {
  const { data: me, isPending, error, refetch } = useMe();
  const logout = useLogout();
  if (isPending) return <ListSkeleton rows={4} className="h-32" />;
  if (error) return <ErrorState error={error} retry={() => void refetch()} />;
  if (!me) return <ErrorState error={new Error("Your session has ended. Please log in again.")} />;
  return (
    <div className="space-y-3">
      <PageTitle>Profile &amp; settings</PageTitle>
      {/* Phones have no account menu in the header, so its pages are listed here. */}
      <nav aria-label="Account" className="grid grid-cols-2 gap-2 md:hidden">
        {ACCOUNT_LINKS.filter((l) => l.href !== "/profile").map(({ href, label, icon: Icon }) => (
          <Link key={href} href={href} className="flex items-center gap-2 rounded-xl bg-card px-3 py-2.5 text-sm font-bold ring-1 ring-foreground/10">
            <Icon className="size-4 text-primary" aria-hidden />
            {label}
          </Link>
        ))}
      </nav>
      <AccountSection user={me} />
      <WhatsAppSection user={me} />
      <PreferencesSection user={me} />
      <ResponsiblePlaySection user={me} />
      <SessionsSection />
      <PasswordSection user={me} />
      <Button variant="outline" className="w-full md:hidden" onClick={() => logout.mutate(false)}>
        Log out
      </Button>
    </div>
  );
}
