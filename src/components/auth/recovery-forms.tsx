"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { CheckCircle2, Loader2, XCircle } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { errorMessage } from "@/lib/api/client";
import { authApi } from "@/lib/api/endpoints";
import { Field, FormError, SubmitButton } from "./form-bits";
import { passwordRule } from "./register-form";

const emailSchema = z.object({ email: z.email("Enter a valid email") });

export function ForgotForm() {
  const { register, handleSubmit, formState: { errors } } = useForm<z.infer<typeof emailSchema>>({ resolver: zodResolver(emailSchema) });
  const forgot = useMutation({ mutationFn: (v: { email: string }) => authApi.forgot(v.email) });
  if (forgot.isSuccess) {
    return (
      <div className="space-y-3 text-sm">
        <h1 className="text-lg font-semibold">Check your email</h1>
        <p className="text-muted-foreground">{forgot.data.message}</p>
        <Link href="/login" className="text-primary hover:underline">
          Back to log in
        </Link>
      </div>
    );
  }
  return (
    <form onSubmit={handleSubmit((v) => forgot.mutate(v))} className="space-y-3" noValidate>
      <h1 className="text-lg font-semibold">Forgot your password?</h1>
      <p className="text-sm text-muted-foreground">We&apos;ll email you a reset link.</p>
      <FormError message={forgot.error ? errorMessage(forgot.error) : null} />
      <Field id="email" label="Email" type="email" autoComplete="email" error={errors.email} registration={register("email")} />
      <SubmitButton busy={forgot.isPending}>Send reset link</SubmitButton>
      <Link href="/login" className="block text-center text-sm text-muted-foreground hover:underline">
        Back to log in
      </Link>
    </form>
  );
}

const resetSchema = z.object({ password: passwordRule });

export function ResetForm() {
  const token = useSearchParams().get("token") ?? "";
  const { register, handleSubmit, formState: { errors } } = useForm<z.infer<typeof resetSchema>>({ resolver: zodResolver(resetSchema) });
  const reset = useMutation({ mutationFn: (v: { password: string }) => authApi.reset(token, v.password) });
  if (!token) return <p className="text-sm text-muted-foreground">This reset link is missing its token. Request a new one from the log-in page.</p>;
  if (reset.isSuccess) {
    return (
      <div className="space-y-3 text-sm">
        <h1 className="text-lg font-semibold">Password updated</h1>
        <p className="text-muted-foreground">{reset.data.message}</p>
        <Link href="/login" className="text-primary hover:underline">
          Log in
        </Link>
      </div>
    );
  }
  return (
    <form onSubmit={handleSubmit((v) => reset.mutate(v))} className="space-y-3" noValidate>
      <h1 className="text-lg font-semibold">Choose a new password</h1>
      <FormError message={reset.error ? errorMessage(reset.error) : null} />
      <Field id="password" label="New password" type="password" autoComplete="new-password" error={errors.password} registration={register("password")} />
      <SubmitButton busy={reset.isPending}>Update password</SubmitButton>
    </form>
  );
}

export function VerifyEmail() {
  const token = useSearchParams().get("token") ?? "";
  const { mutate, isPending, isSuccess, isError, error } = useMutation({ mutationFn: authApi.verifyEmail });
  const sent = useRef(false);
  useEffect(() => {
    // The token is single-use, and Strict Mode runs effects twice in development.
    if (!token || sent.current) return;
    sent.current = true;
    mutate(token);
  }, [token, mutate]);
  if (!token) return <p className="text-sm text-muted-foreground">This verification link is incomplete.</p>;
  return (
    <div className="flex flex-col items-center gap-2 py-4 text-center text-sm">
      {isPending && <Loader2 className="size-6 animate-spin text-primary" aria-hidden />}
      {isSuccess && (
        <>
          <CheckCircle2 className="size-7 text-up" aria-hidden />
          <p className="font-medium">Your email is verified.</p>
          <Link href="/" className="text-primary hover:underline">
            Go to Gamb
          </Link>
        </>
      )}
      {isError && (
        <>
          <XCircle className="size-7 text-destructive" aria-hidden />
          <p>{errorMessage(error)}</p>
        </>
      )}
    </div>
  );
}
