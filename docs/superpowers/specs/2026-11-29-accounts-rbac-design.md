# Users, workspaces and roles: design

Related work: removing sample data from the signed-in app, and the welcome tour.

## Intent

Sign-in proves who someone is. Nothing yet decides what they may do or whose
data they see: the session is `{ email, name }`, the `users` table is never
written, and every signed-in person gets the oldest workspace with full
access.

The owner is the only user today. More people will be added, with different
roles, each with their own data and their own settings for the agents'
context. This design gives every person their own workspace, lets a workspace
have members in roles, and makes the server check the role on every action
and read.

## Decided by the owner

- A separate workspace per person (approved 2026-11-29). Each person's
  accounts, content and agent context belong to their workspace.
- Just the owner for now; more users with different roles later.
- People have their own custom data and settings for the agents' context.
- Go-ahead to build from this design, one branch per issue (2026-11-29).

## Goals

- A sign-in resolves to a user, an active workspace and a role, read from the
  database on every request.
- Every workspace-scoped read and write uses the session's workspace. No code
  path asks for "the first workspace".
- One permission map, enforced on the server at every action, route handler
  and data read.
- The existing workspace and its connected accounts survive, owned by the
  owner.
- A place for each workspace's agent context to live.

## Non-goals

- Opening sign-up to the public. Who can sign in stays an Auth0 decision: a
  new person must be added to the `AUTH0_ORGANIZATION` organization before
  they can sign in.
- Creating a second workspace by hand, deleting a workspace, or transferring
  ownership.
- Sending invitation emails. An invite shows up when the person signs in.
- Screens for editing agent context, and per-workspace provider API keys
  (the welcome tour).
- Removing sample data from the signed-in screens.
- An audit log. Syncing roles to or from Auth0.

## Anti-goals

- A role check that exists only in the UI.
- A workspace-scoped query that does not take its workspace from the session.
- Joining a workspace on the strength of an unverified email address.
- Trusting a role stored in the cookie. A demotion must take effect on the
  next request.

## Approaches

1. **One shared workspace, personal layer per member.** Smallest build. People
   get in only by invite. Rejected by the owner: the people to be added bring
   their own accounts and data.
2. **A separate workspace per person, with members in roles (chosen).** Every
   sign-in owns a workspace. A workspace can invite other people into roles,
   so one person may belong to several and switch between them.
3. **Roles held in Auth0 only.** Rejected: Auth0 cannot hold per-workspace
   data, a role change would happen in the Auth0 dashboard, and it would only
   take effect at the next sign-in.

## Design (calls made by the builder unless marked)

### Data model

One Drizzle migration (`0003`).

- **`users`**, restructured. One row per person: `id`, `auth0Sub` (unique, not
  null), `email`, `emailVerified`, `name`, `activeWorkspaceId` (nullable,
  set null on delete), `createdAt`. The old `workspaceId` column and the
  unique constraint on `email` go: identity is the Auth0 subject, and an email
  can change. The table has never been written by the app, so the migration
  empties it before changing it.
- **`workspace_members`**: `id`, `workspaceId`, `userId`, `role`, `createdAt`.
  Unique on (`workspaceId`, `userId`). A partial unique index allows exactly
  one `owner` per workspace.
- **`member_role`** enum: `owner`, `admin`, `editor`, `viewer`.
- **`workspace_invites`**: `id`, `workspaceId`, `email` (stored lower-cased),
  `role` (never `owner`), `invitedBy`, `createdAt`. Unique on (`workspaceId`,
  `email`).
- **`agent_context`**: one row per workspace. `workspaceId` (unique),
  `brandName`, `voice`, `instructions` (free text), `settings` (jsonb, default
  `{}`), `updatedBy`, `updatedAt`. This is the home for "custom data and
  settings for the agents' context". The columns are a starting point; the
  screens that edit it, and what agents read from it, are designed with the welcome tour.
- **`login_attempts`** is dropped. Nothing has written to it since Auth0.

`workspaces` is unchanged.

### Who counts as signed in

A session is accepted only when it carries a subject, an email, and an
`org_id` equal to `AUTH0_ORGANIZATION`. The design review found that nothing
checked the organization: the SDK's login route lets a visitor pass their own
`organization` parameter, and the tenant is shared. Since the owner claim and
invite matching both trust the session's verified email, the app now checks.
The proxy and the server use the same function, so they cannot disagree.

### Provisioning

Runs when a signed-in person has no user row or no membership. One
transaction, serialized on the user's row so two simultaneous first requests
cannot create two workspaces:

1. Upsert `users` by `auth0Sub`, refreshing `email`, `emailVerified`, `name`.
2. If their email is verified and equals `OWNER_EMAIL`, they become `owner` of
   every workspace that has no members, and the oldest becomes their active
   one. This is how the existing workspace and its connected accounts are
   kept. The workspace keeps its id, which its stored tokens are bound to.
3. Otherwise, if they have no membership, a workspace is created, named after
   the person, with them as `owner`.

`OWNER_EMAIL` is a new optional environment variable. A workspace without
members can only come from before this change, so it matters once.

The claim in step 2 is also tried on later requests by that one person. The
review pointed out that a one-shot claim is easy to miss (the owner's session
outlives the deploy, so their first request provisions straight away) and
unrecoverable once missed. Trying again means setting `OWNER_EMAIL` late still
works. It costs the owner one extra small query per request and nobody else
anything. It still requires Auth0 to report the email as verified.

Later requests by everyone else do not provision. They read user, active
workspace and role in one query.

### Session

```ts
type Session = {
  userId: string;
  email: string;
  name: string | null;
  workspaceId: string;
  workspaceName: string;
  role: "owner" | "admin" | "editor" | "viewer";
};
```

- `getSession()` and `getRequestSession(request)` read the Auth0 session, then
  resolve the rest from the database. Resolved once per request.
- The active workspace is `users.activeWorkspaceId` when the person is still a
  member of it, otherwise their oldest membership.
- `requireSession()` keeps its meaning: signed in, or redirected to `/login`.
- A permission check sits beside it, for example
  `requirePermission("accounts:manage")`, and returns the session.
- The proxy is unchanged. It redirects signed-out visitors and is not the
  security boundary.

### Permissions

| Permission         | Covers                                       | owner | admin | editor | viewer |
| ------------------ | -------------------------------------------- | ----- | ----- | ------ | ------ |
| `workspace:read`   | See the workspace's screens and data         | yes   | yes   | yes    | yes    |
| `content:write`    | Drafts, posts, media, generation, scheduling | yes   | yes   | yes    | no     |
| `accounts:manage`  | Connect and disconnect social accounts       | yes   | yes   | no     | no     |
| `agent:manage`     | Change the workspace's agent context         | yes   | yes   | no     | no     |
| `members:manage`   | Invite, change a role, remove a member       | yes   | yes   | no     | no     |
| `workspace:manage` | Rename the workspace                         | yes   | no    | no     | no     |

Rules on top of the table:

- The owner cannot be removed, demoted, or leave. Nobody can be made `owner`.
- Only the owner may grant `admin`, or change or remove an admin. An admin
  manages editors and viewers.
- A member may remove themselves, except the owner.

The map is one pure module: `can(role, permission)`. Screens use it to hide or
disable controls. The server calls the same map and refuses regardless of what
the screen showed.

### Refusals

No experimental Next.js flags (`forbidden()` needs `authInterrupts`). A
refused action or route returns to the screen it came from with a fixed error
code, the way `/accounts?error=...` already works:
`requirePermission(permission, deniedTo)`. Nothing about the refused resource
is echoed. Every role can read its workspace, so no page is refused outright;
a screen hides the controls a role cannot use and says who can.

### Scoping existing code

- `findWorkspace()` and `ensureWorkspace()` are removed. Callers pass
  `session.workspaceId`.
- Accounts page: `workspace:read` to list, `accounts:manage` to see the
  connect and disconnect controls.
- `disconnect` action: `accounts:manage`.
- OAuth start: `accounts:manage`. The sealed state gains `userId` and
  `workspaceId`.
- OAuth callback: the signed-in user must be the user in the state and must
  still hold `accounts:manage` in the state's workspace. Accounts are saved to
  the state's workspace, not to whichever workspace is active when the
  callback lands.
- The cron publisher is unchanged. It is authenticated by `CRON_SECRET`,
  works across workspaces, and already refuses a post and account from
  different workspaces.
- The public demo is unchanged and reads no session.

### Members, invites and switching

- **Settings gains a Members section** (replacing part of the placeholder):
  the members with their roles, pending invites, a form to invite an email
  with a role, and controls to change a role or remove someone. Visible to
  everyone in the workspace; the controls need `members:manage`.
- **Accepting an invite is explicit.** When a signed-in person's verified
  email matches a pending invite, the workspace menu lists it with Join and
  Decline. Joining creates the membership and deletes the invite. Nothing is
  joined automatically.
- **Switching.** When a person belongs to more than one workspace, the
  workspace menu lists them. Choosing one sets `users.activeWorkspaceId` after
  checking membership. With one workspace the list is not shown.
- The workspace menu shows the workspace name and the person's role under
  their email.

### Delivery

On `feat/19-accounts-rbac`, in two parts:

1. Model, provisioning, session, permission map, and enforcement on the
   existing surfaces. This covers every acceptance item of this work. **Built.**
2. Members, invites and switching. The tables are in the migration; the
   screens and actions are not built yet.

## Left to the builder

- File and module layout, and names of helpers.
- How the refusal block and error codes are worded and shared.
- How the per-request session lookup is cached.
- Exact index names and migration SQL.

## Testing

Existing tests that must keep passing, updated for the new session shape:
`src/lib/auth.test.ts`, `src/proxy.test.ts`,
`src/app/(dashboard)/accounts/actions.test.ts`,
`src/app/api/oauth/[provider]/oauth-routes.test.ts`,
`src/modules/accounts/service.test.ts`, `src/env.test.ts`.

Cases to add, against the in-process Postgres in `src/test/db.ts`:

- First sign-in creates the user, a workspace and an owner membership. A
  second sign-in by the same person creates nothing.
- Two simultaneous first requests for one person end with one workspace.
- `OWNER_EMAIL` with a verified email claims the memberless workspace and
  keeps its connected accounts. An unverified or different email does not.
- Every role against every permission, as a table test.
- A member of workspace A cannot list or disconnect an account in workspace B.
- `disconnect`, OAuth start and OAuth callback refuse a role without
  `accounts:manage`.
- An OAuth callback whose state names a different user, or a workspace the
  user no longer manages, saves nothing.
- A demotion takes effect on the next request without a new sign-in.
- An invite is offered only to a verified, matching email. Joining creates one
  membership and removes the invite.
- The owner cannot be removed or demoted. Nobody can be granted `owner`.
- Switching to a workspace the person is not a member of is refused.

Bar: `npm run test`, `npm run lint`, `npm run typecheck`,
`npm run format:check`.
