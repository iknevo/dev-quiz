import "server-only";

import { betterAuth } from "better-auth";
import { mongodbAdapter } from "better-auth/adapters/mongodb";
import { APIError, createAuthMiddleware, isAPIError } from "better-auth/api";
import { nextCookies } from "better-auth/next-js";
import { admin, magicLink } from "better-auth/plugins";

import { signBanToken } from "@/lib/ban-token";
import { db, mongoClient } from "@/lib/db";
import { env } from "@/lib/env";

import { deleteUserData } from "@/features/core/server/user-data.service";
import {
  sendDeleteAccountEmail,
  sendMagicLinkEmail,
  sendResetPasswordEmail,
  sendVerificationEmail,
} from "@/services/email";

/** Sign-ins a user starts by clicking an emailed link (a plain GET, so errors must redirect). */
const LINK_SIGN_IN_PATHS = new Set(["/magic-link/verify", "/verify-email"]);

/**
 * Admins can't delete themselves: another admin demotes them first, so the
 * app never loses its last admin by accident.
 */
function assertDeletable(user: object) {
  if ("role" in user && user.role === "admin") {
    throw new APIError("BAD_REQUEST", {
      code: "ADMIN_CANNOT_DELETE",
      message: "Admins can't delete their account. Ask another admin to demote you first.",
    });
  }
}

/** OAuth providers whose keys are configured; the others are left out. */
export const enabledSocialProviders = {
  github: Boolean(env.GITHUB_CLIENT_ID && env.GITHUB_CLIENT_SECRET),
  google: Boolean(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET),
};

export const auth = betterAuth({
  appName: "DevQuiz",
  baseURL: env.BETTER_AUTH_URL,
  secret: env.BETTER_AUTH_SECRET,
  // Passing the client enables transactions (Atlas runs as a replica set).
  database: mongodbAdapter(db, { client: mongoClient }),

  emailAndPassword: {
    enabled: true,
    requireEmailVerification: true,
    minPasswordLength: 8,
    revokeSessionsOnPasswordReset: true,
    sendResetPassword: async ({ user, url }) => {
      await sendResetPasswordEmail({ to: user.email, name: user.name, url });
    },
  },
  emailVerification: {
    sendOnSignUp: true,
    // Signing in unverified resends the link, so nobody gets stuck.
    sendOnSignIn: true,
    autoSignInAfterVerification: true,
    sendVerificationEmail: async ({ user, url }) => {
      await sendVerificationEmail({ to: user.email, name: user.name, url });
    },
  },

  socialProviders: {
    ...(enabledSocialProviders.github && {
      github: { clientId: env.GITHUB_CLIENT_ID!, clientSecret: env.GITHUB_CLIENT_SECRET! },
    }),
    ...(enabledSocialProviders.google && {
      google: { clientId: env.GOOGLE_CLIENT_ID!, clientSecret: env.GOOGLE_CLIENT_SECRET! },
    }),
  },
  user: {
    deleteUser: {
      enabled: true,
      // Every user confirms by email, whether they have a password, a magic link or OAuth.
      sendDeleteAccountVerification: async ({ user, url }) => {
        assertDeletable(user);
        await sendDeleteAccountEmail({ to: user.email, name: user.name, url });
      },
      beforeDelete: async (user) => {
        assertDeletable(user);
        await deleteUserData(user.id);
      },
    },
  },
  account: {
    // Signing in with GitHub/Google using an email that already has an account links them.
    accountLinking: { enabled: true, trustedProviders: ["github", "google"] },
  },

  hooks: {
    /**
     * Link-based sign-ins (magic link, email verification) are plain GETs, and
     * a banned user's error would render as raw JSON. Send them to the sign-in
     * page instead, which explains the ban. Password sign-in handles the same
     * error in the form; OAuth redirects to errorCallbackURL by itself.
     */
    after: createAuthMiddleware(async (ctx) => {
      const returned = ctx.context.returned;

      if (
        LINK_SIGN_IN_PATHS.has(ctx.path) &&
        isAPIError(returned) &&
        returned.body?.code === "BANNED_USER"
      ) {
        const token = encodeURIComponent(String(returned.body.message));

        // A real 302: throwing ctx.redirect here would keep the original 403 status.
        return new Response(null, {
          status: 302,
          headers: { Location: `/sign-in?error=BANNED_USER&ban=${token}` },
        });
      }

      // The emailed delete link is a GET too. On success it redirects (a FOUND
      // "error"); anything else (expired token, other browser) goes to settings.
      if (
        ctx.path === "/delete-user/callback" &&
        isAPIError(returned) &&
        returned.status !== "FOUND"
      ) {
        return new Response(null, {
          status: 302,
          headers: { Location: "/settings?delete=failed" },
        });
      }
    }),
  },

  // Database storage so limits hold across serverless instances.
  // AUTH_RATE_LIMIT=off is for e2e runs only (many sign-ups from one IP in seconds).
  rateLimit: { enabled: env.AUTH_RATE_LIMIT !== "off", storage: "database" },

  plugins: [
    admin({
      defaultRole: "user",
      adminRoles: ["admin"],
      // The BANNED_USER error carries a signed token instead of prose, so every
      // sign-in path can send the user to /sign-in, which shows the ban's
      // reason and end date from the database.
      bannedUserMessage: (user) => signBanToken(user.id),
    }),
    magicLink({
      expiresIn: 60 * 10,
      sendMagicLink: async ({ email, url }) => {
        await sendMagicLinkEmail({ to: email, url });
      },
    }),
    nextCookies(), // must be last
  ],
});

export type Session = typeof auth.$Infer.Session;
export type SessionUser = Session["user"];
