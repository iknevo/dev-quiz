import { createEnv } from "@t3-oss/env-nextjs";
import { z } from "zod";

export const env = createEnv({
  server: {
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
    MONGODB_URI: z.url(),
    MONGODB_DB: z.string().min(1).default("dev-quiz"),
    BETTER_AUTH_SECRET: z.string().min(32),
    BETTER_AUTH_URL: z.url(),
    GITHUB_CLIENT_ID: z.string().min(1).optional(),
    GITHUB_CLIENT_SECRET: z.string().min(1).optional(),
    GOOGLE_CLIENT_ID: z.string().min(1).optional(),
    GOOGLE_CLIENT_SECRET: z.string().min(1).optional(),
    GMAIL_USER: z.email().optional(),
    GMAIL_APP_PASSWORD: z.string().min(1).optional(),
    /** "console" logs emails instead of sending them (local testing). Defaults to smtp when Gmail creds exist. */
    EMAIL_TRANSPORT: z.enum(["smtp", "console"]).optional(),
    /** Tests only ("off" disables auth rate limiting for e2e runs). Never set this in production. */
    AUTH_RATE_LIMIT: z.enum(["on", "off"]).default("on"),
    /** Tests only: with the console transport, also append each email as a JSON line here. */
    EMAIL_OUTBOX_FILE: z.string().min(1).optional(),
  },
  client: {
    NEXT_PUBLIC_APP_URL: z.url(),
  },
  runtimeEnv: {
    NODE_ENV: process.env.NODE_ENV,
    MONGODB_URI: process.env.MONGODB_URI,
    MONGODB_DB: process.env.MONGODB_DB,
    BETTER_AUTH_SECRET: process.env.BETTER_AUTH_SECRET,
    BETTER_AUTH_URL: process.env.BETTER_AUTH_URL,
    GITHUB_CLIENT_ID: process.env.GITHUB_CLIENT_ID,
    GITHUB_CLIENT_SECRET: process.env.GITHUB_CLIENT_SECRET,
    GOOGLE_CLIENT_ID: process.env.GOOGLE_CLIENT_ID,
    GOOGLE_CLIENT_SECRET: process.env.GOOGLE_CLIENT_SECRET,
    GMAIL_USER: process.env.GMAIL_USER,
    GMAIL_APP_PASSWORD: process.env.GMAIL_APP_PASSWORD,
    EMAIL_TRANSPORT: process.env.EMAIL_TRANSPORT,
    EMAIL_OUTBOX_FILE: process.env.EMAIL_OUTBOX_FILE,
    AUTH_RATE_LIMIT: process.env.AUTH_RATE_LIMIT,
    NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL,
  },
  skipValidation: !!process.env.SKIP_ENV_VALIDATION,
  emptyStringAsUndefined: true,
});
