import { createHmac } from "node:crypto";
import { z } from "zod";
import {
  ConnectError,
  type ConnectedAccount,
  type ConnectProvider,
} from "./types";

/**
 * Facebook Login for the owner's Pages and the Instagram professional
 * accounts linked to them.
 *
 * What is kept is the Page access token. Derived from a long-lived user
 * token it does not expire, and it is the token both Page and Instagram
 * publishing use. The user tokens exist only inside `connect()`.
 */

export const META_GRAPH_VERSION = "v27.0";

export const META_SCOPES = [
  "pages_show_list",
  "pages_read_engagement",
  "pages_manage_posts",
  "instagram_basic",
  "instagram_content_publish",
] as const;

const DIALOG = `https://www.facebook.com/${META_GRAPH_VERSION}/dialog/oauth`;
const GRAPH = `https://graph.facebook.com/${META_GRAPH_VERSION}`;

/** A cap on `/me/accounts` pages followed, so a bad cursor cannot loop. */
const MAX_PAGES = 20;

/** How long one Graph call may take before the connect gives up. */
const TIMEOUT_MS = 10_000;

const tokenResponse = z.object({ access_token: z.string().min(1) });

const accountsResponse = z.object({
  data: z.array(
    z.object({
      id: z.string().min(1),
      name: z.string().optional(),
      // Absent when the owner's role on the Page does not allow a token.
      access_token: z.string().min(1).optional(),
      instagram_business_account: z
        .object({ id: z.string().min(1), username: z.string().optional() })
        .optional(),
    }),
  ),
  paging: z
    .object({
      cursors: z.object({ after: z.string().optional() }).optional(),
      next: z.string().optional(),
    })
    .optional(),
});

type MetaDeps = {
  appId?: string;
  appSecret?: string;
  fetch?: typeof fetch;
};

export function createMetaProvider(deps: MetaDeps): ConnectProvider {
  const { appId, appSecret } = deps;
  const doFetch = deps.fetch ?? fetch;

  function credentials() {
    if (!appId || !appSecret) throw new ConnectError("not_configured");
    return { appId, appSecret };
  }

  /**
   * Every failure becomes the same `upstream` error. The response body and
   * the URL (which can carry the app secret or a token) are dropped here.
   */
  async function getJson<T>(
    url: URL,
    schema: z.ZodType<T>,
    bearer?: string,
  ): Promise<T> {
    let body: unknown;
    try {
      const response = await doFetch(url, {
        headers: bearer ? { Authorization: `Bearer ${bearer}` } : undefined,
        cache: "no-store",
        redirect: "error",
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      if (!response.ok) throw new Error("status");
      body = await response.json();
    } catch {
      throw new ConnectError("upstream");
    }
    const parsed = schema.safeParse(body);
    if (!parsed.success) throw new ConnectError("upstream");
    return parsed.data;
  }

  async function exchange(params: Record<string, string>): Promise<string> {
    const { appId, appSecret } = credentials();
    const url = new URL(`${GRAPH}/oauth/access_token`);
    url.search = new URLSearchParams({
      client_id: appId,
      client_secret: appSecret,
      ...params,
    }).toString();
    return (await getJson(url, tokenResponse)).access_token;
  }

  return {
    id: "meta",
    name: "Meta",
    networks: ["facebook", "instagram"],

    isConfigured: () => Boolean(appId && appSecret),

    getAuthorizationUrl({ redirectUri, state }) {
      const url = new URL(DIALOG);
      url.search = new URLSearchParams({
        client_id: credentials().appId,
        redirect_uri: redirectUri,
        state,
        response_type: "code",
        scope: META_SCOPES.join(","),
      }).toString();
      return url.toString();
    },

    async connect({ code, redirectUri }) {
      const { appSecret } = credentials();

      const shortLived = await exchange({ redirect_uri: redirectUri, code });
      const userToken = await exchange({
        grant_type: "fb_exchange_token",
        fb_exchange_token: shortLived,
      });

      // Proves to Meta that the call comes from a holder of the app secret,
      // so a leaked token alone is not enough to make it.
      const proof = createHmac("sha256", appSecret)
        .update(userToken)
        .digest("hex");

      const accounts: ConnectedAccount[] = [];
      let after: string | undefined;
      for (let page = 0; page < MAX_PAGES; page++) {
        const url = new URL(`${GRAPH}/me/accounts`);
        url.search = new URLSearchParams({
          fields:
            "id,name,access_token,instagram_business_account{id,username}",
          limit: "100",
          appsecret_proof: proof,
          ...(after ? { after } : {}),
        }).toString();
        const result = await getJson(url, accountsResponse, userToken);

        for (const item of result.data) {
          // A Page that came back without a token cannot be posted to. It is
          // skipped rather than failing the Pages that can.
          if (!item.access_token) continue;
          const tokens = { accessToken: item.access_token };
          const name = item.name || `Page ${item.id}`;
          accounts.push({
            network: "facebook",
            externalId: item.id,
            handle: name,
            tokens,
          });
          const instagram = item.instagram_business_account;
          if (instagram) {
            accounts.push({
              network: "instagram",
              externalId: instagram.id,
              handle: instagram.username ? `@${instagram.username}` : name,
              tokens,
            });
          }
        }

        after = result.paging?.next ? result.paging.cursors?.after : undefined;
        if (!after) break;
      }

      if (accounts.length === 0) throw new ConnectError("no_accounts");
      return accounts;
    },
  };
}
