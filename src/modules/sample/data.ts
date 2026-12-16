/**
 * The sample campaign the public demo walks through, copied from the Figma
 * frames: a fictional studio, its posts and its numbers. None of it is read
 * from the database or a provider, so none of it may appear in the signed-in
 * app. Only code under `src/app/demo`, and the screen components it renders,
 * may import this file; `boundary.test.ts` fails if a signed-in route can
 * reach it.
 */

export type VariationId = "editorial" | "contrast" | "soft";
export type SceneId = "noise" | "pause" | "reveal";

export type QueueItem = {
  id: string;
  title: string;
  /** Title split as the desktop frame breaks it. */
  titleLines: [string, string];
  destinations: string;
  status: "scheduled" | "review";
  statusLabel: string;
  compactStatus: string;
  href: string;
  art: { kind: "image"; variation: VariationId } | { kind: "film" };
};

export type Variation = {
  id: VariationId;
  index: string;
  name: string;
  shortName: string;
  caption: string;
  hashtags: string;
};

export type Scene = {
  id: SceneId;
  index: string;
  name: string;
  plan: string;
  short: string;
  range: string;
  shortRange: string;
  /** Where the monitor's play line sits when this scene is chosen. */
  playhead: string;
  second: number;
};

export const SAMPLE = {
  workspace: {
    name: "Forma Studio",
    plan: "Pro",
    owner: "Alex",
    handle: "@forma.studio",
  },
  today: { long: "Sat 28 Nov 2026", short: "Sat / 28 Nov", iso: "2026-11-28" },
  engines: ["GPT", "Gemini", "Flow"],
  credits: { available: 680, total: 1000 },

  queue: {
    total: 12,
    needsReview: 4,
    items: [
      {
        id: "make-room",
        title: "The art of making room",
        titleLines: ["The art of", "making room"],
        destinations: "Instagram + Pinterest",
        status: "scheduled",
        statusLabel: "Scheduled / 10:30",
        compactStatus: "10:30 / Scheduled",
        href: "/distribute",
        art: { kind: "image", variation: "editorial" },
      },
      {
        id: "less-noise",
        title: "Less noise, more you",
        titleLines: ["Less noise,", "more you"],
        destinations: "TikTok + YouTube · 12s film",
        status: "review",
        statusLabel: "Needs your review",
        compactStatus: "Needs review",
        href: "/make?mode=video",
        art: { kind: "film" },
      },
    ] satisfies QueueItem[] as QueueItem[],
  },

  connections: [
    { name: "Instagram", value: "18.2k" },
    { name: "TikTok", value: "12.4k" },
    { name: "YouTube", value: "6.1k" },
    { name: "Facebook", value: "4.8k" },
    { name: "Pinterest", value: "3.6k" },
    { name: "X", value: "1.9k" },
    { name: "Threads", value: "1.3k" },
    { name: "Meta Business", value: "Healthy", healthy: true },
  ] as { name: string; value: string; healthy?: boolean }[],

  signal: [
    {
      label: "Total followers",
      shortLabel: "Followers",
      value: "48,291",
      delta: "8.2%",
      compactDelta: "+8.2%",
      tone: "ready",
    },
    {
      label: "Total reach",
      shortLabel: "Reach",
      value: "128.4k",
      delta: "18.6%",
      compactDelta: "+18.6%",
      tone: "ready",
    },
    {
      label: "Engagement rate",
      shortLabel: "Engagement",
      value: "4.8%",
      delta: "1.2 pts",
      compactDelta: "+1.2 pts",
      tone: "ready",
    },
    {
      label: "Scheduled posts",
      shortLabel: "Scheduled",
      value: "12",
      delta: "4 need review",
      compactDelta: "4 review",
      tone: "review",
    },
  ] as {
    label: string;
    shortLabel: string;
    value: string;
    delta: string;
    compactDelta: string;
    tone: "ready" | "review";
  }[],

  image: {
    title: "The art of making room",
    brief:
      "A sunlit Forma lounge chair, orange side table and warm linen. Add “Make room.” Keep a calm editorial feel.",
    brand: "Forma Studio",
    brandNote: "Voice, colors & collection notes applied.",
    engine: "ChatGPT / Images",
    format: "4:5 portrait",
    size: "1080 × 1350",
    regenerateCost: 12,
    variations: [
      {
        id: "editorial",
        index: "01",
        name: "Editorial",
        shortName: "Editorial",
        caption:
          "A little less noise. A little more room for what matters.\n\nMeet the new Forma collection. Designed for your everyday, with space for you.",
        hashtags: "#MakeRoom #FormaStudio",
      },
      {
        id: "contrast",
        index: "02",
        name: "High contrast",
        shortName: "Contrast",
        caption:
          "Less noise. More room.\n\nThe new Forma collection is here. Clear the surface and keep what counts.",
        hashtags: "#MakeRoom #FormaStudio",
      },
      {
        id: "soft",
        index: "03",
        name: "Soft statement",
        shortName: "Soft",
        caption:
          "Room to breathe, room to make.\n\nA quieter collection from Forma, shaped around the way you actually live.",
        hashtags: "#MakeRoom #FormaStudio",
      },
    ] satisfies Variation[] as Variation[],
  },

  film: {
    title: "Less noise, more you",
    direction:
      "A 12-second Forma launch film. City rush, sunlit linen, then the lounge chair. Warm light, natural texture. End on “Less noise. More you.”",
    format: "9:16 portrait / 12 seconds",
    size: "1080 × 1920",
    notes: ["3 scenes · No voiceover", "Forma brand memory applied."],
    cost: 90,
    duration: "00:12",
    seconds: 12,
    estimate: "2–3 min",
    line: [
      { index: "01", name: "Gemini", role: "Script + scene planning" },
      { index: "02", name: "Google Flow", role: "Scene plan → video clips" },
    ],
    scenes: [
      {
        id: "noise",
        playhead: "00:03",
        second: 3,
        index: "01",
        name: "The noise",
        plan: "City rush. Blurred commuters cross a warm-lit street. Quick cut at 4s.",
        short: "City rush. A quick cut.",
        range: "0:00 – 0:04",
        shortRange: "0–4s",
      },
      {
        id: "pause",
        playhead: "00:06",
        second: 6,
        index: "02",
        name: "The pause",
        plan: "Sunlit linen moves in the window. Slow down and let the light breathe.",
        short: "Sunlight through the linen.",
        range: "0:04 – 0:08",
        shortRange: "4–8s",
      },
      {
        id: "reveal",
        playhead: "00:10",
        second: 10,
        index: "03",
        name: "The reveal",
        plan: "Reveal the Forma lounge chair. Hold on “Less noise. More you.”",
        short: "Lounge chair. Collection reveal.",
        range: "0:08 – 0:12",
        shortRange: "8–12s",
      },
    ] satisfies Scene[] as Scene[],
  },

  release: {
    order: "003",
    date: "2026-11-30",
    time: "10:30",
    zone: "New York / EST",
    zoneShort: "EST",
    peak: "Audience peak: 10–11 AM",
    ratio: "4:5",
    size: "1080 × 1350",
  },
} as const satisfies Record<string, unknown>;

/** How each network's post is labelled in the release preview. */
export const CHANNEL_FORMATS = {
  instagram: "Feed post",
  pinterest: "Pin",
  threads: "Thread",
  facebook: "Page post",
  tiktok: "Photo post",
  youtube: "Community post",
  x: "Post",
} as const;
