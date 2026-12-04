/** Where the emailed delete-account link lands once the account is gone. */
export const ACCOUNT_DELETED_URL = "/sign-in?deleted=1";

export const EMAIL_KINDS = ["verify", "magic", "reset", "delete"] as const;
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
    startOver: { prompt: string; label: string; href: string };
  }
> = {
  verify: {
    button: "Verify email",
    outcome: "You'll be signed in automatically.",
    expires: "1 hour",
    startOver: { prompt: "Wrong address?", label: "Sign up again", href: "/sign-up" },
  },
  magic: {
    button: "Sign in",
    outcome: "You'll be signed in on this browser.",
    expires: "10 minutes",
    startOver: { prompt: "Wrong address?", label: "Use a different email", href: "/sign-in" },
  },
  reset: {
    button: "Choose new password",
    outcome: "Pick a new password, then sign in.",
    expires: "1 hour",
    startOver: {
      prompt: "Wrong address?",
      label: "Use a different email",
      href: "/forgot-password",
    },
  },
  delete: {
    button: "Delete my account",
    outcome: "Your account and everything in it are deleted for good.",
    expires: "24 hours",
    startOver: {
      prompt: "Changed your mind? Ignore the email, or",
      label: "go back to settings",
      href: "/settings",
    },
  },
};

/** URL of the "check your inbox" page for an email that was just sent. */
export function checkEmailHref(kind: EmailKind, email: string, next = "/") {
  const params = new URLSearchParams({ type: kind, email });

  if (next !== "/") params.set("next", next);

  return `/check-email?${params}`;
}
