import { SUPPORT_EMAIL } from "@/lib/site";

type AuthError = { code?: string; message?: string; status?: number } | null | undefined;

const MESSAGES: Record<string, string> = {
  INVALID_EMAIL_OR_PASSWORD: "That email and password don't match.",
  EMAIL_NOT_VERIFIED: "Confirm your email first. We've sent you a fresh link.",
  USER_ALREADY_EXISTS: "An account with that email already exists. Try signing in.",
  USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL:
    "An account with that email already exists. Try signing in.",
  PASSWORD_TOO_SHORT: "Use at least 8 characters.",
  INVALID_TOKEN: "That link is invalid or has expired. Request a new one.",
  BANNED_USER: `This account has been suspended. Contact ${SUPPORT_EMAIL} if you think that's a mistake.`,
};

/** Turns a Better Auth client error into a sentence for the UI. */
export function authErrorMessage(error: AuthError) {
  if (!error) return "Something went wrong. Please try again.";
  if (error.status === 429) return "Too many attempts. Wait a minute and try again.";

  return (
    (error.code && MESSAGES[error.code]) ||
    error.message ||
    "Something went wrong. Please try again."
  );
}

/**
 * Messages for `?error=` on the sign-in page, after an OAuth or magic-link
 * redirect. `via` (set on our errorCallbackURL) picks the fallback for codes
 * we don't map, such as a provider's access_denied. BANNED_USER is handled by
 * the page itself.
 */
export function redirectErrorMessage(code: string | undefined, via?: string) {
  if (!code) return null;

  const known = MESSAGES[code.toUpperCase()];

  if (known) return known;
  if (via === "oauth") return "Signing in with that provider didn't work. Please try again.";

  return "That link is invalid or has expired. Request a new one.";
}
