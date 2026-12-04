import { getSessionCookie } from "better-auth/cookies";
import { type NextRequest, NextResponse } from "next/server";

/**
 * Optimistic redirect for signed-out visitors: it only checks that a session
 * cookie exists. The real checks run on the server (protect()
 * and the tRPC procedures), so a forged cookie gets nothing.
 */
export function proxy(request: NextRequest) {
  if (getSessionCookie(request)) return NextResponse.next();

  const { pathname, search } = request.nextUrl;
  const url = new URL("/sign-in", request.url);

  url.searchParams.set("next", `${pathname}${search}`);

  return NextResponse.redirect(url);
}

export const config = {
  matcher: [
    "/admin/:path*",
    "/contribute/:path*",
    "/profile/:path*",
    "/review/:path*",
    "/settings/:path*",
    "/saved/:path*",
  ],
};
