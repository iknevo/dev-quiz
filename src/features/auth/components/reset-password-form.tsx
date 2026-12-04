"use client";

import { type ResetPasswordValues, resetPasswordSchema } from "../types/auth.schema";
import { authCall } from "../utils/auth-call";
import { authErrorMessage } from "../utils/auth-errors";
import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";

import { authClient } from "@/lib/auth-client";

import { TextField } from "@/components/form/text-field";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";

import { FormAlert } from "./form-alert";
import { useNavigate } from "@/hooks/use-navigate";

export function ResetPasswordForm({ token }: { token: string }) {
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);
  const form = useForm<ResetPasswordValues>({ resolver: zodResolver(resetPasswordSchema) });
  const { errors, isSubmitting } = form.formState;

  const onSubmit = form.handleSubmit(async ({ password }) => {
    setError(null);
    const { error } = await authCall(() =>
      authClient.resetPassword({ newPassword: password, token })
    );

    if (error) {
      setError(authErrorMessage(error));

      return;
    }
    toast.add({
      type: "success",
      title: "Password updated",
      description: "Sign in with your new password.",
    });
    navigate("/sign-in");
  });

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      <FormAlert tone="error" message={error} />
      <TextField
        id="reset-password"
        label="New password"
        type="password"
        autoComplete="new-password"
        registration={form.register("password")}
        error={errors.password}
        description="At least 8 characters. Your other devices will be signed out."
      />
      <TextField
        id="reset-confirm"
        label="Confirm password"
        type="password"
        autoComplete="new-password"
        registration={form.register("confirmPassword")}
        error={errors.confirmPassword}
      />
      <Button type="submit" size="lg" disabled={isSubmitting}>
        {isSubmitting ? "Saving…" : "Save new password"}
      </Button>
    </form>
  );
}
