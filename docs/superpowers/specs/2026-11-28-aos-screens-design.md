# AOS screens: design

## Intent

Replace the placeholder cockpit with the real Market Master AOS interface from
the Figma file: a creative operating desk that follows brief → generate →
adapt → approve → publish, in the signal-orange, ink and warm-paper identity.
The owner wants the designs built as designed, not a generic SaaS dashboard.

This pass builds the screens. It does not connect them to anything.

## Source of truth

Figma file `WBtcG03E5jijszGKU2QNRs`, page `0:1`.

| Frame                        | Node    | Size        |
| ---------------------------- | ------- | ----------- |
| Desktop · Broadcast desk     | `2:43`  | 1440 × 1040 |
| Desktop · Image workbench    | `2:47`  | 1440 × 1040 |
| Desktop · Motion room        | `2:713` | 1440 × 1040 |
| Desktop · Release desk       | `2:51`  | 1440 × 1040 |
| Identity & responsive system | `2:55`  | 1440 × 1040 |
| Tablet · Broadcast desk      | `3:32`  | 834 × 1112  |
| Mobile · Broadcast desk      | `3:16`  | 390 × 844   |
| Mobile · Image studio        | `3:20`  | 390 × 844   |
| Mobile · Video studio        | `3:24`  | 390 × 844   |
| Mobile · Review & publish    | `3:28`  | 390 × 844   |

Read each frame with the Figma tools before building it and match its render.
Where this document and a frame disagree on a visual detail, the frame wins.
Frame `2:55` is the token and type reference; it is not an app screen.

## Goals

- The four designed screens, matching Figma at 1440, 834 (Broadcast desk) and
  390 px, and behaving sensibly at every width in between.
- One shell: horizontal navigation on desktop and tablet, compact header plus
  bottom dock on mobile.
- The identity as design tokens, so later screens reuse it.
- Controls that respond in the browser, so the flow can be walked end to end.

## Non-goals

- Saving anything to the database.
- Calling any AI provider or social network. No generation, no publishing.
- Designs for Signals, Library, Accounts or Settings.
- Dark mode. The designs are light only; the existing dark tokens are removed.

## Anti-goals

- Purple gradients, glass effects, heavily rounded cards, or a grid of
  "AI cards". The identity frame says: "A creative operating desk. Not another
  grid of AI cards."
- Mobile as a scaled-down desktop. Mobile screens are their own layouts with
  their own headlines and one task per screen.
- Anything that looks like it published or generated for real.

## Constraints

- Next.js 16.4 with breaking changes from older versions: read the relevant
  guide in `node_modules/next/dist/docs/` before writing route, layout, font
  or metadata code (`AGENTS.md`).
- Tailwind 4, tokens declared in `src/app/globals.css` via `@theme`.
- Existing rules in `docs/architecture.md`: `app/` holds routes only, UI lives
  in `src/components/`.
- Every page under `(dashboard)` stays behind `requireSession()` as today.
- No new runtime dependencies are expected. Fonts come through `next/font/google`.

## Approaches

Decided by the owner: build from sample data only; remove Calendar.

1. **Screens over a typed sample-data module (chosen).** Components take
   plain typed props; one module supplies the sample content. Swapping in real
   data later means replacing that module's callers, not the components.
2. **Wire to `posts` / `post_targets` now.** Rejected for this pass: it needs
   workspace seeding, draft persistence and generation jobs, none of which
   exist, and the designs explicitly show sample data.
3. **Static, non-interactive markup.** Rejected: tabs, toggles and the
   approval step are the product; a picture of them cannot be evaluated.

## Design

### Tokens

| Token  | Value     | Use                                  |
| ------ | --------- | ------------------------------------ |
| signal | `#FF642D` | Brand moments and deliberate actions |
| ink    | `#20221E` | Text, dark surfaces                  |
| paper  | `#F2EFE7` | Page background                      |
| sheet  | `#FFFDFA` | Inputs, canvases, raised surfaces    |
| rule   | `#CCC8BD` | Borders and dividers                 |
| tint   | `#FFE0CC` | Selected rows, cost notices          |
| ready  | `#285B3E` | Positive status                      |

Typefaces: Bricolage Grotesque for display and headings, Inter for interface
and body, IBM Plex Mono for labels, metadata and status (uppercase, tracked).
Geist is removed. Controls have 8 px corners, rules are 1 px, spacing steps are
4, 8, 12, 16, 24, 32. Primary actions are 48 px tall; touch targets at least
44 px.

The frames also use a muted text colour, a slightly darker paper for canvas
wells, and a darker orange for "needs review" text. Take the exact values from
Figma and add them as tokens rather than hard-coding them.

### Breakpoints

- Desktop ≥ 1200 px: 32 px gutters, content capped at the 1440 reference width.
- Tablet 768–1199 px: 24 px gutters.
- Mobile < 768 px: 20 px gutters, 84 px bottom dock including safe-area inset.

### Routes

| Nav           | Route         | Content                                           |
| ------------- | ------------- | ------------------------------------------------- |
| 01 Desk       | `/`           | Broadcast desk                                    |
| 02 Make       | `/make`       | Image workbench; Motion room when Video is chosen |
| 03 Distribute | `/distribute` | Release desk                                      |
| 04 Signals    | `/signals`    | Placeholder (replaces `/analytics`)               |
| 05 Library    | `/library`    | Placeholder                                       |
| —             | `/accounts`   | Placeholder, linked from "Manage connections"     |
| —             | `/settings`   | Placeholder, linked from the workspace menu       |

`/composer`, `/calendar` and `/analytics` are deleted. Placeholders are
restyled with the new tokens and keep saying the design is pending.

The Image/Video choice on `/make` lives in the URL (`?mode=video`) so the
Motion room can be linked to, for example from the "Less noise, more you" row
on the desk. Slides and Text are shown as in the design but are not selectable
destinations yet: choosing them shows a short "not designed yet" note in place
of the workbench.

### Shell

- **Desktop:** AOS mark and wordmark, the five numbered nav items with an
  orange underline on the active one, workspace name on the right. Below a
  rule: date, greeting, engine list (GPT / Gemini / Flow) and system status.
  A footer strip shows location, AI credits and save status.
- **Tablet:** mark and workspace on the first row, nav on its own row beneath.
- **Mobile:** mark, workspace and screen name, a menu button, and a fixed dock
  with Desk, Make, Release and More. The active dock item is an orange tile.
  More and the menu button open the same sheet: Signals, Library, Accounts,
  Settings, Sign out. The phone status bar in the frames is device chrome and
  is not built.
- Sign out moves from the sidebar into the workspace menu (desktop/tablet) and
  the More sheet (mobile). The signed-in email is shown there.

### Screens

**Broadcast desk.** Headline and "Make something" action; the orange "start
something" panel; "The next broadcast" queue with two rows and the "posts need
your eye" bar; "The patchbay" list of eight connections; the four-figure
signal strip. Tablet puts the orange panel beside a 2 × 2 stat grid, then the
queue full width, then the patchbay as a four-column grid. Mobile leads with
the "Make something" tile, then stats, then "Up next". Links: Make something
and the orange panel go to `/make`; queue rows go to `/distribute` or
`/make?mode=video`; "Review now" goes to `/distribute`; "Manage connections"
goes to `/accounts`.

**Image workbench.** Four-step rail (Brief, Generate, Adapt, Broadcast) with
Generate active. Left: input type tabs, the brief text, brand memory, engine
and the "Regenerate · 12 credits" button. Centre: the canvas with the poster
and its zoom/crop/edit bar. Right: three variations and the suggested caption.
Bottom bar: "Nothing goes live without your approval" and "Review & choose
channels", which goes to `/distribute`.

**Motion room.** Same rail and frame. Left: the direction text and the
two-step production line (Gemini for script and scenes, Google Flow for
clips). Centre: the dark monitor with the storyboard frame and three scene
tiles. Right: the scene plan and the "90 credits" cost notice. Bottom bar:
"Generate film · 90 credits".

**Release desk.** Rail with Adapt and Broadcast active. Left: seven channels
with on/off checkboxes. Centre: a tab per selected channel with its preview,
caption, character count against that network's limit, alt text and the
checks line. Right: the orange release order with date, time, timezone and
destinations. Bottom bar: "Back to studio" and "Schedule N posts".

The posters in the canvases and previews are built in markup from the sample
content, not exported as images, so they stay sharp and follow the data.

### Behaviour

All state is in the browser and resets on reload. It does carry between
screens: one client-side draft store is mounted in the `(dashboard)` layout, so
the variation picked on `/make` is the poster and caption the Release desk
shows, and "Back to studio" returns to the edited brief. Channel choices and
per-channel captions survive a trip to `/make` and back.

- The Image / Video / Slides / Text tabs are shared chrome of `/make` and
  appear in the Motion room too, above "The direction" (desktop) and under the
  headline (mobile). The Motion room frames omit them, but without them there
  is no way back to Image. This is a deliberate deviation from frames `2:713`
  and `3:24`.
- Checks use the existing `validateForNetwork` in
  `src/modules/publishing/validate.ts`, media rules included; do not duplicate
  it. Any channel can be switched on. A channel that fails (YouTube with an
  image draft, a caption over the limit) shows its failure in the checks line
  and on its tab. "Schedule N posts" counts selected channels and is disabled,
  with the reason shown beside it, while any selected channel fails.

- Input type tabs, variation selection, scene selection and channel tabs
  switch what is shown. Selecting a variation changes the canvas.
- The brief and direction text areas are editable.
- Channel checkboxes add and remove channel tabs, the destinations list and
  the count in "Schedule N posts". With none selected the button is disabled.
- Each channel keeps its own caption. Character limits come from
  `src/config/networks.ts`; a caption over the limit shows the count in the
  review colour and the checks line reports the failure.
- "Schedule N posts", "Generate film" and "Regenerate" each end in an inline
  confirmation that states plainly that this is a preview and nothing was
  sent, generated or charged. Credits do not change.
- Zoom, Crop, Edit text, Refine, Change date, the timezone picker and Edit
  production settings are visible and focusable but do nothing yet.
- The step rail is display only on desktop: step position follows the route.

### Mobile editing (decided by the owner)

The mobile frames show "Edit channels", "Edit caption", "Edit script" and a
collapsed brief row without showing what they open. Each expands in place to
the control desktop already has: the seven-channel checklist, an editable
caption for the active channel with its count, the scene plan text, and the
full brief text area. Tapping again collapses it. No sheets or new screens.
"Change date, time & timezone" stays inert, as on desktop.

### States the frames do not draw (decided by the owner: derive them)

The builder designs these from the tokens and type styles, in the manner of
the drawn ones, and lists them in the hand-back so the owner can review them:

- Image variations 02 "High contrast" (ink ground, paper type, orange rule,
  after the "Less noise" thumbnail on the desk) and 03 "Soft statement"
  (tint ground, quieter type). Each has its own suggested caption.
- Storyboard frames for scenes 02 "The pause" (paper ground) and 03 "The
  reveal" (the Forma lock-up), shown in the monitor when their tile is chosen.
- Previews for the six channels other than Instagram: the same 4:5 poster,
  with that channel's handle, format label, caption limit and its own caption
  starting from the shared one. Per-network re-cropping is not built; the
  ratio line reports 4:5 for every channel.

### Sample data

One module, `src/modules/sample/`, exports the typed content every screen
shows: workspace (Forma Studio), greeting name, the two queued posts, the
eight connections, the four signal figures, credits (680 of 1,000), the image
draft with three variations, the film draft with three scenes, and the release
order (30 Nov 2026, 10:30 AM, New York). The header date is the sample date
too, so the screen matches the frames.

### Responsive layouts without a frame

Tablet has a frame only for the Broadcast desk. For Make and Distribute at
768–1199 px: canvas and output inspector side by side on top, the brief (or
channel list) full width beneath, and the action bar pinned at the bottom.
Release order sits full width under the preview.

### Accessibility

Nav uses `aria-current`. Tabs are real tab lists with arrow-key movement.
Checkboxes are native inputs. Orange-on-paper is not used for body text;
ink-on-orange is. Focus is always visible. The dock respects
`env(safe-area-inset-bottom)`.

### Testing

The existing suite is Vitest in a Node environment with no component testing
set up. Pure logic gets unit tests: channel selection, per-channel caption
limits and the schedule count. Visual correctness is checked by running the
app and comparing each screen against its Figma render at 1440, 834 and 390.
`npm run lint`, `npm run typecheck`, `npm test` and `npm run build` must pass.

## Calls made here, not owner decisions

- Motion room lives at `/make?mode=video`, not its own route.
- The Image/Video tabs are added to the Motion room, which its frames omit.
- Choices carry between Make and Distribute through one client store.
- A failing channel disables "Schedule N posts"; checks reuse the existing
  publishing validator.
- Slides and Text show a "not designed yet" note.
- Accounts and Settings survive as placeholders; sign out moves to a menu.
- Tablet layouts for Make and Distribute are derived from the brief's rule.
- Posters are markup, not exported images.
- Actions end in a "preview only" confirmation.
- The header shows the sample date and name, not the real ones.
- The login page takes the new tokens and fonts with no layout change.

## Left to the builder

Component boundaries and file names under `src/components/`, how client state
is held, exact token names, and the icon approach for the dock (use the
vectors from Figma).

## Docs to update

`docs/architecture.md`: the route list, the note that screens are waiting on
Figma, and a line on the sample-data module.
