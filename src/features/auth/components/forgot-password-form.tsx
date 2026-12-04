"use client";

import { type EmailOnlyValues, emailOnlySchema } from "../types/auth.schema";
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

export function ForgotPasswordForm() {
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);
  const form = useForm<EmailOnlyValues>({ resolver: zodResolver(emailOnlySchema) });
  const { errors, isSubmitting } = form.formState;

  const onSubmit = form.handleSubmit(async ({ email }) => {
    setError(null);
    const { error } = await authCall(() =>
      authClient.requestPasswordReset({
        email,
        redirectTo: "/reset-password",
      })
    );

    if (error) {
      setError(authErrorMessage(error));

      return;
    }
    // Same page whether or not the account exists, so emails can't be probed.
    navigate(checkEmailHref("reset", email));
  });

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      <FormAlert tone="error" message={error} />
      <TextField
        id="forgot-email"
        label="Email"
        type="email"
        autoComplete="email"
        registration={form.register("email")}
        error={errors.email}
      />
      <Button type="submit" size="lg" disabled={isSubmitting}>
        {isSubmitting ? "Sending…" : "Send reset link"}
      </Button>
    </form>
  );
}
