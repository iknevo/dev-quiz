type InboxLink = { label: string; href: string };

const PROVIDERS: Array<{ domains: string[]; link: InboxLink }> = [
  {
    domains: ["gmail.com", "googlemail.com"],
    // Search every folder (including spam) for our emails.
    link: {
      label: "Open Gmail",
      href: "https://mail.google.com/mail/u/0/#search/DevQuiz+in%3Aanywhere",
    },
  },
  {
    domains: ["outlook.com", "hotmail.com", "live.com", "msn.com"],
    link: { label: "Open Outlook", href: "https://outlook.live.com/mail/0/" },
  },
  {
    domains: ["yahoo.com", "ymail.com"],
    link: { label: "Open Yahoo Mail", href: "https://mail.yahoo.com/" },
  },
  {
    domains: ["icloud.com", "me.com", "mac.com"],
    link: { label: "Open iCloud Mail", href: "https://www.icloud.com/mail" },
  },
  {
    domains: ["proton.me", "protonmail.com", "pm.me"],
    link: { label: "Open Proton Mail", href: "https://mail.proton.me/" },
  },
];

/** A one-click link to the user's webmail, when we recognise the provider. */
export function inboxLinkFor(email: string): InboxLink | null {
  const domain = email.split("@")[1]?.trim().toLowerCase();

  if (!domain) return null;

  return PROVIDERS.find((p) => p.domains.includes(domain))?.link ?? null;
}
