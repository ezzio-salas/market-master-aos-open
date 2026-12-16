# Meta Connect Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The owner can connect and disconnect their Facebook Pages and linked Instagram accounts, with tokens encrypted at rest.

**Architecture:** A `ConnectProvider` per OAuth provider under `src/integrations/social/connect/`, two route handlers under `src/app/api/oauth/[provider]/`, an accounts module that owns the database, and the Accounts screen. Routes hold no logic beyond calling the module.

**Tech Stack:** Next.js 16 route handlers, Drizzle, iron-session (state cookie), Vitest with PGlite, `fetch` injected for tests.

**Spec:** `docs/superpowers/specs/2026-11-29-meta-connect-design.md`

## Global Constraints

- Graph API `v27.0`; scopes exactly `pages_show_list,pages_read_engagement,pages_manage_posts,instagram_basic,instagram_content_publish`.
- No token, app secret or upstream response body in any log, thrown message or redirect.
- No new runtime dependencies.
- Read `node_modules/next/dist/docs/` before writing route or page code (`AGENTS.md`).
- Every route and action starts by checking the session.

## Review Focus

- Callback with a `state` that does not match the cookie, or no cookie: no outbound request, nothing saved.
- The same callback URL replayed: the second attempt is refused (state is single use).
- Owner clicks Cancel at Meta (`error=access_denied`): a calm message, nothing saved.
- Meta returns no Pages, or a Page with no Instagram account: clear message; Page still saved.
- Meta is down or returns an error mid-flow: nothing half-saved, no secret in the message.

---

### Task 1: Base URL and env

**Files:** Modify `src/env.ts`, `.env.example`; Create `src/lib/base-url.ts`, `src/lib/base-url.test.ts`

**Produces:** `baseUrl(source?: Record<string, string | undefined>): string` — `APP_URL` without trailing slash, else `https://${VERCEL_PROJECT_PRODUCTION_URL}`, else `http://localhost:3000`. `APP_URL` is an optional URL in the env schema.

- [ ] Tests: each of the three sources; trailing slash stripped; a non-URL `APP_URL` is rejected by `parseEnv`.
- [ ] Implement, run, commit.

### Task 2: OAuth state

**Files:** Create `src/lib/oauth-state.ts`, `src/lib/oauth-state.test.ts`

**Produces:** `OAUTH_STATE_COOKIE = "mm_oauth_state"`, `OAUTH_STATE_TTL_SECONDS = 600`, `createOAuthState(provider: string): Promise<{ state: string; cookieValue: string }>`, `verifyOAuthState(cookieValue: string | undefined, provider: string, state: string | null): Promise<boolean>`.

- [ ] Tests: round trip is true; wrong state, wrong provider, missing cookie, tampered cookie and null state are false; two calls give different states.
- [ ] Implement with `sealData`/`unsealData` and `safeEqual`; run; commit.

### Task 3: Meta connect provider

**Files:** Create `src/integrations/social/connect/types.ts`, `connect/meta.ts`, `connect/meta.test.ts`, `connect/registry.ts`; Modify `src/integrations/social/types.ts`, `registry.ts` (drop `getAuthorizationUrl` and `connect` from `SocialAdapter`)

**Produces:**

```ts
type ConnectedAccount = { network: NetworkId; externalId: string; handle: string; tokens: TokenSet };
class ConnectError extends Error { code: ConnectErrorCode }
type ConnectErrorCode = "denied" | "state" | "not_configured" | "no_accounts" | "upstream";
interface ConnectProvider {
  id: string; name: string; networks: readonly NetworkId[];
  isConfigured(): boolean;
  getAuthorizationUrl(p: { redirectUri: string; state: string }): string;
  connect(p: { code: string; redirectUri: string }): Promise<ConnectedAccount[]>;
}
createMetaProvider(deps: { appId?: string; appSecret?: string; fetch?: typeof fetch }): ConnectProvider
getConnectProvider(id: string): ConnectProvider | undefined
listConnectProviders(): ConnectProvider[]
```

- [ ] Tests (fake `fetch`): authorization URL host, path and exact params; the three calls happen in order with the documented params; `/me/accounts` carries `Authorization: Bearer` and `appsecret_proof` equal to HMAC-SHA256(token, secret) hex; a Page with Instagram yields two accounts sharing the Page token, one without yields one; pagination is followed; empty list throws `no_accounts`; a non-200 or malformed body throws `upstream` whose message contains neither the secret nor the body; unconfigured provider throws `not_configured`.
- [ ] Implement; run; commit.

### Task 4: Accounts module

**Files:** Create `src/modules/accounts/service.ts`, `service.test.ts`

**Produces:** `ensureWorkspace(): Promise<string>`, `saveConnectedAccounts(workspaceId, accounts): Promise<number>`, `listAccounts(workspaceId): Promise<AccountSummary[]>` where `AccountSummary = { id; network; handle; connectedAt: Date }`, `disconnectAccount(workspaceId, accountId): Promise<boolean>`.

- [ ] Tests (PGlite): `ensureWorkspace` is idempotent; the stored token is not the plaintext and decrypts with `tokenContext`; reconnecting replaces the token without adding a row; saving is all-or-nothing when one row fails; `listAccounts` returns no token fields; disconnect removes only that workspace's row and returns false for another workspace's id.
- [ ] Implement (single transaction for save); run; commit.

### Task 5: Start and callback routes

**Files:** Create `src/app/api/oauth/[provider]/start/route.ts`, `callback/route.ts`, `callback/route.test.ts`, `src/modules/accounts/connect-flow.ts`

**Produces:** `completeConnect(p: { provider: ConnectProvider; code: string | null; error: string | null; state: string | null; stateCookie: string | undefined; redirectUri: string }): Promise<{ ok: true; count: number } | { ok: false; code: ConnectErrorCode }>` — the routes only read the request, call this, set or clear the cookie and redirect to `/accounts?connected=<n>` or `/accounts?error=<code>`.

- [ ] Tests: every Review Focus line; signed-out callback and start redirect to `/login` without touching the provider; unknown provider is 404; the state cookie is cleared on every outcome.
- [ ] Implement; run; commit.

### Task 6: Accounts screen

**Files:** Modify `src/app/(dashboard)/accounts/page.tsx`; Create `src/components/accounts/accounts-screen.tsx`, `src/app/(dashboard)/accounts/actions.ts`, `src/modules/accounts/messages.ts`, `messages.test.ts`

**Produces:** `noticeFor(params: { connected?: string; error?: string }): { tone: "ready" | "review"; text: string } | null` with fixed copy per code; `disconnect(formData)` server action.

- [ ] Tests: each code maps to its message; unknown or hostile values map to null or the generic message, never echoed.
- [ ] Implement the screen; walk it in a browser against a fake provider; commit.

### Task 7: Docs

- [ ] Update `docs/architecture.md` (connect providers, secret placement, Meta app setup) and `README.md` deploy variables. Commit.
