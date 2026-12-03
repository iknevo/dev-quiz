import { z } from "zod";

const email = z.email("Enter a valid email address").trim().toLowerCase();
const password = z.string().min(8, "Use at least 8 characters").max(128, "Too long");

export const signInSchema = z.object({ email, password: z.string().min(1, "Enter your password") });
export const emailOnlySchema = z.object({ email });
export const signUpSchema = z
  .object({
    name: z.string().trim().min(2, "At least 2 characters").max(50, "Too long"),
    email,
    password,
    confirmPassword: z.string(),
  })
  .refine((v) => v.password === v.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords don't match",
  });
export const resetPasswordSchema = z
  .object({ password, confirmPassword: z.string() })
  .refine((v) => v.password === v.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords don't match",
  });

export type SignInValues = z.infer<typeof signInSchema>;
export type EmailOnlyValues = z.infer<typeof emailOnlySchema>;
export type SignUpValues = z.infer<typeof signUpSchema>;
export type ResetPasswordValues = z.infer<typeof resetPasswordSchema>;
