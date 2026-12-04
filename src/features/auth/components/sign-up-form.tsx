"use client";

import { type SignUpValues, signUpSchema } from "../types/auth.schema";
import { checkEmailHref } from "../types/email-kind";
import { authCall } from "../utils/auth-call";
import { authErrorMessage } from "../utils/auth-errors";
import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";

import { authClient } from "@/lib/auth-client";

import { TextField } from "@/components/form/text-field";
import { Button } from "@/components/ui/button";

import { FormAlert } from "./form-alert";
import { useNavigate } from "@/hooks/use-navigate";

export function SignUpForm({ next }: { next: string }) {
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);
  const form = useForm<SignUpValues>({ resolver: zodResolver(signUpSchema) });
  const { errors, isSubmitting } = form.formState;

  const onSubmit = form.handleSubmit(async ({ name, email, password }) => {
    setError(null);
    const { error } = await authCall(() =>
      authClient.signUp.email({ name, email, password, callbackURL: next })
    );

    if (error) {
      setError(authErrorMessage(error));

      return;
    }
    navigate(checkEmailHref("verify", email, next));
  });

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-3.5">
      <FormAlert tone="error" message={error} />
      <TextField
        id="sign-up-name"
        label="Name"
        autoComplete="name"
        registration={form.register("name")}
        error={errors.name}
      />
      <TextField
        id="sign-up-email"
        label="Email"
        type="email"
        autoComplete="email"
        registration={form.register("email")}
        error={errors.email}
      />
      {/* Side by side from sm up, so the whole form fits a laptop screen without scrolling. */}
      <div className="flex flex-col gap-2">
        <div className="grid gap-4 sm:grid-cols-2 sm:items-start">
          <TextField
            id="sign-up-password"
            label="Password"
            type="password"
            autoComplete="new-password"
            aria-describedby="sign-up-password-hint"
            registration={form.register("password")}
            error={errors.password}
          />
          <TextField
            id="sign-up-confirm"
            label="Confirm password"
            type="password"
            autoComplete="new-password"
            registration={form.register("confirmPassword")}
            error={errors.confirmPassword}
          />
        </div>
        <p id="sign-up-password-hint" className="text-muted-foreground text-sm">
          At least 8 characters.
        </p>
      </div>
      <Button type="submit" size="lg" disabled={isSubmitting}>
        {isSubmitting ? "Creating account…" : "Create account"}
      </Button>
    </form>
  );
}
