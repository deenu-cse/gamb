"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { MessageCircle } from "lucide-react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { useNow } from "@/hooks/use-now";
import { errorMessage } from "@/lib/api/client";
import type { OtpSent, WhatsAppStatus } from "@/lib/api/types";
import { cn } from "@/lib/utils";
import { formatPhone, looksLikePhone, retryAfterSec, waLink, whatsappProblem } from "@/lib/whatsapp";
import { Field, FormError, SubmitButton } from "./form-bits";

/** A code that went out: where to, and when another may be asked for (epoch ms). */
export interface CodeSent {
  phone: string;
  sent: OtpSent;
  resendAt: number;
}

export const codeSent = (phone: string, sent: OtpSent): CodeSent => ({ phone, sent, resendAt: Date.now() + sent.resendInSec * 1000 });

export function WhatsAppMark({ className }: { className?: string }) {
  return (
    <span className={cn("grid size-6 shrink-0 place-items-center rounded-full bg-[#25d366] text-white", className)} aria-hidden>
      <MessageCircle className="size-3.5" />
    </span>
  );
}

export function sandboxOf(status: WhatsAppStatus | undefined): { number: string; joinCode: string } | null {
  return status?.mode === "sandbox" && status.number && status.sandboxJoinCode ? { number: status.number, joinCode: status.sandboxJoinCode } : null;
}

/** Twilio's test number only delivers to people who sent it the join message (once, and again after 3 days). */
export function SandboxJoin({ number, joinCode, emphasis = false }: { number: string; joinCode: string; emphasis?: boolean }) {
  return (
    <div className={cn("space-y-1 rounded-lg border px-3 py-2 text-xs", emphasis ? "border-amber-400/50 bg-amber-400/10" : "border-border bg-muted/40")}>
      <p className="font-semibold text-foreground">Test mode: join our WhatsApp test number first</p>
      <p className="text-muted-foreground">
        Send <code className="rounded bg-background px-1 font-mono text-foreground">{joinCode}</code> to{" "}
        <span className="font-semibold whitespace-nowrap text-foreground">{formatPhone(number)}</span> on WhatsApp. Once is enough for 3 days.
      </p>
      <a href={waLink(number, joinCode)} target="_blank" rel="noopener noreferrer" className="inline-block font-semibold text-[#25d366] hover:underline">
        Open WhatsApp with the message typed in<span className="sr-only"> (opens WhatsApp)</span>
      </a>
    </div>
  );
}

/** Why a code didn't arrive, with the fix when there is one. */
function SendProblem({ error, status }: { error: unknown; status: WhatsAppStatus | undefined }) {
  const problem = whatsappProblem(error);
  const number = (problem && "number" in problem ? problem.number : null) ?? status?.number ?? null;
  if (problem?.reason === "not_joined") {
    const joinCode = problem.joinCode ?? status?.sandboxJoinCode;
    if (number && joinCode) {
      return (
        <div className="space-y-2">
          <FormError message="WhatsApp couldn't deliver your code yet." />
          <SandboxJoin number={number} joinCode={joinCode} emphasis />
        </div>
      );
    }
  }
  if (problem?.reason === "window_closed" && number) {
    return (
      <div className="space-y-2">
        <FormError message={errorMessage(error)} />
        <a href={waLink(number, "Hi")} target="_blank" rel="noopener noreferrer" className="inline-block text-xs font-semibold text-[#25d366] hover:underline">
          Open WhatsApp<span className="sr-only"> (opens WhatsApp)</span>
        </a>
      </div>
    );
  }
  return <FormError message={errorMessage(error)} />;
}

const phoneSchema = z.object({ phone: z.string().trim().refine(looksLikePhone, "Enter your WhatsApp number, e.g. 98765 43210") });

/** Step 1: the number. `start` asks the server to send a code there. */
export function PhoneStep({
  start,
  onSent,
  status,
  defaultPhone = "",
  submitLabel = "Send code on WhatsApp",
}: {
  start: (phone: string) => Promise<OtpSent>;
  onSent: (code: CodeSent) => void;
  status: WhatsAppStatus | undefined;
  defaultPhone?: string;
  submitLabel?: string;
}) {
  const { register, handleSubmit, formState: { errors } } = useForm<z.infer<typeof phoneSchema>>({ resolver: zodResolver(phoneSchema), defaultValues: { phone: defaultPhone } });
  const send = useMutation({ mutationFn: (phone: string) => start(phone), onSuccess: (sent, phone) => onSent(codeSent(phone, sent)) });
  const sandbox = sandboxOf(status);
  return (
    <form onSubmit={handleSubmit((v) => send.mutate(v.phone))} className="space-y-3" noValidate>
      {send.error ? <SendProblem error={send.error} status={status} /> : sandbox && <SandboxJoin {...sandbox} />}
      <Field
        id="wa-phone"
        label="WhatsApp number"
        type="tel"
        inputMode="tel"
        autoComplete="tel"
        placeholder="98765 43210"
        error={errors.phone}
        registration={register("phone")}
        hint="Indian numbers can skip +91. Other countries: start with + and the country code."
      />
      <SubmitButton busy={send.isPending}>{submitLabel}</SubmitButton>
    </form>
  );
}

const codeSchema = z.object({ code: z.string().trim().regex(/^\d{6}$/, "Enter the 6-digit code") });

/** Step 2: the code from WhatsApp. `verify` checks it and moves the flow on; its errors show here. */
export function CodeStep({
  code,
  verify,
  start,
  onResent,
  onBack,
  status,
  submitLabel = "Continue",
}: {
  code: CodeSent;
  verify: (code: string) => Promise<unknown>;
  start: (phone: string) => Promise<OtpSent>;
  onResent: (code: CodeSent) => void;
  onBack: () => void;
  status: WhatsAppStatus | undefined;
  submitLabel?: string;
}) {
  const now = useNow(1000);
  const { register, handleSubmit, formState: { errors } } = useForm<z.infer<typeof codeSchema>>({ resolver: zodResolver(codeSchema), defaultValues: { code: "" } });
  const check = useMutation({ mutationFn: (c: string) => verify(c) });
  const resend = useMutation({ mutationFn: () => start(code.phone), onSuccess: (sent) => onResent(codeSent(code.phone, sent)) });
  const wait = now === null ? code.sent.resendInSec : Math.max(0, Math.ceil((code.resendAt - now) / 1000));
  const resendWait = retryAfterSec(resend.error);
  return (
    <form onSubmit={handleSubmit((v) => check.mutate(v.code))} className="space-y-3" noValidate>
      <p className="text-sm text-muted-foreground">
        We sent a 6-digit code to <span className="font-semibold whitespace-nowrap text-foreground">{code.sent.to}</span> on WhatsApp. It works for {Math.round(code.sent.expiresInSec / 60)} minutes.
      </p>
      {check.error ? <FormError message={errorMessage(check.error)} /> : resend.error && !resendWait ? <SendProblem error={resend.error} status={status} /> : null}
      <Field
        id="wa-code"
        label="Code"
        inputMode="numeric"
        autoComplete="one-time-code"
        maxLength={6}
        placeholder="123456"
        className="tracking-[0.3em]"
        error={errors.code}
        registration={register("code")}
      />
      <SubmitButton busy={check.isPending}>{submitLabel}</SubmitButton>
      <div className="flex items-center justify-between text-xs">
        <Button type="button" variant="link" size="xs" className="px-0" onClick={onBack}>
          Use a different number
        </Button>
        <Button type="button" variant="link" size="xs" className="px-0" disabled={wait > 0 || resend.isPending} onClick={() => resend.mutate()}>
          {wait > 0 ? `Send again in ${wait}s` : "Send a new code"}
        </Button>
      </div>
    </form>
  );
}
