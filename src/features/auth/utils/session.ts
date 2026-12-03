import "server-only";

import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";

import { auth } from "@/lib/auth";

import { safeRedirect } from "./safe-redirect";

/** The current session, deduplicated per request. */
export const getSession = cache(async () => auth.api.getSession({ headers: await headers() }));

/** For server components: redirect to sign-in when signed out. */
export async function requireUser(returnTo: string) {
  const session = await getSession();

  if (!session) redirect(`/sign-in?next=${encodeURIComponent(safeRedirect(returnTo))}`);

  return session;
}

/** For server components: sign-in for guests, 404 for non-admins (hides that the admin area exists). */
export async function requireAdmin(returnTo: string) {
  const session = await requireUser(returnTo);

  if (session.user.role !== "admin") notFound();

  return session;
}
