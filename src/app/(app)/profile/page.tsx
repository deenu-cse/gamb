"use client";

import { ErrorState, ListSkeleton, PageTitle } from "@/components/common/states";
import { AccountSection, PasswordSection, PreferencesSection } from "@/components/profile/account-sections";
import { ResponsiblePlaySection } from "@/components/profile/responsible-play";
import { SessionsSection } from "@/components/profile/sessions-section";
import { useLogout, useMe } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";

export default function ProfilePage() {
  const { data: me, isPending, error, refetch } = useMe();
  const logout = useLogout();
  if (isPending) return <ListSkeleton rows={4} className="h-32" />;
  if (error) return <ErrorState error={error} retry={() => void refetch()} />;
  if (!me) return <ErrorState error={new Error("Your session has ended. Please log in again.")} />;
  return (
    <div className="space-y-3">
      <PageTitle>Profile &amp; settings</PageTitle>
      <AccountSection user={me} />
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
