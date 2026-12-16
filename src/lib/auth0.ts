import { Auth0Client } from "@auth0/nextjs-auth0/server";
import { env } from "@/env";
import { baseUrl } from "./base-url";

let client: Auth0Client | undefined;

/**
 * Auth0 session for this app. Built on first use so `next build` can run
 * without secrets; the first request that needs a session validates them.
 *
 * The origin is `baseUrl()`, the same one social connect uses. It is never
 * taken from the request host.
 */
export function getAuth0(): Auth0Client {
  if (!client) {
    const config = env();
    client = new Auth0Client({
      domain: config.AUTH0_DOMAIN,
      clientId: config.AUTH0_CLIENT_ID,
      clientSecret: config.AUTH0_CLIENT_SECRET,
      secret: config.AUTH0_SECRET,
      appBaseUrl: baseUrl(),
      authorizationParameters: {
        scope: "openid profile email",
        organization: config.AUTH0_ORGANIZATION,
      },
      session: { absoluteDuration: 60 * 60 * 24 * 7 },
      // On by default in the SDK. Nothing in the browser needs the token.
      enableAccessTokenEndpoint: false,
    });
  }
  return client;
}
