# Architecture

## One app, not several services

Market Master is a single Next.js application deployed to Vercel. One person
builds and runs it, so there is one repo, one deploy and one database.
Microservices would add a deploy pipeline, networking and versioning per
service and buy nothing at this size.

The parts that could one day be split off are kept apart inside the app
instead, behind interfaces. Moving one out later means moving a folder, not
untangling the code.

## Layout

```
src/
  app/                  Routes only: pages, layouts, server actions, API routes
    (auth)/login        Sign-in
    (dashboard)/        The desk (/), make, distribute, plus placeholders:
                        signals, library, accounts, settings
    demo/               The same screens, public, on sample data only
    api/cron/publish    Called by Vercel Cron to send scheduled posts
    api/health
  components/           UI. `shell/` is the frame (masthead, mobile dock);
                        `desk/`, `make/`, `distribute/` are the screens;
                        `poster/` draws the sample artwork; `ui/` is shared
  assets/campaign/      The sample campaign's photographs, exported from Figma
  config/               Static facts: the networks and their rules, navigation
  db/                   Drizzle schema and client
  integrations/
    social/             One interface (SocialAdapter) for every network
    ai/                 One interface (AiProvider) for every generator
  lib/                  Auth0 session, token encryption, media storage
  modules/              Business logic, one folder per area: `publishing/`,
                        `draft/` (the in-browser draft), `sample/` (sample data)
  env.ts                Validated environment variables
  proxy.ts              Mounts Auth0 and redirects signed-out visitors to
                        /login, except /demo
drizzle/                Generated SQL migrations
```

Rules that keep it tidy:

- `app/` holds no business logic. A route calls a function in `modules/`.
- `modules/` never calls a network or AI vendor directly. It goes through
  `integrations/`.
- Nothing outside `integrations/` knows how any one vendor's API works.

## Data model

Every table has a `workspace_id`. There is one workspace today; the column is
what lets this become a product for other people without a rewrite.

- `social_accounts`: a connected account on one network. Access and refresh
  tokens are encrypted with AES-256-GCM (`lib/crypto.ts`) before they are stored.
- `media_assets`: images and videos in the library, uploaded or generated.
- `generation_jobs`: one request to an AI provider.
- `posts`: the content (caption and media), independent of destination.
- `post_targets`: one post going to one account, with its own schedule,
  status, optional caption override and error.

A post sent to five networks is one `posts` row and five `post_targets` rows,
so each destination succeeds or fails on its own.

## Publishing

`modules/publishing/validate.ts` checks a draft against each network's rules
(caption length, required media, accepted media kinds) before it is scheduled.
`modules/publishing/publish-due.ts` is run by the cron route: it finds targets
whose time has come, publishes each through its network's adapter and records
the result.

Each target is published inside a transaction that holds a row lock on it
(`FOR UPDATE SKIP LOCKED`), so two runs that overlap cannot post the same
target twice. The error stored on a failed target has the account's tokens
cut out and is capped at 500 characters.

Tokens are encrypted with a context naming the account and column
(`integrations/social/tokens.ts`). The connect flow must encrypt with the same
context; a ciphertext moved to another account or column will not decrypt.

## Connecting accounts

Connecting and publishing are separate. A **connect provider**
(`integrations/social/connect/`) is one OAuth login; a **social adapter** is
one network's publishing. They differ because one Meta login yields accounts
on two networks.

The flow, for a provider id such as `meta`:

1. `GET /api/oauth/<id>/start` checks the session and that the role may
   manage accounts, seals a random `state` with the person and their
   workspace into an httpOnly cookie (10 minutes, path `/api/oauth`) and
   redirects to the provider.
2. `GET /api/oauth/<id>/callback` checks the session, then the `state`
   against the cookie, that the same person started it, and that they may
   still manage accounts in that workspace, before acting on anything else.
   It clears the cookie.
   `modules/accounts/connect-flow.ts` exchanges the code, and
   `modules/accounts/service.ts` encrypts and stores every granted account in
   one transaction.
3. The owner lands on `/accounts` with a result code. The text shown is chosen
   in `modules/accounts/messages.ts`; nothing received is ever echoed.

The redirect URI is built by `lib/base-url.ts` from configuration (`APP_URL`,
else the Vercel production domain, else `http://localhost:3000`), never from
the request's Host header.

### Where secrets live

| Secret                            | Place                                                                 |
| --------------------------------- | --------------------------------------------------------------------- |
| Provider app id and secret        | Environment only (Vercel, Sensitive). Never the repo or database.     |
| `TOKEN_ENCRYPTION_KEY`            | Environment only (Vercel, Sensitive).                                 |
| Account access tokens             | `social_accounts`, AES-256-GCM, each bound to its own row and column. |
| User tokens used during a connect | Memory, for the length of the callback.                               |

Provider errors are reduced to a code before they leave
`integrations/social/connect/`: response bodies and request URLs (which can
carry the app secret) are never logged or returned.

### Meta (Facebook and Instagram)

Graph API v27.0, Facebook Login. What is stored is each Page's access token,
which does not expire and is what both Page and Instagram publishing use.

To set it up:

1. At developers.facebook.com create an app of type **Business** and add the
   **Facebook Login for Business** product.
2. Under its settings, add the Valid OAuth Redirect URI
   `https://<your domain>/api/oauth/meta/callback`.
3. Put the App ID and App Secret in Vercel as `META_APP_ID` and
   `META_APP_SECRET`, Sensitive, Production, and redeploy.
4. On `/accounts`, press Connect Meta and choose the Pages to grant.

While the app is unpublished it works only for people with a role on it,
which is all a single owner needs: no App Review or Business Verification.
An Instagram account appears only if it is a professional account linked to
one of the granted Pages. If no Pages come back, the Page is probably owned
through a business portfolio, which also needs the `business_management`
permission; it is not requested by default.

Disconnecting removes the account from this app. A Page and its Instagram
account hold the same token in two rows, so the token is gone once both are
disconnected. It does not revoke the grant at Meta, because that needs the
user token, which is deliberately not kept. Connecting again replaces the
stored set: a Page left out of the new grant is removed.

Known limits, to settle before publishing is built:

- Removing an account also removes its `post_targets` rows (the foreign key
  cascades). Nothing creates those yet; once posts exist, disconnect needs a
  confirmation or the history needs to survive it.
- The permissions actually granted are not checked. If the owner unticks one
  at Meta, the account shows as connected and fails later at publish.
- The code exchange sends the app secret in a GET query string, as Meta
  documents it. Nothing logs outbound URLs; keep it that way.
- `/api/oauth/<id>/start` refuses navigations another site started
  (`Sec-Fetch-Site`), since it is a GET.

## Bringing a network online

Publishing for every network is still a stub that throws "not implemented".
To make one real:

1. Connect it first (above): add a connect provider if its login is new.
2. Add `src/integrations/social/adapters/<network>.ts` implementing `SocialAdapter`.
3. Register it in `src/integrations/social/registry.ts`.

Each network has its own approval step before it will accept posts from an
app: TikTok needs an audit before posts can be public, and X needs a paid
API tier.

## Bringing an AI provider online

Same shape: implement `AiProvider` in `src/integrations/ai/providers/<id>.ts`
and register it. Generation is modelled as start-then-poll because video takes
minutes and a Vercel function should not wait on it.

- OpenAI needs an API key from platform.openai.com. A ChatGPT subscription
  does not include API access.
- Google: Gemini and Veo are available through the Gemini API. Flow has no
  API when this was written (unverified), so Flow clips are uploaded by hand.

## Auth

Sign-in is Auth0. `/login` is the account door: Sign in goes to
`/auth/login`, and a successful login returns to the desk. The session lasts
seven days. Rotating `AUTH0_SECRET` signs every browser out.

The workspace menu shows who is signed in (the name, when Auth0 sends one
that is not just the email), the email, and the workspace with the person's
role in it. Sign out goes to `/auth/logout`.

### People, workspaces and roles

Auth0 says who someone is. The database says where they work and what they
may do there:

- `users` has one row per person, keyed by the Auth0 subject (`sub`).
- `workspace_members` gives a person a role in a workspace: `owner`, `admin`,
  `editor` or `viewer`. A workspace has exactly one owner.
- A first sign-in creates the person's own workspace with them as owner. On
  an install that already had a workspace, the person whose verified email is
  `OWNER_EMAIL` takes that one over instead, with its connected accounts.
- `workspace_invites` and `agent_context` exist in the schema for the members
  screen and the agents' settings; nothing reads them yet.

`getSession()` (`lib/auth.ts`) turns the Auth0 cookie into
`{ userId, email, name, workspaceId, workspaceName, role }`. The workspace and
role are read on every request, so a role change needs no new sign-in. A
session is only accepted when its `org_id` is `AUTH0_ORGANIZATION`: the login
route lets a visitor ask Auth0 for another organization, so the app checks.

`modules/identity/permissions.ts` is the one map of what each role may do.
Screens use `can(role, permission)` to hide a control;
`requirePermission(permission, deniedTo)` refuses on the server whatever the
screen showed. Every workspace-scoped query takes its workspace from the
session. Nothing looks up "the" workspace.

`proxy.ts` runs the Auth0 middleware so `/auth/*` exists, then sends a
signed-out visitor to `/login`. `/login` and the public demo under `/demo`
stay open (`isPublicPath`). A signed-in visitor who opens `/login` goes to
the desk. `requireSession()` and `requirePermission()` are the security
boundary for server actions and data reads; the proxy is only a convenience.
The cron route still checks `CRON_SECRET`. Social connect routes are outside
the proxy: they require a session on the request and the `accounts:manage`
permission, and the sealed `state` records who started the connect and in
which workspace, so the accounts are saved there and nowhere else.

The app origin passed to Auth0 is `baseUrl()` (`APP_URL`, else the Vercel
production domain, else `http://localhost:3000` in development). It is never
taken from the request host. On the Auth0 application (a Regular Web
Application) set Allowed Callback URLs to `<origin>/auth/callback`, Allowed
Logout URLs to `<origin>`, and Allowed Web Origins to `<origin>`.
`AUTH0_DOMAIN` is the hostname only.

`SESSION_SECRET` does not sign the user in. It seals the short-lived OAuth
`state` cookie used while connecting a social account. Auth0 throttles
sign-in; the old `login_attempts` table is gone.

`env()` refuses placeholder secrets (`replace-me…`) and a `CRON_SECRET`
under 16 characters, so a copied template can never become a working
configuration.

## Screens: real data and the sample campaign

The Broadcast desk, Image workbench, Motion room and Release desk were built
from the Figma file (`docs/superpowers/specs/2026-11-28-aos-screens-design.md`).
Design tokens live in `src/app/globals.css`; components use the token
utilities (`bg-signal`, `type-label`…) and never raw colours or font names.
Breakpoints are `md` (768 px, tablet) and `desk` (1200 px, desktop).

### The signed-in app shows only the workspace's own data

A signed-in screen reads the workspace's rows, and where there are none it
says what is missing and where to fix it. It never shows a figure, post or
name that nobody supplied.

- `modules/workspace/current.ts` gives the screens the session's workspace
  and the person's first name.
- **Desk** (`components/workspace/workspace-desk.tsx`): the connected
  accounts, the queue (`modules/publishing/queue.ts`: scheduled posts and
  drafts in the database), and the signal. Followers, reach and engagement
  are not collected yet, so the signal says so and shows no number.
- **Make** (`components/workspace/make-setup.tsx`): generation is not
  connected, so it lists the providers as not available and links to the
  demo. No sample brief or image stands in.
- **Release** (`components/workspace/release-setup.tsx`): the workspace's
  connected accounts as destinations, and that nothing is waiting.
- **The frame** (`components/shell/`) holds no data. `AppShell` takes a
  `ShellInfo`: the signed-in layout gives it the workspace name and a
  greeting built from the reader's own clock (`local-status.tsx`), and leaves
  out plan, credits and engines because nothing backs them yet. A part that
  is left out is not drawn.

`modules/sample/boundary.test.ts` walks the imports of every signed-in route
and fails if any chain reaches `modules/sample/data.ts`.

### The welcome tour

A first sign-in lands on `/welcome` instead of the desk
(`modules/welcome/gate.ts`, called by the desk page). The tour has five
steps (`modules/welcome/steps.ts`): a welcome, the workspace name, connecting
accounts, generation, and a summary.

- The step is in the URL (`/welcome?step=accounts`), so the tour can be left
  and reopened anywhere; the workspace menu links back to it.
- Each step shows the workspace's real state. The only thing stored is
  `users.welcomed_at`, set when the person finishes or skips. It is per
  person, so it follows them to another device.
- A connect started from the tour goes to `/api/oauth/<id>/start?from=welcome`.
  The choice is sealed into the OAuth `state` as one of two fixed names
  (`modules/accounts/connect-return.ts`), never a URL, and the callback
  returns to the tour's accounts step with the result.
- A step the person's role cannot perform says who can, instead of offering
  a control that would be refused.
- The generation step lists the providers as not available and asks for no
  key: nothing would use one yet.

### The sample campaign belongs to the demo

- `modules/sample/data.ts` holds every figure, post and caption the demo
  shows. Only code under `src/app/demo`, and the screen components it
  renders (`components/desk`, `make`, `distribute`, `poster`), may import it.
- `modules/draft/draft.ts` is the demo's draft: a reducer plus the checks
  that decide whether it can be scheduled (it reuses
  `publishing/validate.ts`). It also holds the release date and time and a
  record of what was last scheduled, which is what the demo desk's queue
  shows. `components/draft/draft-provider.tsx` keeps it around the demo's
  shell (`app/demo/layout.tsx`), so choices carry between Make and
  Distribute, and in this browser's local storage, so a reload keeps them.
  Nothing reaches the database.
- "Regenerate" and "Generate film" end in a notice saying nothing was
  generated or charged. "Schedule" records the release in the browser, says
  plainly that it is a simulation, and marks the queue row "simulated".
- The posters and film frames are photographs from the Figma file with live
  type over them (`components/poster/`). The film frames are stills standing
  in for footage and are labelled "scene mockup" wherever they appear.
- A control that is drawn but not built (`useInert` in
  `components/shell/preview-note.tsx`) stays focusable and says so when
  pressed, instead of doing nothing.

### The public demo

`/demo`, `/demo/make` and `/demo/distribute` render the Figma screens on the
sample campaign, inside the same shell as the signed-in app: links stay
under `/demo` (`AppLink` reads the base path from `RouteBaseProvider`), the
demo's `ShellInfo` carries the sample workspace, date, engines and credits,
and a banner says it is a demo. Signals, Library, Accounts and Settings exist
under `/demo` only to say they are outside the demo.

Nothing under `src/app/demo` may read the session, the database or an
integration: it is reachable by anyone. Two things had to open up for it,
both in `proxy.ts`: `/icons/` and the image optimizer (`/_next/image`). The
optimizer is limited in `next.config.ts` to images the build emitted.

When generation and publishing are built, the workbench components move to
real data by taking their content as props instead of reading `SAMPLE`; the
signed-in routes then render them in place of the setup screens.

## Not built yet

- Real data behind the screens (see "Screens and sample data").
- Designs for Signals, Library, Accounts and Settings.
- Publishing to any network, connecting the five networks other than Meta, and any AI integration.
- Analytics collection.
