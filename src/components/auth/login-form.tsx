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

const schema = z.object({
  email: z.email("Enter a valid email"),
  password: z.string().min(1, "Enter your password"),
});
type Values = z.infer<typeof schema>;

export function LoginForm() {
  const next = useSearchParams().get("next");
  const signedIn = useSignedIn();
  const { register, handleSubmit, formState: { errors } } = useForm<Values>({ resolver: zodResolver(schema) });
  const login = useMutation({ mutationFn: authApi.login, onSuccess: ({ user }) => signedIn(user, next) });

  return (
    <div className="space-y-4">
      <h1 className="text-lg font-semibold">Log in</h1>
      <GoogleButton onSuccess={(user) => signedIn(user, next)} />
      <WhatsAppLogin next={next} />
      <form onSubmit={handleSubmit((v) => login.mutate(v))} className="space-y-3" noValidate>
        <FormError message={login.error ? errorMessage(login.error) : null} />
        <Field id="email" label="Email" type="email" autoComplete="email" error={errors.email} registration={register("email")} />
        <Field id="password" label="Password" type="password" autoComplete="current-password" error={errors.password} registration={register("password")} />
        <SubmitButton busy={login.isPending}>Log in</SubmitButton>
      </form>
      <div className="flex justify-between text-sm">
        <Link href="/forgot-password" className="text-muted-foreground hover:underline">
          Forgot password?
        </Link>
        <Link href={next ? `/register?next=${encodeURIComponent(next)}` : "/register"} className="text-primary hover:underline">
          Create account
        </Link>
      </div>
      <WhatsAppHelp />
    </div>
  );
}
