# Market Master foundation: design

**Intent.** A personal cockpit to create AI media and publish it to Facebook,
Instagram, Threads, TikTok, Pinterest, YouTube and X. Built and used by one
person for now, with a distinctive UI that will come from Figma mockups.

**Goal of this step.** A private repo with the structure, tooling and seams in
place so screens and integrations can be added one at a time.

**Non-goals.** Real network or AI integrations, final UI, analytics.

**Decided by the owner.** Monolith. Hosted on Vercel. API keys are
placeholders for now.

**Approaches considered.**

- Microservices: rejected. Per-service deploys and networking with one developer.
- Separate frontend and API: rejected. Two deploys and a contract to maintain
  for no gain on Vercel.
- Modular monolith in Next.js (chosen): one deploy, with networks and AI
  providers behind interfaces so they can be split out later.

**Calls made while building (not owner decisions).**

- Drizzle with Postgres (Neon in production), Vercel Blob for media.
- Vercel Cron plus a database table for scheduled posts, rather than a queue.
- Single-owner login from environment credentials, iron-session cookie.
- `workspace_id` on every table to keep the SaaS path open.
- Networks and AI providers registered as stubs until their adapters exist.
- npm, Node 24, Vitest, Prettier, GitHub Actions CI.

See `docs/architecture.md` for the resulting structure.
