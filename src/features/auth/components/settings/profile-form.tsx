"use client";

import { type ProfileValues, profileSchema } from "../../types/auth.schema";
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
import { toast } from "@/components/ui/toast";

import { useSfx } from "@/hooks/use-sfx";

export function ProfileForm({ name, email }: { name: string; email: string }) {
  const router = useRouter();
  const { play } = useSfx();
  const [error, setError] = useState<string | null>(null);
  const form = useForm<ProfileValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: { name },
  });
  const { errors, isSubmitting, isDirty } = form.formState;

  const onSubmit = form.handleSubmit(async (values) => {
    setError(null);
    const { error } = await authCall(() => authClient.updateUser({ name: values.name }));

    if (error) {
      play("wrong");
      setError(authErrorMessage(error));

      return;
    }
    play("correct");
    form.reset(values);
    toast.add({ type: "success", title: "Name saved" });
    router.refresh();
  });

  return (
    <PixelFrame title="profile">
      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
        <FormAlert tone="error" message={error} />
        <TextField
          id="settings-name"
          label="Name"
          autoComplete="name"
          registration={form.register("name")}
          error={errors.name}
        />
        <div className="flex flex-col gap-1 text-sm">
          <span className="pixel-label text-muted-foreground text-xs">Email</span>
          <span className="break-all">{email}</span>
        </div>
        <Button type="submit" className="self-start" disabled={isSubmitting || !isDirty}>
          {isSubmitting ? "Saving…" : "Save name"}
        </Button>
      </form>
    </PixelFrame>
  );
}
