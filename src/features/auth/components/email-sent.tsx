"use client";

import { useCooldown } from "../hooks/use-cooldown";
import { ACCOUNT_DELETED_URL, EMAIL_COPY, type EmailKind } from "../types/email-kind";
import { authCall } from "../utils/auth-call";
import { authErrorMessage } from "../utils/auth-errors";
import { inboxLinkFor } from "../utils/inbox-links";
import Link from "next/link";
import { useState } from "react";

import { authClient } from "@/lib/auth-client";

import { ExternalLinkIcon, MailIcon } from "@/components/icons";
import { Button, buttonVariants } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";

const RESEND_COOLDOWN = 60;

function resend(
  kind: EmailKind,
  email: string,
  next: string
): Promise<{ error: { code?: string; message?: string; status?: number } | null }> {
  switch (kind) {
    case "verify":
      return authClient.sendVerificationEmail({ email, callbackURL: next });
    case "magic":
      return authClient.signIn.magicLink({
        email,
        callbackURL: next,
        errorCallbackURL: "/sign-in?via=magic",
      });
    case "reset":
      return authClient.requestPasswordReset({ email, redirectTo: "/reset-password" });
    case "delete":
      return authClient.deleteUser({ callbackURL: ACCOUNT_DELETED_URL });
  }
}

const formatTime = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

/** "Check your inbox" panel: next steps, a webmail shortcut, and a rate-limited resend. */
export function EmailSent({ kind, email, next }: { kind: EmailKind; email: string; next: string }) {
  const copy = EMAIL_COPY[kind];
  const inbox = inboxLinkFor(email);
  const cooldown = useCooldown(RESEND_COOLDOWN);
  const [sending, setSending] = useState(false);

  const onResend = async () => {
    setSending(true);
    const { error } = await authCall(() => resend(kind, email, next));

    setSending(false);
    if (error) {
      toast.add({ type: "error", title: "Couldn't resend", description: authErrorMessage(error) });

      return;
    }
    cooldown.restart();
    toast.add({
      type: "success",
      title: "Sent again",
      description: `A new link is on its way to ${email}.`,
    });
  };

  const steps = [
    <>
      Open the email from <strong>DevQuiz</strong>.
    </>,
    <>
      Click <strong>&ldquo;{copy.button}&rdquo;</strong>. The link expires in {copy.expires}.
    </>,
    copy.outcome,
  ];

  return (
    <div className="flex flex-col gap-6">
      <div className="border-pixel-shadow bg-card pixel-shadow flex items-center gap-4 border-2 p-4">
        <span className="border-pixel-shadow bg-accent text-accent-foreground flex size-12 shrink-0 items-center justify-center border-2">
          <MailIcon className="size-6" />
        </span>
        <p className="min-w-0 text-sm">
          Sent to
          <br />
          <strong className="text-base break-all">{email}</strong>
        </p>
      </div>

      <ol className="flex flex-col gap-3">
        {steps.map((step, i) => (
          <li key={i} className="flex items-start gap-3 text-sm">
            <span className="pixel-label border-border bg-muted flex size-7 shrink-0 items-center justify-center border-2 text-xs">
              {i + 1}
            </span>
            <span className="pt-1">{step}</span>
          </li>
        ))}
      </ol>

      {inbox && (
        <a
          href={inbox.href}
          target="_blank"
          rel="noreferrer"
          className={buttonVariants({ size: "lg" })}
        >
          {inbox.label}
          <ExternalLinkIcon data-icon="inline-end" />
        </a>
      )}

      <div className="flex flex-col gap-2">
        <p className="text-muted-foreground text-sm">
          Nothing yet? Check your spam folder, or send it again.
        </p>
        <Button
          variant="outline"
          onClick={onResend}
          disabled={!cooldown.ready || sending}
          aria-live="polite"
        >
          {sending
            ? "Sending…"
            : cooldown.ready
              ? "Resend email"
              : `Resend in ${formatTime(cooldown.remaining)}`}
        </Button>
      </div>

      <p className="text-muted-foreground text-sm">
        {copy.startOver.prompt}{" "}
        <Link href={copy.startOver.href} className="text-foreground underline underline-offset-4">
          {copy.startOver.label}
        </Link>
      </p>
    </div>
  );
}
