"use client";

import { useSetPassword } from "../../hooks/use-set-password";
import {
  type ChangePasswordValues,
  type SetPasswordValues,
  changePasswordSchema,
  setPasswordSchema,
} from "../../types/auth.schema";
import { authCall } from "../../utils/auth-call";
import { authErrorMessage } from "../../utils/auth-errors";
import { FormAlert } from "../form-alert";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";

import { authClient } from "@/lib/auth-client";

import { PixelFrame } from "@/components/common/pixel-frame";
import { TextField } from "@/components/form/text-field";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { toast } from "@/components/ui/toast";

import { useSfx } from "@/hooks/use-sfx";

function ChangePasswordForm() {
  const { play } = useSfx();
  const [error, setError] = useState<string | null>(null);
  const [signOutOthers, setSignOutOthers] = useState(true);
  const form = useForm<ChangePasswordValues>({ resolver: zodResolver(changePasswordSchema) });
  const { errors, isSubmitting } = form.formState;

  const onSubmit = form.handleSubmit(async ({ currentPassword, newPassword }) => {
    setError(null);
    const { error } = await authCall(() =>
      authClient.changePassword({
        currentPassword,
        newPassword,
        revokeOtherSessions: signOutOthers,
      })
    );

    if (error) {
      play("wrong");
      setError(authErrorMessage(error));

      return;
    }
    play("correct");
    form.reset({ currentPassword: "", newPassword: "", confirmPassword: "" });
    toast.add({
      type: "success",
      title: "Password changed",
      description: signOutOthers ? "Your other devices were signed out." : undefined,
    });
  });

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      <FormAlert tone="error" message={error} />
      <TextField
        id="settings-current-password"
        label="Current password"
        type="password"
        autoComplete="current-password"
        registration={form.register("currentPassword")}
        error={errors.currentPassword}
      />
      <TextField
        id="settings-new-password"
        label="New password"
        type="password"
        autoComplete="new-password"
        registration={form.register("newPassword")}
        error={errors.newPassword}
      />
      <TextField
        id="settings-confirm-password"
        label="Confirm new password"
        type="password"
        autoComplete="new-password"
        registration={form.register("confirmPassword")}
        error={errors.confirmPassword}
      />
      <label className="flex items-center gap-2 text-sm">
        <Checkbox checked={signOutOthers} onCheckedChange={setSignOutOthers} />
        Sign out my other devices
      </label>
      <Button type="submit" className="self-start" disabled={isSubmitting}>
        {isSubmitting ? "Saving…" : "Change password"}
      </Button>
    </form>
  );
}

function SetPasswordForm() {
  const router = useRouter();
  const { play } = useSfx();
  const setPassword = useSetPassword();
  const form = useForm<SetPasswordValues>({ resolver: zodResolver(setPasswordSchema) });
  const { errors } = form.formState;

  const onSubmit = form.handleSubmit(async (values) => {
    try {
      await setPassword.mutateAsync(values);
    } catch {
      play("wrong");

      return;
    }
    play("correct");
    toast.add({
      type: "success",
      title: "Password set",
      description: "You can sign in with it now.",
    });
    router.refresh();
  });

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      <p className="text-muted-foreground text-sm">
        You sign in with an email link or a connected account. Add a password to sign in with it
        too.
      </p>
      <FormAlert tone="error" message={setPassword.error?.message ?? null} />
      <TextField
        id="settings-set-password"
        label="Password"
        type="password"
        autoComplete="new-password"
        registration={form.register("password")}
        error={errors.password}
      />
      <TextField
        id="settings-set-confirm"
        label="Confirm password"
        type="password"
        autoComplete="new-password"
        registration={form.register("confirmPassword")}
        error={errors.confirmPassword}
      />
      <Button type="submit" className="self-start" disabled={setPassword.isPending}>
        {setPassword.isPending ? "Saving…" : "Set password"}
      </Button>
    </form>
  );
}

export function PasswordSection({ hasPassword }: { hasPassword: boolean }) {
  return (
    <PixelFrame title="password">
      {hasPassword ? <ChangePasswordForm /> : <SetPasswordForm />}
    </PixelFrame>
  );
}
