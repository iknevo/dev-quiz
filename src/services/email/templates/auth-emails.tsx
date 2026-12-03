import { Text } from "@react-email/components";

import { EmailLayout } from "./layout";

type LinkEmailProps = { name?: string; url: string };

const greeting = (name?: string) => (name ? `Hi ${name},` : "Hi,");

export function VerifyEmail({ name, url }: LinkEmailProps) {
  return (
    <EmailLayout
      preview="Confirm your email to start playing DevQuiz"
      title="Confirm your email"
      action={{ label: "Verify email", href: url }}
      footnote="If you didn't create a DevQuiz account, you can ignore this email. The link expires in 1 hour."
    >
      <Text>{greeting(name)}</Text>
      <Text>
        One more step: confirm this is your email address and your progress will be saved.
      </Text>
    </EmailLayout>
  );
}

export function MagicLinkEmail({ url }: LinkEmailProps) {
  return (
    <EmailLayout
      preview="Your DevQuiz sign-in link"
      title="Press start"
      action={{ label: "Sign in", href: url }}
      footnote="This link signs you in and expires in 10 minutes. If you didn't ask for it, ignore this email."
    >
      <Text>Here&apos;s your one-time sign-in link for DevQuiz.</Text>
    </EmailLayout>
  );
}

export function ResetPasswordEmail({ name, url }: LinkEmailProps) {
  return (
    <EmailLayout
      preview="Reset your DevQuiz password"
      title="Reset password"
      action={{ label: "Choose new password", href: url }}
      footnote="If you didn't request a reset, you can ignore this email. Your password won't change. The link expires in 1 hour."
    >
      <Text>{greeting(name)}</Text>
      <Text>Someone (hopefully you) asked to reset your DevQuiz password.</Text>
    </EmailLayout>
  );
}
