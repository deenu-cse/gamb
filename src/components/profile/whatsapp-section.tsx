"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { CodeStep, PhoneStep, sandboxOf, WhatsAppMark, type CodeSent } from "@/components/auth/whatsapp-steps";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { statusApi, usersApi } from "@/lib/api/endpoints";
import type { User, UserWhatsapp, WhatsappPrefs, WhatsAppStatus } from "@/lib/api/types";
import { qk } from "@/lib/query-keys";
import { formatPhone, waLink } from "@/lib/whatsapp";
import { Section, useUserMutation } from "./account-sections";

const ALERTS: Array<{ key: keyof WhatsappPrefs; label: string; hint: string }> = [
  { key: "matchReminders", label: "Match reminders", hint: "Shortly before a match you have open predictions on starts." },
  { key: "matchResults", label: "Match results", hint: "When your predictions on a match are settled, with your new balance." },
  { key: "securityAlerts", label: "Sign-in alerts", hint: "When someone logs in to your account with a password or Google." },
  { key: "bonusReminders", label: "Daily bonus", hint: "When your daily bonus is ready to claim." },
];

/** Not linked yet: number, then the code WhatsApp delivers. */
function LinkNumber({ status }: { status: WhatsAppStatus }) {
  const qc = useQueryClient();
  const [code, setCode] = useState<CodeSent | null>(null);
  const [phone, setPhone] = useState("");
  if (!code) {
    return <PhoneStep start={usersApi.whatsappStart} status={status} defaultPhone={phone} submitLabel="Send code to link" onSent={setCode} />;
  }
  return (
    <CodeStep
      code={code}
      status={status}
      start={usersApi.whatsappStart}
      onResent={setCode}
      onBack={() => {
        setPhone(code.phone);
        setCode(null);
      }}
      submitLabel="Link number"
      verify={async (c) => {
        const user = await usersApi.whatsappVerify(code.phone, c);
        qc.setQueryData(qk.me, user);
        toast.success("WhatsApp linked", { description: "You can now log in with a code on WhatsApp." });
      }}
    />
  );
}

/** Linked: the alert switches, and removing the number. */
function Linked({ user, wa, status }: { user: User; wa: UserWhatsapp & { phone: string }; status: WhatsAppStatus | undefined }) {
  const save = useUserMutation((body: { optIn?: boolean; prefs?: Partial<WhatsappPrefs> }) => usersApi.whatsappUpdate(body));
  const unlink = useUserMutation(() => usersApi.whatsappUnlink(), "WhatsApp number removed");
  const canUnlink = user.hasPassword || user.googleLinked;
  const sandbox = sandboxOf(status);
  return (
    <>
      <div className="flex items-center justify-between gap-3">
        <p className="flex items-center gap-2 text-sm">
          <WhatsAppMark />
          <span className="font-semibold">{formatPhone(wa.phone)}</span>
        </p>
        <Button variant="outline" size="sm" disabled={!canUnlink || unlink.isPending} onClick={() => unlink.mutate(undefined)}>
          Remove
        </Button>
      </div>
      {!canUnlink && <p className="text-xs text-muted-foreground">WhatsApp is how you log in. Set a password below before removing it.</p>}
      {wa.optedOut && !wa.optIn && (
        <p className="rounded-lg bg-amber-400/10 px-3 py-2 text-xs text-amber-200">You replied STOP on WhatsApp, so alerts are off. Turn them on here or reply START.</p>
      )}
      <div className="flex items-center justify-between gap-3">
        <Label htmlFor="wa-alerts" className="flex-col items-start gap-0.5">
          Alerts on WhatsApp
          <span className="text-xs font-normal text-muted-foreground">Login codes always come, even with alerts off.</span>
        </Label>
        <Switch id="wa-alerts" checked={wa.optIn} disabled={save.isPending} onCheckedChange={(v) => save.mutate({ optIn: v })} />
      </div>
      {wa.optIn && (
        <div className="space-y-3 border-l-2 border-border pl-3">
          {ALERTS.map(({ key, label, hint }) => (
            <div key={key} className="flex items-center justify-between gap-3">
              <Label htmlFor={`wa-${key}`} className="flex-col items-start gap-0.5">
                {label}
                <span className="text-xs font-normal text-muted-foreground">{hint}</span>
              </Label>
              <Switch id={`wa-${key}`} checked={wa.prefs[key]} disabled={save.isPending} onCheckedChange={(v) => save.mutate({ prefs: { [key]: v } })} />
            </div>
          ))}
        </div>
      )}
      {sandbox && (
        <p className="text-xs text-muted-foreground">
          Test mode: WhatsApp delivers alerts for 24 hours after you last messaged{" "}
          <a href={waLink(sandbox.number, "Hi")} target="_blank" rel="noopener noreferrer" className="font-semibold text-[#25d366] hover:underline">
            {formatPhone(sandbox.number)}
          </a>
          . Send it a &quot;Hi&quot; to keep them coming.
        </p>
      )}
    </>
  );
}

export function WhatsAppSection({ user }: { user: User }) {
  const { data: status } = useQuery({ queryKey: qk.status, queryFn: statusApi.get, staleTime: 60_000 });
  const wa = user.whatsapp;
  const server = status?.whatsapp;
  if (!wa) return null;
  if (wa.phone) {
    return (
      <Section title="WhatsApp">
        <Linked user={user} wa={{ ...wa, phone: wa.phone }} status={server} />
      </Section>
    );
  }
  if (!server?.enabled) return null;
  return (
    <Section title="WhatsApp" hint="Link your number to log in with a code on WhatsApp and get match alerts there.">
      <LinkNumber status={server} />
    </Section>
  );
}
