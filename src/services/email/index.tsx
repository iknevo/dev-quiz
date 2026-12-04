import "server-only";

import { render } from "@react-email/components";
import type * as React from "react";

import {
  DeleteAccountEmail,
  MagicLinkEmail,
  ResetPasswordEmail,
  VerifyEmail,
} from "./templates/auth-emails";
import { getMailer } from "./transport";

async function sendEmail(to: string, subject: string, element: React.ReactElement) {
  const [html, text] = await Promise.all([render(element), render(element, { plainText: true })]);

  await getMailer().send({ to, subject, html, text });
}

type LinkEmail = { to: string; name?: string; url: string };

export const sendVerificationEmail = ({ to, name, url }: LinkEmail) =>
  sendEmail(to, "Confirm your DevQuiz email", <VerifyEmail name={name} url={url} />);

export const sendMagicLinkEmail = ({ to, url }: LinkEmail) =>
  sendEmail(to, "Your DevQuiz sign-in link", <MagicLinkEmail url={url} />);

export const sendResetPasswordEmail = ({ to, name, url }: LinkEmail) =>
  sendEmail(to, "Reset your DevQuiz password", <ResetPasswordEmail name={name} url={url} />);

export const sendDeleteAccountEmail = ({ to, name, url }: LinkEmail) =>
  sendEmail(
    to,
    "Confirm deleting your DevQuiz account",
    <DeleteAccountEmail name={name} url={url} />
  );
