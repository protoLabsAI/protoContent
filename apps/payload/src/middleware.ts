import { NextResponse, type NextRequest } from "next/server";

/**
 * Host-based routing for the consulting brand.
 *
 * protolabs.consulting (apex + www) and consulting.protolabs.studio are
 * separate front doors that should land visitors directly on the
 * consulting content rather than the studio marketing root. They all
 * share the same Payload deployment.
 *
 * Strategy: rewrite the request URL (not redirect) so the user-visible
 * URL stays branded — e.g. https://protolabs.consulting/ keeps showing
 * `protolabs.consulting` in the address bar while Payload serves the
 * `/consulting` page underneath. Same trick for `consulting.protolabs.studio`.
 *
 * Only the root path is rewritten; sub-paths under those hosts pass
 * through untouched so Payload's existing routes (admin, api, etc.)
 * still work when accessed from any host.
 */

const CONSULTING_HOSTS = new Set([
  "protolabs.consulting",
  "www.protolabs.consulting",
  "consulting.protolabs.studio",
]);

export function middleware(request: NextRequest) {
  // nextUrl.hostname already lowercases and strips any port suffix,
  // so a request to e.g. `protolabs.consulting:443` still matches.
  const host = request.nextUrl.hostname;

  if (CONSULTING_HOSTS.has(host) && request.nextUrl.pathname === "/") {
    const rewritten = request.nextUrl.clone();
    rewritten.pathname = "/consulting";
    return NextResponse.rewrite(rewritten);
  }

  return NextResponse.next();
}

export const config = {
  // Only run on the root request — leave every other path alone so
  // /admin, /api, and route handlers keep their normal behavior.
  matcher: "/",
};
