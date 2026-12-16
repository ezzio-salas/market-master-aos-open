/**
 * The app's public origin, for building OAuth redirect URIs. It comes from
 * configuration and never from the request: a `Host` header is whatever the
 * caller sent, and a redirect URI built from it could send an authorization
 * code to someone else's server.
 *
 * In production an origin must be configured. Guessing `localhost` there
 * would only surface later as a confusing error on the provider's page.
 */
export function baseUrl(
  source: Record<string, string | undefined> = process.env,
): string {
  if (source.APP_URL) {
    const url = new URL(source.APP_URL);
    if (url.protocol !== "https:" && url.protocol !== "http:") {
      throw new Error("APP_URL must be an http(s) URL");
    }
    return url.origin;
  }
  if (source.VERCEL_PROJECT_PRODUCTION_URL) {
    return `https://${source.VERCEL_PROJECT_PRODUCTION_URL}`;
  }
  if (source.NODE_ENV === "production") {
    throw new Error("Set APP_URL to the app's public origin");
  }
  return "http://localhost:3000";
}
