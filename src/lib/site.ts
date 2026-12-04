/** Where players reach a human (ban appeals, account problems). */
export const SUPPORT_EMAIL = "iknevo.dev@gmail.com";

/** A mailto link to support, optionally with a prefilled subject. */
export const supportMailto = (subject?: string) =>
  `mailto:${SUPPORT_EMAIL}${subject ? `?subject=${encodeURIComponent(subject)}` : ""}`;
