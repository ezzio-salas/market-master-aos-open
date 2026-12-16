import { NextResponse, type NextRequest } from "next/server";
import { getConnectProvider } from "@/integrations/social/connect/registry";
import { baseUrl } from "@/lib/base-url";
import {
  createOAuthState,
  OAUTH_STATE_COOKIE,
  OAUTH_STATE_TTL_SECONDS,
} from "@/lib/oauth-state";
import { getRequestSession } from "@/lib/auth";
import {
  connectReturnPath,
  parseConnectReturn,
} from "@/modules/accounts/connect-return";
import { can } from "@/modules/identity/permissions";

/** Sends a signed-in person who may manage accounts to the provider. */
export async function GET(
  request: NextRequest,
  context: RouteContext<"/api/oauth/[provider]/start">,
) {
  const session = await getRequestSession(request);
  if (!session) return NextResponse.redirect(new URL("/login", request.url));

  // Starting a connect is the owner's decision. Browsers say where a
  // navigation came from; one started by another site is refused, so a
  // hostile page cannot walk the owner through a connect they did not ask for.
  const site = request.headers.get("sec-fetch-site");
  if (site && site !== "same-origin" && site !== "none") {
    return NextResponse.redirect(new URL("/accounts", request.url));
  }

  // Where to come back to: Accounts, or the welcome tour that sent them.
  const returnTo = parseConnectReturn(request.nextUrl.searchParams.get("from"));
  const back = (result: string) =>
    NextResponse.redirect(
      new URL(connectReturnPath(returnTo, result), request.url),
    );

  if (!can(session.role, "accounts:manage")) return back("error=forbidden");

  const { provider: providerId } = await context.params;
  const provider = getConnectProvider(providerId);
  if (!provider) return new NextResponse("Not found", { status: 404 });

  if (!provider.isConfigured()) return back("error=not_configured");

  const { state, cookieValue } = await createOAuthState(provider.id, {
    userId: session.userId,
    workspaceId: session.workspaceId,
    returnTo,
  });
  const response = NextResponse.redirect(
    provider.getAuthorizationUrl({
      redirectUri: `${baseUrl()}/api/oauth/${provider.id}/callback`,
      state,
    }),
  );
  response.cookies.set(OAUTH_STATE_COOKIE, cookieValue, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    // Lax, not strict: the cookie must come back on the provider's redirect.
    sameSite: "lax",
    path: "/api/oauth",
    maxAge: OAUTH_STATE_TTL_SECONDS,
  });
  return response;
}
