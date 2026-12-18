"use client";

import { ShieldCheck } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useNow } from "@/hooks/use-now";
import { usersApi } from "@/lib/api/endpoints";
import type { User } from "@/lib/api/types";
import { formatDateTime, formatTokens, parseTokens } from "@/lib/format";
import { Section, useUserMutation } from "./account-sections";

function toInput(units: number | null): string {
  return units === null ? "" : String(units / 100);
}

function LimitsForm({ user }: { user: User }) {
  const rp = user.responsiblePlay;
  const [stake, setStake] = useState(toInput(rp.dailyStakeLimit));
  const [loss, setLoss] = useState(toInput(rp.dailyLossLimit));
  const [reminder, setReminder] = useState(rp.sessionReminderMinutes?.toString() ?? "");
  const save = useUserMutation(usersApi.responsiblePlay, "Limits saved");
  const parse = (v: string) => (v.trim() === "" ? null : parseTokens(v));
  const stakeUnits = parse(stake);
  const lossUnits = parse(loss);
  const mins = reminder.trim() === "" ? null : Number(reminder);
  const invalid = (stake !== "" && stakeUnits === null) || (loss !== "" && lossUnits === null) || (mins !== null && (!Number.isInteger(mins) || mins < 5 || mins > 720));
  return (
    <form
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        save.mutate({ dailyStakeLimit: stakeUnits, dailyLossLimit: lossUnits, sessionReminderMinutes: mins });
      }}
    >
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="space-y-1">
          <Label htmlFor="stake-limit">Daily bet limit</Label>
          <Input id="stake-limit" inputMode="decimal" placeholder="No limit" value={stake} onChange={(e) => setStake(e.target.value)} />
        </div>
        <div className="space-y-1">
          <Label htmlFor="loss-limit">Daily loss limit</Label>
          <Input id="loss-limit" inputMode="decimal" placeholder="No limit" value={loss} onChange={(e) => setLoss(e.target.value)} />
        </div>
        <div className="space-y-1">
          <Label htmlFor="reminder">Session reminder (min)</Label>
          <Input id="reminder" inputMode="numeric" placeholder="Off" value={reminder} onChange={(e) => setReminder(e.target.value)} />
        </div>
      </div>
      {rp.pendingIncrease && (
        <p className="text-xs text-amber-400">
          Your limit increase takes effect {formatDateTime(rp.pendingIncrease.effectiveAt)}
          {rp.pendingIncrease.dailyStakeLimit !== undefined && ` (bet: ${rp.pendingIncrease.dailyStakeLimit === null ? "no limit" : formatTokens(rp.pendingIncrease.dailyStakeLimit)})`}
          {rp.pendingIncrease.dailyLossLimit !== undefined && ` (loss: ${rp.pendingIncrease.dailyLossLimit === null ? "no limit" : formatTokens(rp.pendingIncrease.dailyLossLimit)})`}.
        </p>
      )}
      <p className="text-xs text-muted-foreground">Lowering a limit applies straight away. Raising or removing one waits 24 hours.</p>
      <Button type="submit" size="sm" disabled={invalid || save.isPending}>
        Save limits
      </Button>
    </form>
  );
}

function Confirm({ trigger, title, body, action, destructive = false, onConfirm }: { trigger: string; title: string; body: string; action: string; destructive?: boolean; onConfirm: () => void }) {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant={destructive ? "destructive" : "outline"} size="sm">
          {trigger}
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{body}</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="ghost">Cancel</Button>
          </DialogClose>
          <DialogClose asChild>
            <Button variant={destructive ? "destructive" : "default"} onClick={onConfirm}>
              {action}
            </Button>
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function ResponsiblePlaySection({ user }: { user: User }) {
  const takeBreak = useUserMutation(usersApi.takeBreak, "Your break has started");
  const exclude = useUserMutation(usersApi.selfExclude, "Self-exclusion is on");
  const rp = user.responsiblePlay;
  const now = useNow(60_000);
  const onBreak = rp.cooldownUntil && now !== null && new Date(rp.cooldownUntil).getTime() > now ? rp.cooldownUntil : null;
  return (
    <Section title="Responsible play" hint="Play tokens are for fun. These tools help you keep it that way.">
      {user.status === "self_excluded" && (
        <p className="flex items-center gap-2 rounded-md bg-amber-500/10 p-2 text-sm text-amber-300">
          <ShieldCheck className="size-4" aria-hidden /> Self-excluded {rp.selfExcludedUntil ? `until ${formatDateTime(rp.selfExcludedUntil)}` : "permanently"}. Betting and bonuses are off.
        </p>
      )}
      {onBreak && (
        <p className="flex items-center gap-2 rounded-md bg-muted p-2 text-sm">
          <ShieldCheck className="size-4 text-primary" aria-hidden /> On a break until {formatDateTime(onBreak)}.
        </p>
      )}
      <LimitsForm key={user.responsiblePlay.pendingIncrease?.effectiveAt ?? "limits"} user={user} />
      <div className="space-y-2 border-t pt-3">
        <p className="text-sm font-medium">Take a break</p>
        <p className="text-xs text-muted-foreground">No betting or bonuses for the period. A break can be extended, but not shortened.</p>
        <div className="flex flex-wrap gap-2">
          {(["24h", "7d", "30d"] as const).map((d) => (
            <Confirm key={d} trigger={d === "24h" ? "24 hours" : d === "7d" ? "7 days" : "30 days"} title="Start a break?" body="You can't place bets until it ends, and it can't be shortened." action="Start break" onConfirm={() => takeBreak.mutate(d)} />
          ))}
        </div>
      </div>
      <div className="space-y-2 border-t pt-3">
        <p className="text-sm font-medium">Self-exclusion</p>
        <p className="text-xs text-muted-foreground">A longer lock on betting. It can&apos;t be lifted early.</p>
        <div className="flex flex-wrap gap-2">
          {(["6m", "1y", "permanent"] as const).map((d) => (
            <Confirm key={d} destructive trigger={d === "6m" ? "6 months" : d === "1y" ? "1 year" : "Permanently"} title="Self-exclude?" body="This can't be undone before it ends. You'll still be able to log in and see your history." action="Self-exclude" onConfirm={() => exclude.mutate(d)} />
          ))}
        </div>
      </div>
    </Section>
  );
}

/** Keeps the permanent account lock available without showing break or daily-limit controls. */
export function SelfExclusionSection({ user }: { user: User }) {
  const exclude = useUserMutation(usersApi.selfExclude, "Self-exclusion is on");
  const rp = user.responsiblePlay;
  return (
    <Section title="Self-exclusion" hint="You can block betting for a longer period. It cannot be lifted early.">
      {user.status === "self_excluded" ? (
        <p className="flex items-center gap-2 rounded-md bg-amber-500/10 p-2 text-sm text-amber-300">
          <ShieldCheck className="size-4" aria-hidden /> Self-excluded {rp.selfExcludedUntil ? `until ${formatDateTime(rp.selfExcludedUntil)}` : "permanently"}. Betting and bonuses are off.
        </p>
      ) : (
        <div className="flex flex-wrap gap-2">
          {(["6m", "1y", "permanent"] as const).map((duration) => (
            <Confirm key={duration} destructive trigger={duration === "6m" ? "6 months" : duration === "1y" ? "1 year" : "Permanently"} title="Self-exclude?" body="This can't be undone before it ends. You'll still be able to log in and see your history." action="Self-exclude" onConfirm={() => exclude.mutate(duration)} />
          ))}
        </div>
      )}
    </Section>
  );
}
