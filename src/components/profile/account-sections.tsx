"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { MailCheck } from "lucide-react";
import type { ReactNode } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { Field, FormError, SubmitButton } from "@/components/auth/form-bits";
import { passwordRule } from "@/components/auth/register-form";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { errorMessage } from "@/lib/api/client";
import { authApi, usersApi } from "@/lib/api/endpoints";
import type { OddsFormat, Theme, User } from "@/lib/api/types";
import { formatOdds } from "@/lib/format";
import { qk } from "@/lib/query-keys";

export function Section({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <Card className="gap-3 p-4">
      <div>
        <h2 className="text-sm font-semibold">{title}</h2>
        {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
      </div>
      {children}
    </Card>
  );
}

export function useUserMutation<V>(fn: (v: V) => Promise<User>, success?: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: (user) => {
      qc.setQueryData(qk.me, user);
      if (success) toast.success(success);
    },
    onError: (err) => toast.error(errorMessage(err)),
  });
}

const accountSchema = z.object({
  name: z.string().trim().min(2, "Name is too short").max(60),
  avatar: z.union([z.literal(""), z.url("Enter a full https URL").startsWith("https://", "Use an https URL")]),
});

export function AccountSection({ user }: { user: User }) {
  const { register, handleSubmit, formState: { errors } } = useForm<z.infer<typeof accountSchema>>({
    resolver: zodResolver(accountSchema),
    defaultValues: { name: user.name, avatar: user.avatar ?? "" },
  });
  const save = useUserMutation((v: z.infer<typeof accountSchema>) => usersApi.update({ name: v.name, avatar: v.avatar || null }), "Profile saved");
  const resend = useMutation({
    mutationFn: authApi.resendVerification,
    onSuccess: () => toast.success("Verification email sent"),
    onError: (err) => toast.error(errorMessage(err)),
  });
  return (
    <Section title="Account">
      <p className="text-sm text-muted-foreground">
        {user.email} {user.emailVerified ? <span className="text-up">· verified</span> : <span className="text-amber-400">· not verified</span>}
      </p>
      {!user.emailVerified && (
        <Button variant="outline" size="sm" className="w-fit" disabled={resend.isPending} onClick={() => resend.mutate()}>
          <MailCheck /> Resend verification email
        </Button>
      )}
      <form onSubmit={handleSubmit((v) => save.mutate(v))} className="space-y-3" noValidate>
        <Field id="name" label="Display name" error={errors.name} registration={register("name")} hint="Shown on the leaderboard" />
        <Field id="avatar" label="Avatar URL" placeholder="https://…" error={errors.avatar} registration={register("avatar")} />
        <SubmitButton busy={save.isPending}>Save</SubmitButton>
      </form>
    </Section>
  );
}

export function PreferencesSection({ user }: { user: User }) {
  const save = useUserMutation(usersApi.preferences);
  const p = user.preferences;
  return (
    <Section title="Preferences">
      <div className="flex items-center justify-between gap-3">
        <Label htmlFor="odds-format">How prices are shown</Label>
        <Select value={p.oddsFormat} onValueChange={(v) => save.mutate({ oddsFormat: v as OddsFormat })}>
          <SelectTrigger id="odds-format" size="sm" className="w-48">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {(["decimal", "fractional", "american"] as const).map((f) => (
              <SelectItem key={f} value={f}>
                <span className="capitalize">{f}</span> <span className="text-muted-foreground">({formatOdds(250, f)})</span>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="flex items-center justify-between gap-3">
        <Label htmlFor="better-odds" className="flex-col items-start gap-0.5">
          Accept better prices
          <span className="text-xs font-normal text-muted-foreground">If the price goes up before your bet is placed, take it automatically.</span>
        </Label>
        <Switch id="better-odds" checked={p.acceptBetterOdds} onCheckedChange={(v) => save.mutate({ acceptBetterOdds: v })} />
      </div>
      <div className="flex items-center justify-between gap-3">
        <Label htmlFor="theme">Theme</Label>
        <Select value={p.theme} onValueChange={(v) => save.mutate({ theme: v as Theme })}>
          <SelectTrigger id="theme" size="sm" className="w-48">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="dark">Dark</SelectItem>
            <SelectItem value="light">Light</SelectItem>
            <SelectItem value="system">System</SelectItem>
          </SelectContent>
        </Select>
      </div>
    </Section>
  );
}

const passwordSchema = z.object({ currentPassword: z.string(), newPassword: passwordRule });

export function PasswordSection({ user }: { user: User }) {
  const { register, handleSubmit, reset, formState: { errors } } = useForm<z.infer<typeof passwordSchema>>({ resolver: zodResolver(passwordSchema), defaultValues: { currentPassword: "", newPassword: "" } });
  const change = useMutation({
    mutationFn: (v: z.infer<typeof passwordSchema>) => usersApi.changePassword({ newPassword: v.newPassword, ...(user.hasPassword ? { currentPassword: v.currentPassword } : {}) }),
    onSuccess: () => {
      reset();
      toast.success("Password changed", { description: "Other devices have been signed out." });
    },
  });
  return (
    <Section
      title={user.hasPassword ? "Change password" : "Set a password"}
      hint={user.hasPassword ? undefined : user.googleLinked ? "You sign in with Google. Add a password to log in with email too." : "You sign in with WhatsApp. Add a password to log in with email too."}
    >
      <form onSubmit={handleSubmit((v) => change.mutate(v))} className="space-y-3" noValidate>
        <FormError message={change.error ? errorMessage(change.error) : null} />
        {user.hasPassword && <Field id="currentPassword" label="Current password" type="password" autoComplete="current-password" error={errors.currentPassword} registration={register("currentPassword")} />}
        <Field id="newPassword" label="New password" type="password" autoComplete="new-password" error={errors.newPassword} registration={register("newPassword")} />
        <SubmitButton busy={change.isPending}>Update password</SubmitButton>
      </form>
    </Section>
  );
}
