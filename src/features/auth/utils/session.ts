import "server-only";

import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";

import { auth } from "@/lib/auth";

import { safeRedirect } from "./safe-redirect";
import { type Role, hasRole } from "@/features/core/types/user.types";

/** The current session, deduplicated per request. */
export const getSession = cache(async () => auth.api.getSession({ headers: await headers() }));

export type Session = NonNullable<Awaited<ReturnType<typeof getSession>>>;
export type { Role };

type GuestOnlyOptions = {
  guestOnly: true;
  /** Where a signed-in visitor is sent instead. Defaults to "/". */
  returnTo?: string | null;
};

type SignedInOptions = {
  guestOnly?: false;
  /** Minimum role. Omit (or "user") for any signed-in user. */
  role?: Role;
  /** Where to come back to after signing in. Defaults to "/". */
  returnTo?: string | null;
};

/**
 * One guard for server components (pages and route files), checked per page:
 * layouts don't re-render on client navigation, so never guard only there.
 *
 * - `{ guestOnly: true }`: signed-in visitors are redirected to `returnTo`.
 * - otherwise: guests go to `/sign-in?next=returnTo`; a user below `role` gets a 404,
 *   which hides that the admin and contributor areas exist.
 *
 * Data access is guarded separately by the tRPC procedures.
 */
export async function protect(options: GuestOnlyOptions): Promise<null>;
export async function protect(options?: SignedInOptions): Promise<Session>;
export async function protect(
  options: GuestOnlyOptions | SignedInOptions = {}
): Promise<Session | null> {
  const session = await getSession();
  const returnTo = safeRedirect(options.returnTo ?? null);

  if (options.guestOnly) {
    if (session) redirect(returnTo);

    return null;
  }

  if (!session) redirect(`/sign-in?next=${encodeURIComponent(returnTo)}`);

  if (options.role && !hasRole(session.user.role, options.role)) notFound();

  return session;
}
