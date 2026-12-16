import { NextResponse, type NextRequest } from "next/server";
import { getConnectProvider } from "@/integrations/social/connect/registry";
import { baseUrl } from "@/lib/base-url";
import { OAUTH_STATE_COOKIE } from "@/lib/oauth-state";
import { getRequestSession } from "@/lib/auth";
import { completeConnect } from "@/modules/accounts/connect-flow";
import { connectReturnPath } from "@/modules/accounts/connect-return";

/** Where the provider sends the owner back after they grant or refuse. */
export async function GET(
  request: NextRequest,
  context: RouteContext<"/api/oauth/[provider]/callback">,
) {
  const session = await getRequestSession(request);
  if (!session) return NextResponse.redirect(new URL("/login", request.url));

  const { provider: providerId } = await context.params;
  const provider = getConnectProvider(providerId);
  if (!provider) return new NextResponse("Not found", { status: 404 });

  const query = request.nextUrl.searchParams;
  const outcome = await completeConnect({
    provider,
    code: query.get("code"),
    error: query.get("error"),
    state: query.get("state"),
    stateCookie: request.cookies.get(OAUTH_STATE_COOKIE)?.value,
    redirectUri: `${baseUrl()}/api/oauth/${provider.id}/callback`,
    userId: session.userId,
  });

  // Only a fixed code or a count goes into the URL, never anything received.
  const result = outcome.ok
    ? `connected=${outcome.count}`
    : `error=${outcome.code}`;
  const response = NextResponse.redirect(
    new URL(connectReturnPath(outcome.returnTo, result), request.url),
  );
  // Single use: whatever happened, this state cannot be presented again.
  response.cookies.set(OAUTH_STATE_COOKIE, "", {
    path: "/api/oauth",
    maxAge: 0,
  });
  return response;
}
