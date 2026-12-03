export const EMAIL_KINDS = ["verify", "magic", "reset"] as const;
export type EmailKind = (typeof EMAIL_KINDS)[number];

export const isEmailKind = (value: unknown): value is EmailKind =>
  typeof value === "string" && (EMAIL_KINDS as readonly string[]).includes(value);

/** Copy for each kind of email we send. */
export const EMAIL_COPY: Record<
  EmailKind,
  {
    button: string;
    outcome: string;
    expires: string;
    startOver: { label: string; href: string };
  }
> = {
  verify: {
    button: "Verify email",
    outcome: "You'll be signed in automatically.",
    expires: "1 hour",
    startOver: { label: "Sign up again", href: "/sign-up" },
  },
  magic: {
    button: "Sign in",
    outcome: "You'll be signed in on this browser.",
    expires: "10 minutes",
    startOver: { label: "Use a different email", href: "/sign-in" },
  },
  reset: {
    button: "Choose new password",
    outcome: "Pick a new password, then sign in.",
    expires: "1 hour",
    startOver: { label: "Use a different email", href: "/forgot-password" },
  },
};

/** URL of the "check your inbox" page for an email that was just sent. */
export function checkEmailHref(kind: EmailKind, email: string, next = "/") {
  const params = new URLSearchParams({ type: kind, email });

  if (next !== "/") params.set("next", next);

  return `/check-email?${params}`;
}
