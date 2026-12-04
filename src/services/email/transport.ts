import "server-only";

import { appendFile } from "node:fs/promises";
import nodemailer, { type Transporter } from "nodemailer";

import { env } from "@/lib/env";

export type OutgoingEmail = {
  to: string;
  subject: string;
  html: string;
  text: string;
};

type Mailer = { send: (email: OutgoingEmail) => Promise<void> };

/**
 * Logs emails instead of sending them. Used for local testing and e2e, where
 * EMAIL_OUTBOX_FILE also collects them as JSON lines for the tests to read.
 */
const consoleMailer: Mailer = {
  async send({ to, subject, text }) {
    console.info(`\n[email:console] to=${to} subject="${subject}"\n${text}\n`);

    if (env.EMAIL_OUTBOX_FILE) {
      await appendFile(env.EMAIL_OUTBOX_FILE, `${JSON.stringify({ to, subject, text })}\n`);
    }
  },
};

function smtpMailer(user: string, pass: string): Mailer {
  // Gmail SMTP with an App Password (requires 2-step verification on the account).
  const transporter: Transporter = nodemailer.createTransport({
    service: "gmail",
    auth: { user, pass },
  });

  return {
    async send({ to, subject, html, text }) {
      await transporter.sendMail({ from: `DevQuiz <${user}>`, to, subject, html, text });
    },
  };
}

let mailer: Mailer | undefined;

export function getMailer(): Mailer {
  if (mailer) return mailer;

  const hasGmail = Boolean(env.GMAIL_USER && env.GMAIL_APP_PASSWORD);
  const mode = env.EMAIL_TRANSPORT ?? (hasGmail ? "smtp" : "console");

  if (mode === "smtp") {
    if (!env.GMAIL_USER || !env.GMAIL_APP_PASSWORD) {
      throw new Error(
        "EMAIL_TRANSPORT=smtp needs GMAIL_USER and GMAIL_APP_PASSWORD (see DEPLOY.md)"
      );
    }
    mailer = smtpMailer(env.GMAIL_USER, env.GMAIL_APP_PASSWORD);
  } else {
    if (env.NODE_ENV === "production" && !env.EMAIL_TRANSPORT) {
      // Never silently drop auth emails in production.
      throw new Error(
        "No email transport configured: set GMAIL_USER and GMAIL_APP_PASSWORD (see DEPLOY.md)"
      );
    }
    mailer = consoleMailer;
  }

  return mailer;
}
