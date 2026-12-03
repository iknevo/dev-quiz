import { AuthLayout } from "../components/auth-layout";
import { ForgotPasswordForm } from "../components/forgot-password-form";
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Forgot password" };

export default function ForgotPasswordRoute() {
  return (
    <AuthLayout
      title="Forgot password"
      subtitle="We'll email you a link to choose a new one."
      footer={
        <Link href="/sign-in" className="text-foreground underline underline-offset-4">
          Back to sign in
        </Link>
      }
    >
      <ForgotPasswordForm />
    </AuthLayout>
  );
}
