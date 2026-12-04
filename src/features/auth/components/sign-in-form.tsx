"use client";

import {
  type EmailOnlyValues,
  type SignInValues,
  emailOnlySchema,
  signInSchema,
} from "../types/auth.schema";
import { checkEmailHref } from "../types/email-kind";
import { authCall } from "../utils/auth-call";
import { authErrorMessage } from "../utils/auth-errors";
import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";

import { authClient } from "@/lib/auth-client";

import { TextField } from "@/components/form/text-field";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

import { FormAlert } from "./form-alert";
import { useNavigate } from "@/hooks/use-navigate";
import { useSfx } from "@/hooks/use-sfx";

function PasswordSignIn({ next }: { next: string }) {
  const navigate = useNavigate();
  const { play } = useSfx();
  const [message, setMessage] = useState<{ tone: "error" | "success"; text: string } | null>(null);
  const form = useForm<SignInValues>({ resolver: zodResolver(signInSchema) });
  const { errors, isSubmitting } = form.formState;

  const onSubmit = form.handleSubmit(async (values) => {
    setMessage(null);
    const { error } = await authCall(() =>
      authClient.signIn.email({ ...values, callbackURL: next })
    );

    if (error) {
      if (error.code === "BANNED_USER") {
        // The page shows the ban's reason and end date from the signed token.
        navigate(`/sign-in?error=BANNED_USER&ban=${encodeURIComponent(error.message ?? "")}`, {
          replace: true,
        });

        return;
      }
      if (error.code === "EMAIL_NOT_VERIFIED") {
        // Signing in unverified re-sends the link (sendOnSignIn), so show the inbox page.
        navigate(checkEmailHref("verify", values.email, next));

        return;
      }
      play("wrong");
      setMessage({ tone: "error", text: authErrorMessage(error) });

      return;
    }
    play("correct");
    // A full navigation: the whole page (header included) changes with the new
    // session, and one request means one guest-claim pass on the next page.
    window.location.assign(next);
  });

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      <FormAlert tone={message?.tone ?? "error"} message={message?.text ?? null} />
      <TextField
        id="sign-in-email"
        label="Email"
        type="email"
        autoComplete="email"
        registration={form.register("email")}
        error={errors.email}
      />
      <TextField
        id="sign-in-password"
        label="Password"
        type="password"
        autoComplete="current-password"
        registration={form.register("password")}
        error={errors.password}
        description={
          <Link
            href="/forgot-password"
            className="hover:text-foreground underline underline-offset-4"
          >
            Forgot password?
          </Link>
        }
      />
      <Button type="submit" size="lg" disabled={isSubmitting}>
        {isSubmitting ? "Signing in…" : "Sign in"}
      </Button>
    </form>
  );
}

function MagicLinkSignIn({ next }: { next: string }) {
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);
  const form = useForm<EmailOnlyValues>({ resolver: zodResolver(emailOnlySchema) });
  const { errors, isSubmitting } = form.formState;

  const onSubmit = form.handleSubmit(async ({ email }) => {
    setError(null);
    const { error } = await authCall(() =>
      authClient.signIn.magicLink({
        email,
        callbackURL: next,
        errorCallbackURL: "/sign-in?via=magic",
      })
    );

    if (error) {
      setError(authErrorMessage(error));

      return;
    }
    navigate(checkEmailHref("magic", email, next));
  });

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      <FormAlert tone="error" message={error} />
      <TextField
        id="magic-email"
        label="Email"
        type="email"
        autoComplete="email"
        registration={form.register("email")}
        error={errors.email}
        description="We'll email you a one-time link. No password needed."
      />
      <Button type="submit" size="lg" disabled={isSubmitting}>
        {isSubmitting ? "Sending…" : "Email me a link"}
      </Button>
    </form>
  );
}

export function SignInForm({ next }: { next: string }) {
  return (
    <Tabs defaultValue="password">
      <TabsList className="w-full">
        <TabsTrigger value="password">Password</TabsTrigger>
        <TabsTrigger value="magic">Magic link</TabsTrigger>
      </TabsList>
      <TabsContent value="password" className="pt-4">
        <PasswordSignIn next={next} />
      </TabsContent>
      <TabsContent value="magic" className="pt-4">
        <MagicLinkSignIn next={next} />
      </TabsContent>
    </Tabs>
  );
}
