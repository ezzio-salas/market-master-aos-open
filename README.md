# Market Master

A personal cockpit for social media: generate images and videos with AI,
write the post once, and publish it to Facebook, Instagram, Threads, TikTok,
Pinterest, YouTube and X.

**Status:** the signed-in app shows only the workspace's own data, and says
what still needs connecting where there is none. The screens built from the
Figma designs run on a sample campaign in the public demo at `/demo`. Login,
the data model and the seams for every network and AI provider are in place.
Meta accounts can be connected; nothing publishes or generates yet.

## Stack

| Concern         | Choice                                          |
| --------------- | ----------------------------------------------- |
| App             | Next.js 16 (App Router), React 19, TypeScript   |
| Styling         | Tailwind CSS 4, tokens in `src/app/globals.css` |
| Database        | Postgres with Drizzle ORM (Neon on Vercel)      |
| Media storage   | Vercel Blob                                     |
| Scheduled posts | Vercel Cron calling `/api/cron/publish`         |
| Auth            | Auth0 (`@auth0/nextjs-auth0`)                   |
| Hosting         | Vercel                                          |

Why a monolith, and how the code is organised: [docs/architecture.md](docs/architecture.md).

## Run it locally

Needs Node 24 and Docker. Tests need neither a database nor Docker: they run
against an in-process Postgres (PGlite) with the real migrations applied.

```bash
npm install
cp .env.example .env.local   # then fill in the "Core" and "Auth0" values
npm run db:up                # local Postgres in Docker
npm run db:migrate           # create the tables
npm run dev                  # http://localhost:3000
```

Open the app and choose Sign in. That goes to Auth0 and back to the desk.
The workspace menu shows the signed-in email and signs out through Auth0.
Sign-in does not use the database. Every other key in `.env.example` can
stay empty until that integration is built.

## The demo

`/demo` is a public walk-through of the product on a sample campaign (Forma
Studio's "Make room" launch). It needs no sign-in. The server still needs the
Core and Auth0 values below, because every request reads them:

```bash
npm install
cp .env.example .env.local   # the "Core" and "Auth0" values must be set
npm run dev                  # http://localhost:3000/demo
```

The journey: desk → make an image (`/demo/make`) or plan a film
(`/demo/make?mode=video`) → choose channels, edit captions, pick a date and
time, schedule (`/demo/distribute`) → see the post in the desk's queue.

Everything in it is simulated. No image or film is generated, no credits are
spent, nothing is sent to any network, and what a visitor changes is kept only
in their browser. The film frames are still photographs, labelled as scene
mockups. Known limits: the time zone is fixed, Slides and Text are not built,
and variations 02 and 03 and scenes 02 and 03 are derived from the first of
each, because Figma draws only their thumbnails.

## Scripts

| Script                                | What it does                            |
| ------------------------------------- | --------------------------------------- |
| `npm run dev` / `build` / `start`     | Next.js                                 |
| `npm run lint` / `typecheck` / `test` | ESLint, TypeScript, Vitest              |
| `npm run format`                      | Prettier                                |
| `npm run db:generate`                 | New migration after editing `schema.ts` |
| `npm run db:migrate`                  | Apply migrations                        |
| `npm run db:studio`                   | Browse the database                     |

## Deploy to Vercel

1. In Vercel, import the GitHub repo as a new project. The framework preset
   (Next.js) and Node version (24, from `package.json`) are detected.
2. In the project's Storage tab, add **Neon Postgres** and **Blob**. They set
   `DATABASE_URL`, `DATABASE_URL_UNPOOLED` and `BLOB_READ_WRITE_TOKEN`. Put
   the database in the same region as the functions (default `iad1`).
3. In Settings → Environment Variables, add for Production:

   | Variable               | Value                                                         |
   | ---------------------- | ------------------------------------------------------------- |
   | `SESSION_SECRET`       | `openssl rand -base64 32` (social connect state, not sign-in) |
   | `TOKEN_ENCRYPTION_KEY` | `openssl rand -base64 32`                                     |
   | `CRON_SECRET`          | `openssl rand -base64 24`                                     |
   | `AUTH0_SECRET`         | `openssl rand -hex 32`                                        |
   | `AUTH0_DOMAIN`         | tenant hostname, no `https://`                                |
   | `AUTH0_CLIENT_ID`      | Regular Web Application client id                             |
   | `AUTH0_CLIENT_SECRET`  | that application's client secret                              |
   | `AUTH0_ORGANIZATION`   | organization id (`org_...`); only its sessions are accepted   |
   | `OWNER_EMAIL`          | upgrading only: who takes over the existing workspace         |

   Keep `TOKEN_ENCRYPTION_KEY` safe: once accounts are connected, losing it
   means reconnecting every one of them.

   `OWNER_EMAIL` matters only on an install that connected accounts before
   people had their own workspaces. Set it to your sign-in email, which Auth0
   must show as verified, and that workspace becomes yours at your next
   request. Everyone else who signs in gets a new workspace of their own.

4. Deploy. A production deploy applies database migrations before it builds
   (`scripts/vercel-build.mjs`); if a migration fails, the deploy fails and the
   previous version stays live. Preview deploys do not touch the database.
5. Open the site, sign in, and check `/api/health`.

To connect Facebook and Instagram, also add `META_APP_ID` and
`META_APP_SECRET` (Sensitive, Production); the steps are in
[docs/architecture.md](docs/architecture.md#meta-facebook-and-instagram).

Vercel Cron sends `CRON_SECRET` on its own; nothing else needs configuring.
The cron in `vercel.json` runs once a day, which is the most the Hobby plan
allows. Posting at an exact minute needs the Pro plan and a tighter schedule
(for example `* * * * *`).

## Security

To report a vulnerability, see [SECURITY.md](SECURITY.md).

## License

[MIT](LICENSE)
