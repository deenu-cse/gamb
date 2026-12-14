"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { useSignedIn } from "@/hooks/use-auth";
import { errorMessage } from "@/lib/api/client";
import { authApi, statusApi } from "@/lib/api/endpoints";
import { qk } from "@/lib/query-keys";
import { formatPhone } from "@/lib/whatsapp";
import { Field, FormError, SubmitButton } from "./form-bits";
import { CodeStep, PhoneStep, WhatsAppMark, type CodeSent } from "./whatsapp-steps";

type Step = { name: "closed" } | { name: "phone"; phone: string } | { name: "code"; code: CodeSent } | { name: "signup"; phone: string; signupToken: string };

const signupSchema = z.object({
  name: z.string().trim().min(2, "Name is too short").max(60),
  email: z.email("Enter a valid email"),
  acceptTerms: z.literal(true, { error: "Please confirm to continue" }),
});

/** Last step for a new number: the few details an account needs. */
function SignupStep({ phone, signupToken, next }: { phone: string; signupToken: string; next: string | null }) {
  const signedIn = useSignedIn();
  const { register, handleSubmit, formState: { errors } } = useForm<z.infer<typeof signupSchema>>({ resolver: zodResolver(signupSchema) });
  const signUp = useMutation({
    mutationFn: (v: z.infer<typeof signupSchema>) => authApi.whatsappSignup({ signupToken, name: v.name, email: v.email, acceptTerms: true }),
    onSuccess: ({ user }) => signedIn(user, next),
  });
  return (
    <form onSubmit={handleSubmit((v) => signUp.mutate(v))} className="space-y-3" noValidate>
      <p className="text-sm text-muted-foreground">
        <span className="font-semibold text-foreground">{formatPhone(phone)}</span> is verified. A few details and your account is ready.
      </p>
      <FormError message={signUp.error ? errorMessage(signUp.error) : null} />
      <Field id="wa-name" label="Name" autoComplete="name" error={errors.name} registration={register("name")} />
      <Field id="wa-email" label="Email" type="email" autoComplete="email" error={errors.email} registration={register("email")} hint="For account recovery. We'll send a link to confirm it." />
      <label className="flex items-start gap-2 text-sm">
        <input type="checkbox" className="mt-0.5 size-4 accent-primary" aria-invalid={Boolean(errors.acceptTerms)} {...register("acceptTerms")} />
        <span>I understand Gamb uses play tokens only. They have no cash value and can&apos;t be bought, sold or withdrawn.</span>
      </label>
      {errors.acceptTerms && (
        <p role="alert" className="text-xs text-destructive">
          {errors.acceptTerms.message}
        </p>
      )}
      <SubmitButton busy={signUp.isPending}>Create account</SubmitButton>
    </form>
  );
}

/**
 * "Continue with WhatsApp": a code on WhatsApp logs in the account linked to that number, or starts a
 * new one. Shown only when the server has WhatsApp login switched on.
 */
export function WhatsAppLogin({ next, label = "Continue with WhatsApp" }: { next: string | null; label?: string }) {
  const { data: status } = useQuery({ queryKey: qk.status, queryFn: statusApi.get, staleTime: 60_000 });
  const signedIn = useSignedIn();
  const [step, setStep] = useState<Step>({ name: "closed" });
  const wa = status?.whatsapp;
  if (!wa?.loginEnabled) return null;

  const divider = (
    <div className="flex items-center gap-2 text-xs text-muted-foreground">
      <span className="h-px flex-1 bg-border" /> or use email <span className="h-px flex-1 bg-border" />
    </div>
  );

  if (step.name === "closed") {
    return (
      <div className="space-y-4">
        <Button type="button" variant="outline" className="h-10 w-full gap-2 border-[#25d366]/50 bg-[#25d366]/10 font-semibold hover:bg-[#25d366]/20" onClick={() => setStep({ name: "phone", phone: "" })}>
          <WhatsAppMark />
          {label}
        </Button>
        {divider}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <section aria-label="Log in with WhatsApp" className="space-y-3 rounded-xl border border-[#25d366]/40 bg-[#25d366]/5 p-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-sm font-semibold">
            <WhatsAppMark /> {label}
          </h2>
          <Button type="button" variant="ghost" size="xs" onClick={() => setStep({ name: "closed" })}>
            Cancel
          </Button>
        </div>
        {step.name === "phone" && <PhoneStep start={authApi.whatsappStart} status={wa} defaultPhone={step.phone} onSent={(code) => setStep({ name: "code", code })} />}
        {step.name === "code" && (
          <CodeStep
            code={step.code}
            status={wa}
            start={authApi.whatsappStart}
            onResent={(code) => setStep({ name: "code", code })}
            onBack={() => setStep({ name: "phone", phone: step.code.phone })}
            verify={async (code) => {
              const out = await authApi.whatsappVerify(step.code.phone, code);
              if (out.needsSignup) setStep({ name: "signup", phone: out.phone, signupToken: out.signupToken });
              else signedIn(out.user, next);
            }}
          />
        )}
        {step.name === "signup" && <SignupStep phone={step.phone} signupToken={step.signupToken} next={next} />}
      </section>
      {divider}
    </div>
  );
}
