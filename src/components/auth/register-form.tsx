"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { WhatsAppHelp } from "@/components/support/whatsapp-help";
import { useSignedIn } from "@/hooks/use-auth";
import { errorMessage } from "@/lib/api/client";
import { authApi } from "@/lib/api/endpoints";
import { Field, FormError, SubmitButton } from "./form-bits";
import { GoogleButton } from "./google-button";
import { WhatsAppLogin } from "./whatsapp-login";

export const passwordRule = z
  .string()
  .min(10, "At least 10 characters")
  .regex(/[a-z]/, "Needs a lowercase letter")
  .regex(/[A-Z]/, "Needs an uppercase letter")
  .regex(/\d/, "Needs a digit")
  .regex(/[^A-Za-z0-9]/, "Needs a symbol");

const schema = z.object({
  name: z.string().trim().min(2, "Name is too short").max(60),
  email: z.email("Enter a valid email"),
  password: passwordRule,
  acceptTerms: z.literal(true, { error: "Please confirm to continue" }),
});
type Values = z.infer<typeof schema>;

export function RegisterForm() {
  const next = useSearchParams().get("next");
  const signedIn = useSignedIn();
  const { register, handleSubmit, formState: { errors } } = useForm<Values>({ resolver: zodResolver(schema) });
  const signUp = useMutation({ mutationFn: authApi.register, onSuccess: ({ user }) => signedIn(user, next) });

  return (
    <div className="space-y-4">
      <h1 className="text-lg font-semibold">Create your account</h1>
      <GoogleButton onSuccess={(user) => signedIn(user, next)} />
      <WhatsAppLogin next={next} label="Sign up with WhatsApp" />
      <form onSubmit={handleSubmit((v) => signUp.mutate(v))} className="space-y-3" noValidate>
        <FormError message={signUp.error ? errorMessage(signUp.error) : null} />
        <Field id="name" label="Name" autoComplete="name" error={errors.name} registration={register("name")} />
        <Field id="email" label="Email" type="email" autoComplete="email" error={errors.email} registration={register("email")} />
        <Field id="password" label="Password" type="password" autoComplete="new-password" error={errors.password} registration={register("password")} hint="10+ characters with upper and lower case, a digit and a symbol" />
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
      <p className="text-center text-sm text-muted-foreground">
        Have an account?{" "}
        <Link href="/login" className="text-primary hover:underline">
          Log in
        </Link>
      </p>
      <WhatsAppHelp />
    </div>
  );
}
