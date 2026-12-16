# Connecting accounts, starting with Meta: design

## Intent

Let the owner connect their own Facebook Pages and the Instagram professional
accounts linked to them, so later work can publish to them. Every secret must
sit in exactly one proper place and be unreadable anywhere else. This step
connects; it does not publish.

## Decided by the owner

- The shared connect flow, an Accounts screen with per-network status, and one
  network at a time, each verified against the real service (approved 2026-11-29).
- Meta first.

## Where each secret lives

| Secret                            | Lives in                                           | Never in                      |
| --------------------------------- | -------------------------------------------------- | ----------------------------- |
| `META_APP_ID`, `META_APP_SECRET`  | Vercel environment, Sensitive, Production          | Repo, database, browser, logs |
| `TOKEN_ENCRYPTION_KEY`            | Vercel environment, Sensitive (already)            | Repo, database, browser, logs |
| Page access tokens                | `social_accounts`, AES-256-GCM, bound to their row | Browser, logs, error messages |
| Short- and long-lived user tokens | Memory only, for the length of the callback        | Anywhere at rest              |
| OAuth `state`                     | Sealed, httpOnly cookie, 10 minutes, single use    | URL other than Meta's echo    |

## Approaches

1. **Facebook Login, storing Page tokens only (chosen).** One Meta app covers
   Facebook and Instagram. Page tokens derived from a long-lived user token do
   not expire, so nothing needs refreshing and the user token is never stored.
2. **Instagram Login (Business Login for Instagram).** A second app and token
   type that covers Instagram only. Rejected: Facebook Pages would still need
   approach 1.
3. **Store the long-lived user token too.** Would allow revoking the grant at
   Meta on disconnect. Rejected: it is a broader credential that expires in
   about 60 days; disconnect deletes our copies instead and the screen says how
   to remove the app at Meta.

## Design (calls made by the builder)

- **Connect provider, separate from publishing adapters.** One Meta login
  yields accounts on two networks, so connecting is modelled per provider
  (`meta`), not per network. `SocialAdapter` keeps `refreshTokens` and
  `publish` only.
- **Flow.** `GET /api/oauth/meta/start` (signed-in only) sets the state cookie
  and redirects to Meta. `GET /api/oauth/meta/callback` (signed-in only) checks
  and clears the state, exchanges the code, upgrades to a long-lived user
  token, lists Pages with their Instagram accounts, encrypts and upserts one
  row per Page and per Instagram account, then redirects to `/accounts` with a
  fixed result code. Start is a link, not a form: the site's
  `form-action 'self'` policy would block a form that redirects to Meta.
- **Meta API.** Graph API v27.0. Scopes: `pages_show_list`,
  `pages_read_engagement`, `pages_manage_posts`, `instagram_basic`,
  `instagram_content_publish`. Calls carrying a token send it in the
  `Authorization` header with an `appsecret_proof`.
- **Redirect URI** comes from configuration, never from the request's Host
  header: `APP_URL` if set, else the Vercel production domain, else
  `http://localhost:3000`.
- **Errors** shown to the owner are fixed messages chosen by code. Nothing
  from Meta's response, and no token, is logged or echoed.
- **Workspace.** The first connect creates the single workspace row if none exists.
- **Accounts screen.** Each network shows Not available yet, Not configured,
  Ready to connect, or its connected accounts with Disconnect. Built from the
  existing tokens; there is no Figma frame for it.

## Changed after independent review

- A Page returned without a token is skipped instead of failing the connect.
- Reconnecting removes accounts the new grant leaves out.
- Start refuses cross-site navigations; Graph calls time out after 10 seconds.
- In production the redirect origin must be configured; it is never guessed.
- The disconnect copy no longer claims the token is deleted while a sibling
  account still holds it.

## Non-goals

Publishing, the other five networks, analytics, revoking the grant at Meta.

## Left to later

`/me/accounts` can come back empty for Pages owned through a business
portfolio unless `business_management` is also granted. It is not requested
up front (least privilege); the "no Pages found" message says what to check.
