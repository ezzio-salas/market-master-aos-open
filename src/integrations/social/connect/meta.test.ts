import { createHmac } from "node:crypto";
import { describe, expect, it, vi } from "vitest";
import { createMetaProvider, META_GRAPH_VERSION } from "./meta";
import { ConnectError } from "./types";

const APP_ID = "1234567890";
const APP_SECRET = "app-secret-do-not-leak";
const REDIRECT = "https://desk.example.com/api/oauth/meta/callback";

type Call = { url: URL; authorization: string | null };

/** A fetch that answers from a queue and records what it was asked. */
function fakeFetch(responses: (object | { status: number })[]) {
  const calls: Call[] = [];
  const queue = [...responses];
  const fn = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    calls.push({
      url: new URL(String(input)),
      authorization: new Headers(init?.headers).get("authorization"),
    });
    const next = queue.shift();
    if (!next) throw new Error("unexpected request");
    if ("status" in next) {
      return new Response('{"error":{"message":"upstream detail"}}', {
        status: next.status,
      });
    }
    return Response.json(next);
  });
  return { fetch: fn as unknown as typeof fetch, calls };
}

const provider = (fetchImpl?: typeof fetch) =>
  createMetaProvider({
    appId: APP_ID,
    appSecret: APP_SECRET,
    fetch: fetchImpl,
  });

const SHORT = { access_token: "short-user-token" };
const LONG = { access_token: "long-user-token" };

describe("Meta authorization URL", () => {
  it("sends the owner to the Facebook dialog with the exact parameters", () => {
    const url = new URL(
      provider().getAuthorizationUrl({ redirectUri: REDIRECT, state: "s-1" }),
    );
    expect(url.origin + url.pathname).toBe(
      `https://www.facebook.com/${META_GRAPH_VERSION}/dialog/oauth`,
    );
    expect(Object.fromEntries(url.searchParams)).toEqual({
      client_id: APP_ID,
      redirect_uri: REDIRECT,
      state: "s-1",
      response_type: "code",
      scope:
        "pages_show_list,pages_read_engagement,pages_manage_posts,instagram_basic,instagram_content_publish",
    });
    expect(url.toString()).not.toContain(APP_SECRET);
  });
});

describe("Meta connect", () => {
  it("exchanges the code, upgrades the token, then lists Pages", async () => {
    const { fetch, calls } = fakeFetch([
      SHORT,
      LONG,
      {
        data: [
          {
            id: "page-1",
            name: "Forma Studio",
            access_token: "page-token-1",
            instagram_business_account: { id: "ig-1", username: "forma" },
          },
          { id: "page-2", name: "Side Project", access_token: "page-token-2" },
        ],
      },
    ]);

    const accounts = await provider(fetch).connect({
      code: "the-code",
      redirectUri: REDIRECT,
    });

    expect(accounts).toEqual([
      {
        network: "facebook",
        externalId: "page-1",
        handle: "Forma Studio",
        tokens: { accessToken: "page-token-1" },
      },
      {
        network: "instagram",
        externalId: "ig-1",
        handle: "@forma",
        tokens: { accessToken: "page-token-1" },
      },
      {
        network: "facebook",
        externalId: "page-2",
        handle: "Side Project",
        tokens: { accessToken: "page-token-2" },
      },
    ]);

    const graph = `https://graph.facebook.com/${META_GRAPH_VERSION}`;
    expect(calls[0].url.origin + calls[0].url.pathname).toBe(
      `${graph}/oauth/access_token`,
    );
    expect(Object.fromEntries(calls[0].url.searchParams)).toEqual({
      client_id: APP_ID,
      client_secret: APP_SECRET,
      redirect_uri: REDIRECT,
      code: "the-code",
    });
    expect(Object.fromEntries(calls[1].url.searchParams)).toEqual({
      client_id: APP_ID,
      client_secret: APP_SECRET,
      grant_type: "fb_exchange_token",
      fb_exchange_token: "short-user-token",
    });

    expect(calls[2].url.origin + calls[2].url.pathname).toBe(
      `${graph}/me/accounts`,
    );
    expect(calls[2].authorization).toBe("Bearer long-user-token");
    expect(calls[2].url.searchParams.get("appsecret_proof")).toBe(
      createHmac("sha256", APP_SECRET).update("long-user-token").digest("hex"),
    );
    // The token travels in the header, never in the URL.
    expect(calls[2].url.toString()).not.toContain("long-user-token");
    expect(calls[2].url.toString()).not.toContain(APP_SECRET);
  });

  it("follows pagination", async () => {
    const { fetch, calls } = fakeFetch([
      SHORT,
      LONG,
      {
        data: [{ id: "page-1", name: "One", access_token: "t1" }],
        paging: { cursors: { after: "cursor-2" }, next: "https://next" },
      },
      { data: [{ id: "page-2", name: "Two", access_token: "t2" }] },
    ]);

    const accounts = await provider(fetch).connect({
      code: "c",
      redirectUri: REDIRECT,
    });

    expect(accounts.map((account) => account.externalId)).toEqual([
      "page-1",
      "page-2",
    ]);
    expect(calls[3].url.searchParams.get("after")).toBe("cursor-2");
    // The `next` URL Meta supplies is never fetched as given.
    expect(calls[3].url.hostname).toBe("graph.facebook.com");
  });

  it("skips a Page that came back without a token, keeping the rest", async () => {
    const { fetch } = fakeFetch([
      SHORT,
      LONG,
      {
        data: [
          { id: "page-1", name: "No Token" },
          { id: "page-2", access_token: "t2" },
        ],
      },
    ]);
    const accounts = await provider(fetch).connect({
      code: "c",
      redirectUri: REDIRECT,
    });
    expect(accounts).toEqual([
      {
        network: "facebook",
        externalId: "page-2",
        handle: "Page page-2",
        tokens: { accessToken: "t2" },
      },
    ]);
  });

  it("reports no accounts when no Page came back with a token", async () => {
    const { fetch } = fakeFetch([
      SHORT,
      LONG,
      { data: [{ id: "p", name: "x" }] },
    ]);
    await expect(
      provider(fetch).connect({ code: "c", redirectUri: REDIRECT }),
    ).rejects.toMatchObject({ code: "no_accounts" });
  });

  it("gives every Graph call a timeout", async () => {
    const signals: (AbortSignal | null | undefined)[] = [];
    const recording = (async (
      _input: RequestInfo | URL,
      init?: RequestInit,
    ) => {
      signals.push(init?.signal);
      return Response.json(signals.length < 3 ? SHORT : { data: [] });
    }) as unknown as typeof fetch;
    await provider(recording)
      .connect({ code: "c", redirectUri: REDIRECT })
      .catch(() => {});
    expect(signals).toHaveLength(3);
    for (const signal of signals) expect(signal).toBeInstanceOf(AbortSignal);
  });

  it("reports when no Pages were granted", async () => {
    const { fetch } = fakeFetch([SHORT, LONG, { data: [] }]);
    await expect(
      provider(fetch).connect({ code: "c", redirectUri: REDIRECT }),
    ).rejects.toMatchObject({ code: "no_accounts" });
  });

  it.each([
    ["an error status", [{ status: 400 }]],
    ["a malformed body", [{ unexpected: true }]],
    ["a failure after the code was accepted", [SHORT, { status: 500 }]],
    ["a malformed Page list", [SHORT, LONG, { data: [{ name: "no id" }] }]],
  ])("turns %s into a generic upstream error", async (_name, responses) => {
    const { fetch } = fakeFetch(responses);
    const error = await provider(fetch)
      .connect({ code: "c", redirectUri: REDIRECT })
      .catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(ConnectError);
    expect(error).toMatchObject({ code: "upstream" });
    const text = `${(error as Error).message} ${(error as Error).stack}`;
    expect(text).not.toContain(APP_SECRET);
    expect(text).not.toContain("upstream detail");
    expect(text).not.toContain("user-token");
  });

  it("turns a network failure into a generic upstream error", async () => {
    const failing = (async () => {
      throw new Error(`connect ECONNREFUSED ?client_secret=${APP_SECRET}`);
    }) as unknown as typeof fetch;

    const error = await provider(failing)
      .connect({ code: "c", redirectUri: REDIRECT })
      .catch((caught: unknown) => caught);

    expect(error).toMatchObject({ code: "upstream" });
    expect(String((error as Error).stack)).not.toContain(APP_SECRET);
  });
});

describe("Meta without credentials", () => {
  const unconfigured = createMetaProvider({});

  it("says it is not configured", () => {
    expect(unconfigured.isConfigured()).toBe(false);
    expect(provider().isConfigured()).toBe(true);
    expect(createMetaProvider({ appId: APP_ID }).isConfigured()).toBe(false);
  });

  it("refuses to build a URL or connect", async () => {
    expect(() =>
      unconfigured.getAuthorizationUrl({ redirectUri: REDIRECT, state: "s" }),
    ).toThrow(ConnectError);
    await expect(
      unconfigured.connect({ code: "c", redirectUri: REDIRECT }),
    ).rejects.toMatchObject({ code: "not_configured" });
  });
});
