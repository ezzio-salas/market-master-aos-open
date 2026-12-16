import { NextResponse, type NextRequest } from "next/server";
import { isPublicPath } from "@/config/navigation";
import { env } from "@/env";
import { getAuth0 } from "@/lib/auth0";
import { identityFromClaims } from "@/lib/identity";

/** A redirect still has to carry any session cookie the Auth0 middleware set. */
function redirectKeepingCookies(from: NextResponse, to: URL) {
  const redirect = NextResponse.redirect(to);
  for (const cookie of from.cookies.getAll()) {
    redirect.cookies.set(cookie);
  }
  return redirect;
}

export async function proxy(request: NextRequest) {
  const auth0 = getAuth0();
  const authRes = await auth0.middleware(request);
  const { pathname } = request.nextUrl;

  // The SDK mounts /auth/login, /auth/logout and /auth/callback here.
  if (pathname.startsWith("/auth")) return authRes;

  // The same test the server applies, so the two never disagree.
  const signedIn = Boolean(
    identityFromClaims(
      (await auth0.getSession(request))?.user,
      env().AUTH0_ORGANIZATION,
    ),
  );

  // The demo is public and reads nothing: it never needs the session.
  if (!signedIn && !isPublicPath(pathname)) {
    return redirectKeepingCookies(authRes, new URL("/login", request.url));
  }
  if (signedIn && pathname === "/login") {
    return redirectKeepingCookies(authRes, new URL("/", request.url));
  }
  return authRes;
}

export const config = {
  // Everything except API routes (they authenticate themselves) and static
  // files: build output, the image optimizer, the dock icons, the Auth0
  // mark, and the favicon. The trailing slashes matter: without them a page
  // such as `/api-keys` would be skipped along with `/api/...`. The optimizer
  // is the exception, because it is served at `/_next/image` itself, with a
  // query string. `/auth/*` stays included: that is where Auth0 mounts its
  // routes.
  matcher: [
    "/((?!api/|_next/static/|_next/image$|icons/|brand/|favicon\\.ico$).*)",
  ],
};
