# AOS Screens Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the Broadcast desk, Image workbench, Motion room and Release desk from Figma as responsive, interactive screens over sample data.

**Architecture:** Design tokens and fonts in `globals.css` / root layout. A new shell (masthead, mobile dock, footer) replaces the sidebar. Screens are components under `src/components/<screen>/` fed by one sample-data module. A reducer in `src/modules/draft/` holds the in-browser draft; a client provider in the `(dashboard)` layout shares it between `/make` and `/distribute`.

**Tech Stack:** Next.js 16.4 (App Router, `cacheComponents: true`), React 19, Tailwind 4, TypeScript, Vitest (Node environment).

**Spec:** `docs/superpowers/specs/2026-11-28-aos-screens-design.md`. Read it with this plan.

## Global Constraints

- Figma file `WBtcG03E5jijszGKU2QNRs`. Before building a screen, call `get_design_context` on its node(s) and match the render. The frame wins on visual detail except where the spec records a deliberate deviation.
- Read the relevant guide in `node_modules/next/dist/docs/01-app/` before writing font, layout, route or `searchParams` code. `cacheComponents` is on: anything reading `searchParams`, `usePathname` or the session at request time sits inside `<Suspense>`.
- Colours: signal `#FF642D`, ink `#20221E`, paper `#F2EFE7`, sheet `#FFFDFA`, rule `#CCC8BD`, tint `#FFE0CC`, ready `#285B3E`; from the frames: muted `#66675F`, well `#E8E4DA`, review `#A9360C`.
- Fonts: Bricolage Grotesque (display), Inter (body), IBM Plex Mono (labels). No Geist. No dark mode.
- Breakpoints: mobile < 768, tablet 768–1199, desktop ≥ 1200. Gutters 20 / 24 / 32 px. Content max width 1440 px.
- Controls: 8 px corners, 1 px rules, primary actions 48 px tall, touch targets ≥ 44 px, dock 84 px including `env(safe-area-inset-bottom)`.
- No new runtime dependencies. No database writes, no AI or network calls.
- `app/` holds routes only; UI in `src/components/`; logic in `src/modules/`.
- Every `(dashboard)` page stays behind `requireSession()`.
- No hex values or font names in components: use token utilities.
- Do not commit. The owner has not asked for commits; each task ends with a checks run instead.

## Review Focus

1. A caption over a network's limit (281 characters with X on): count turns review colour, the checks line names the problem, Schedule is disabled with the reason. Test in Task 2.
2. Every channel switched off: Schedule is disabled, destinations list and tabs are empty without a crash, the active tab is `null`. Test in Task 2.
3. Switching off the channel whose tab is active: the active tab moves to the first remaining channel. Test in Task 2.
4. `/make?mode=` with an unknown or missing value (`?mode=banana`): falls back to image. Test in Task 2.
5. Widths between the frames (768, 1000, 1199, 1200, 320): no horizontal scroll, no overlapping text, dock never covers the primary action. Checked by hand in Task 9.

---

## File Structure

```
src/app/globals.css                      tokens, type utilities, breakpoints
src/app/layout.tsx                       three fonts
src/app/(auth)/login/login-form.tsx      restyle only
src/app/(dashboard)/layout.tsx           shell + DraftProvider
src/app/(dashboard)/page.tsx             Broadcast desk
src/app/(dashboard)/make/page.tsx        Image workbench / Motion room
src/app/(dashboard)/distribute/page.tsx  Release desk
src/app/(dashboard)/signals/page.tsx     placeholder
src/app/(dashboard)/{library,accounts,settings}/page.tsx   placeholders (kept)
  delete: composer/, calendar/, analytics/
src/config/navigation.ts                 nav, dock, more items, isActive
src/modules/sample/data.ts               all sample content, typed
src/modules/draft/draft.ts               state type, reducer, selectors
src/modules/draft/draft.test.ts
src/config/navigation.test.ts
src/components/ui/button.tsx             Button, ButtonLink
src/components/shell/masthead.tsx        header (desktop, tablet, mobile)
src/components/shell/nav-links.tsx       client: numbered nav
src/components/shell/workspace-menu.tsx  client: workspace name, email, sign out
src/components/shell/mobile-dock.tsx     client: dock + More sheet
src/components/shell/system-footer.tsx
src/components/shell/placeholder-page.tsx  restyled
  delete: sidebar.tsx
src/components/poster/poster.tsx         three image variations, any size
src/components/poster/film-frame.tsx     three storyboard frames, any size
src/components/draft/draft-provider.tsx  client: context around the reducer
src/components/desk/*                    Broadcast desk sections
src/components/make/*                    step rail, mode tabs, action bar, image + motion panes
src/components/distribute/*              channel list, channel preview, release order
```

---

### Task 1: Tokens, fonts, buttons, login

**Files:** Modify `src/app/globals.css`, `src/app/layout.tsx`, `src/app/(auth)/login/login-form.tsx`. Create `src/components/ui/button.tsx`.

**Produces:**

- Colour utilities `signal ink paper sheet rule tint ready muted well review` (`bg-signal`, `text-muted`, `border-rule`…). `danger` maps to `review`.
- Font utilities `font-display`, `font-sans`, `font-mono`.
- Breakpoints: `md:` = 768 px, `desk:` = 1200 px (`--breakpoint-desk: 75rem`).
- Type utilities (`@utility`), sizes from Figma text styles: `type-overline` (Plex Mono 500 10/15 uppercase), `type-caption` (Plex Mono 400 11/16), `type-label` (Plex Mono 500 12/18), `type-body` (Inter 14/22), `type-body-compact` (Inter 13/20), `type-button` (Inter 600 13/20), `type-section` (Bricolage 700 24/29), `type-section-compact` (Bricolage 600 20/25), `type-title` (Bricolage 700 36/40). Display sizes (45–126 px) are set per use with `font-display font-bold leading-[1.02]`.
- `gutter` utility: horizontal padding 20 / 24 / 32 px by breakpoint.
- `Button({ variant?: "primary" | "secondary" | "ink", ...button props })` and `ButtonLink({ variant, href, ...})`: 48 px tall, 8 px radius, `type-button`. Primary = signal ground, ink text. Secondary = paper ground, 1 px ink border. Disabled = 50 % opacity, `cursor-not-allowed`. Visible focus ring in ink (paper on ink grounds).

- [ ] Read `node_modules/next/dist/docs/01-app/01-getting-started/13-fonts.md` and `11-css.md`.
- [ ] Replace the tokens in `globals.css`; remove the dark-mode block; set `body` to paper ground, ink text, `font-sans`.
- [ ] Load `Bricolage_Grotesque`, `Inter`, `IBM_Plex_Mono` (weights 400, 500) via `next/font/google` with CSS variables wired into `@theme`.
- [ ] Add `button.tsx`.
- [ ] Restyle the login form: AOS mark (signal block, display type), sheet inputs with rule borders and 8 px corners, primary `Button`. No layout change.
- [ ] Run `npm run lint && npm run typecheck && npm test`. Expected: all pass.

### Task 2: Sample data, navigation and draft logic

**Files:** Create `src/modules/sample/data.ts`, `src/modules/draft/draft.ts`, `src/modules/draft/draft.test.ts`, `src/config/navigation.test.ts`. Modify `src/config/navigation.ts`.

**Produces:**

```ts
// config/navigation.ts
export const NAV_ITEMS: readonly {
  href: string;
  label: string;
  index: string;
}[];
//  "/" Desk 01, "/make" Make 02, "/distribute" Distribute 03, "/signals" Signals 04, "/library" Library 05
export const DOCK_ITEMS: readonly {
  href: string | null;
  label: string;
  icon: "desk" | "make" | "release" | "more";
}[];
//  Desk "/", Make "/make", Release "/distribute", More null
export const MORE_ITEMS: readonly { href: string; label: string }[]; // Signals, Library, Accounts, Settings
export function isActive(pathname: string, href: string): boolean; // "/" matches only "/"

// modules/sample/data.ts
export type VariationId = "editorial" | "contrast" | "soft";
export type SceneId = "noise" | "pause" | "reveal";
export const SAMPLE: {
  workspace: { name: "Forma Studio"; owner: "Alex"; handle: "@forma.studio" };
  today: string; // "SAT 28 NOV 2026"
  credits: { used: 680; total: 1000 }; // shown as "680 / 1,000 AI CREDITS"
  queue: { total: 12; needsReview: 4; items: QueueItem[] }; // the two rows
  connections: { name: string; value: string; healthy?: boolean }[]; // eight rows
  signal: {
    label: string;
    value: string;
    delta: string;
    tone: "ready" | "review";
  }[]; // four
  image: {
    title: string;
    brief: string;
    engine: string;
    format: string;
    regenerateCost: 12;
    variations: {
      id: VariationId;
      index: string;
      name: string;
      caption: string;
      hashtags: string;
    }[];
  };
  film: {
    title: string;
    direction: string;
    cost: 90;
    duration: 12;
    estimate: string;
    scenes: {
      id: SceneId;
      index: string;
      name: string;
      plan: string;
      short: string;
      range: string;
    }[];
  };
  release: {
    order: "003";
    day: "30";
    monthLine: string;
    time: "10:30 AM";
    zone: string;
    peak: string;
    altText: string;
  };
};

// modules/draft/draft.ts
export type MakeMode = "image" | "video" | "slides" | "text";
export function parseMode(value: string | string[] | undefined): MakeMode; // unknown → "image"
export type DraftState = {
  brief: string;
  direction: string;
  variation: VariationId;
  scene: SceneId;
  channels: NetworkId[]; // selected, in NETWORK display order
  activeChannel: NetworkId | null;
  captions: Partial<Record<NetworkId, string>>; // per-channel overrides
};
export const CHANNEL_ORDER: readonly NetworkId[]; // instagram, pinterest, threads, facebook, tiktok, youtube, x
export function initialDraft(): DraftState; // editorial, noise, [instagram, pinterest, threads], active instagram
export type DraftAction =
  | { type: "setBrief"; value: string }
  | { type: "setDirection"; value: string }
  | { type: "pickVariation"; id: VariationId }
  | { type: "pickScene"; id: SceneId }
  | { type: "toggleChannel"; id: NetworkId }
  | { type: "showChannel"; id: NetworkId }
  | { type: "setCaption"; id: NetworkId; value: string };
export function draftReducer(
  state: DraftState,
  action: DraftAction,
): DraftState;
export function captionFor(state: DraftState, id: NetworkId): string; // override, else variation caption + blank line + hashtags
export function channelProblems(state: DraftState, id: NetworkId): string[]; // validateForNetwork with one image
export function scheduleStatus(state: DraftState): {
  count: number;
  canSchedule: boolean;
  reason: string | null;
};
```

`pickVariation` clears no captions: an edited caption stays edited. `showChannel` on an unselected channel is ignored. `scheduleStatus.reason`: `"Choose at least one channel."` at zero; otherwise the first failing channel's first problem; otherwise `null`.

- [ ] **Write failing tests** in `draft.test.ts`:
  - `parseMode("video") === "video"`; `parseMode("banana")`, `parseMode(undefined)`, `parseMode(["video","x"])` all `"image"`.
  - `initialDraft()` has three channels, active `"instagram"`, `scheduleStatus` → `{ count: 3, canSchedule: true, reason: null }`.
  - Toggle `facebook` on → channels `["instagram","pinterest","threads","facebook"]` (order follows `CHANNEL_ORDER`, so toggling `tiktok` then `facebook` yields `[..., "facebook", "tiktok"]`).
  - Toggle `instagram` off while active → `activeChannel === "pinterest"`.
  - Toggle all three off → `channels` `[]`, `activeChannel` `null`, `scheduleStatus` → `{ count: 0, canSchedule: false, reason: "Choose at least one channel." }`; toggling `threads` on from empty makes it active.
  - `captionFor` initial instagram is 161 characters (counted with `[...s].length`) and contains `#MakeRoom #FormaStudio`.
  - `setCaption` on `threads` changes only threads; `pickVariation("contrast")` changes instagram's caption but not the edited threads one.
  - Toggle `x` on and `setCaption("x", "a".repeat(281))` → `channelProblems(state,"x")` equals `["Caption is 281 characters; X allows 280."]`, `canSchedule` false, `reason` that string.
  - Toggle `youtube` on → `channelProblems` equals `["YouTube does not accept image posts."]`, `canSchedule` false.
  - `showChannel("facebook")` when not selected leaves state unchanged.
- [ ] **Write failing tests** in `navigation.test.ts`: `isActive("/", "/")` true; `isActive("/make", "/")` false; `isActive("/make", "/make")` true; `isActive("/makeshift", "/make")` false; `isActive("/distribute/x", "/distribute")` true.
- [ ] Run `npm test`. Expected: the new tests fail (missing exports).
- [ ] Implement `data.ts` (copy from frames `2:43`, `2:47`, `2:713`, `2:51`; write captions for `contrast` and `soft`, and scene copy from the frames), `draft.ts`, `navigation.ts`.
- [ ] Run `npm test && npm run typecheck`. Expected: pass. (Typecheck will flag `sidebar.tsx` if `NAV_ITEMS` changed shape; keep `href`/`label` so it still compiles until Task 3.)

### Task 3: Shell and routes

**Files:** Create `masthead.tsx`, `nav-links.tsx`, `workspace-menu.tsx`, `mobile-dock.tsx`, `system-footer.tsx`, `src/components/draft/draft-provider.tsx`, `signals/page.tsx`. Modify `(dashboard)/layout.tsx`, `placeholder-page.tsx`, `library|accounts|settings/page.tsx`, `docs/architecture.md`. Delete `sidebar.tsx`, `composer/`, `calendar/`, `analytics/`.

**Consumes:** Task 1 utilities, Task 2 navigation and `draftReducer`.

**Produces:**

- `DraftProvider({ children })` and `useDraft(): { state: DraftState; dispatch: Dispatch<DraftAction> }` (throws outside the provider).
- `Masthead({ menu })`, `SystemFooter()`, `MobileDock({ menu })` where `menu` is the server-rendered email + sign-out form.
- Page contract: each page renders `<main>` content only; the layout supplies masthead, gutters, max width, footer, dock and bottom padding (`pb-[calc(84px+env(safe-area-inset-bottom))]` below `md`).
- Screen name for the mobile header and footer comes from the pathname: `/` Broadcast desk, `/make` Image workbench (Motion room when `mode=video`), `/distribute` Release desk, otherwise the nav label.

Figma: masthead `3:35` in `2:43`; tablet header and mobile header + dock in `3:32` and `3:16` (fetch both). Dock icons: use the vectors Figma returns, saved under `src/components/shell/icons/` as inline SVG components; do not redraw them.

- [ ] Read `03-layouts-and-pages.md` and `04-linking-and-navigating.md` in the bundled docs.
- [ ] Build the masthead: desktop one row (mark, wordmark lines, nav with 1 px signal underline on the active item, workspace menu), ink rule, status row (date / greeting, engines, "ALL SYSTEMS READY"). Tablet: nav on its own row, no status row. Mobile: mark, workspace + screen name, menu button (44 px).
- [ ] Build the dock: four 44 px+ targets, active item is a signal tile; More and the header menu button open one sheet listing `MORE_ITEMS`, the email and Sign out. Sheet closes on Escape, on navigation and on backdrop click; focus returns to the opener.
- [ ] Workspace menu (desktop/tablet): button "FORMA STUDIO →" opening a small sheet-coloured panel with Settings, the email and Sign out.
- [ ] Footer strip: location, credits, "ALL CHANGES SAVED" (hidden below `md`).
- [ ] Wire the layout: `DraftProvider` around everything; session-dependent pieces inside `<Suspense>`.
- [ ] Restyle `PlaceholderPage` (display headline, mono "DESIGN PENDING" label, rule). Add `/signals`; delete the three old routes and the sidebar.
- [ ] Update `docs/architecture.md`: route list, sample-data and draft modules, remove "waiting on Figma".
- [ ] Run `npm run lint && npm run typecheck && npm test && npm run build`. Expected: pass.
- [ ] Run the app; at 1440, 834 and 390 confirm nav highlights, menu and dock work on every route, and the header matches the frames.

### Task 4: Posters

**Files:** Create `src/components/poster/poster.tsx`, `src/components/poster/film-frame.tsx`.

**Produces:**

- `Poster({ variation: VariationId, className? })`: 4:5 box that scales all its type with its own width (container query units, `cqw`), so the same component is the 340 px canvas poster, the 214 px preview and the 98 px thumbnail.
- `FilmFrame({ scene: SceneId, className? })`: 9:16 box, same scaling.
- Both are `aria-hidden` decoration with a sibling visually hidden description supplied by the caller.

Editorial and "The noise" follow Figma exactly (poster in `2:47`, film frame in `2:713`). Derived, per the spec: `contrast` = ink ground, paper type, signal rule, uppercase "LESS NOISE. MORE ROOM."; `soft` = tint ground, ink type at lighter weight, no corner tab; `pause` = paper ground, ink type "Slow down."; `reveal` = ink ground, signal "FORMA" lock-up with "Less noise. More you."

- [ ] Build both; render all six on a scratch route at three sizes, compare editorial and noise to the frames, then delete the scratch route.
- [ ] Run `npm run lint && npm run typecheck`.

### Task 5: Broadcast desk

**Files:** Create `src/components/desk/{start-panel,queue,patchbay,signal-strip,desk-hero}.tsx`. Modify `(dashboard)/page.tsx`.

**Consumes:** `SAMPLE`, `Poster`, `ButtonLink`. Figma: `2:43`, `3:32`, `3:16`.

- [ ] Desktop: hero + "Make something"; three columns 412 / fluid / 342 (start panel, queue, patchbay); signal strip of four with vertical rules.
- [ ] Tablet: start panel beside a 2 × 2 stat grid; queue full width with status at the right and "Review →"; patchbay as a four-column grid.
- [ ] Mobile: headline with date and "08 ONLINE"; signal "Make something" tile; 2 × 2 stats; "Up next" list; connections / credits line.
- [ ] Links per the spec: start panel and Make something → `/make`; row 1 → `/distribute`; row 2 → `/make?mode=video`; Review now → `/distribute`; Manage connections → `/accounts`. Whole rows are the link.
- [ ] Compare against the three frames in the browser; run lint, typecheck, build.

### Task 6: Make frame and Image workbench

**Files:** Create `src/components/make/{make-screen,step-rail,mode-tabs,action-bar,image-brief,image-canvas,image-output,preview-notice}.tsx`, `(dashboard)/make/page.tsx`.

**Consumes:** `useDraft`, `parseMode`, `SAMPLE`, `Poster`, `Button`. Figma: `2:47`, `3:20`.

**Produces:**

- `StepRail({ active: ("brief"|"generate"|"adapt"|"broadcast")[] })`: display only.
- `ModeTabs({ mode: MakeMode })`: links to `/make`, `?mode=video`, `?mode=slides`, `?mode=text` with `aria-current`.
- `ActionBar({ status, note, children })`: bottom bar; on mobile the primary action is full width and sits above the dock.
- `PreviewNotice({ children })`: inline `role="status"` on tint ground. Copy: "Preview only. Nothing was generated and no credits were used."

- [ ] Read the `searchParams` section of the bundled page docs; `page.tsx` awaits `searchParams` inside Suspense and passes `parseMode(...)` to `MakeScreen`.
- [ ] Desktop three panes (286 / fluid / 318): brief with editable text area, brand memory, engine, "Regenerate · 12 credits" (shows the notice); canvas with poster, dimensions, inert zoom/crop/edit bar; three variations as a radio group plus the selected variation's caption and hashtags.
- [ ] Tablet: canvas and output side by side, brief full width beneath.
- [ ] Mobile per `3:20`: "Make room." headline, tabs, canvas, three variation chips, brief row that expands in place to the text area, engine/cost line, "Use & choose channels".
- [ ] Slides and Text show a sheet panel: "Slides are not designed yet." / "Text posts are not designed yet." with a link back to Image.
- [ ] "Review & choose channels" → `/distribute`.
- [ ] Compare with frames; run lint, typecheck, build.

### Task 7: Motion room

**Files:** Create `src/components/make/{motion-direction,motion-monitor,scene-plan,cost-notice}.tsx`. Modify `make-screen.tsx`.

**Consumes:** Task 6 pieces, `FilmFrame`. Figma: `2:713`, `3:24`.

- [ ] Desktop: `ModeTabs` above "The direction" (spec deviation), editable direction, production line (Gemini, Google Flow), format lines, inert "Edit production settings"; ink monitor with film frame, play line, three scene tiles as a radio group (selected = signal ground); scene plan list and tint "90 credits" notice.
- [ ] Mobile per `3:24`: "Motion room." headline, tabs beneath it, storyboard, scene plan rows (selected = tint), "Edit script →" expands the scene plan text in place, cost line, "Generate film · 90 credits".
- [ ] "Generate film" shows the preview notice; credits unchanged.
- [ ] Compare with frames; run lint, typecheck, build.

### Task 8: Release desk

**Files:** Create `src/components/distribute/{release-screen,channel-list,channel-preview,release-order}.tsx`, `(dashboard)/distribute/page.tsx`.

**Consumes:** `useDraft`, `captionFor`, `channelProblems`, `scheduleStatus`, `CHANNEL_ORDER`, `NETWORKS`, `Poster`, `StepRail`, `ActionBar`. Figma: `2:51`, `3:28`.

- [ ] Desktop: channel list of seven native checkboxes with ON/OFF; centre tab list of selected channels (arrow keys move, a failing channel's tab carries a review-colour dot with accessible text), preview poster of the chosen variation, caption text area, "N / limit CHARACTERS" (review colour when over), alt text, checks line ("Ratio, caption & accessibility checks passed" in ready, or the problems in review); signal release order with date, time, zone, destinations, audience peak.
- [ ] No channels selected: centre pane shows "Choose a channel to preview it."
- [ ] Action bar: "N POSTS / NOV 30 / 10:30 AM EST", "Back to studio" → `/make`, "Schedule N posts" disabled per `scheduleStatus` with `reason` shown beside it and referenced by `aria-describedby`. Pressing it shows: "Preview only. Nothing was scheduled or sent."
- [ ] Mobile per `3:28`: channel chips as the tab list; "Edit channels →" expands the checklist in place; "Edit caption →" turns the caption into the text area with its count; release tile; checks line; "Schedule N posts".
- [ ] Tablet: preview on top, release order full width beneath, channel list above both as a wrapped row.
- [ ] Compare with frames; run lint, typecheck, test, build.

### Task 9: Whole-flow verification

- [ ] Run the app signed in. At 1440 × 1040, 834 × 1112 and 390 × 844 screenshot each of the four screens and compare with its frame; fix differences in spacing, type size, colour and alignment.
- [ ] At 320, 768, 1000, 1199 and 1200 check each screen: no horizontal scroll, no overlap, primary action reachable above the dock.
- [ ] Walk the flow: desk → Make → pick variation 02 → Review → the Release desk shows variation 02 and its caption → edit the Threads caption → Back to studio → return: edit kept. Toggle YouTube on: Schedule disabled with the reason. Reload: everything resets.
- [ ] Keyboard only: nav, tabs, radios, checkboxes, menus and sheets are reachable and show focus.
- [ ] Run `npm run format:check && npm run lint && npm run typecheck && npm test && npm run build`. Expected: all pass.
- [ ] Report to the owner: what matches, what was derived (variations 02/03, scenes 02/03, six channel previews, tablet Make/Distribute, mobile expanders), and anything that does not match a frame.
