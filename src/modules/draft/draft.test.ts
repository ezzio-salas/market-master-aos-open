import { describe, expect, it } from "vitest";
import {
  captionFor,
  channelProblems,
  draftReducer,
  initialDraft,
  parseMode,
  parseStoredDraft,
  queueView,
  releaseLabels,
  scheduleStatus,
  type DraftAction,
  type DraftState,
} from "./draft";

const apply = (state: DraftState, ...actions: DraftAction[]) =>
  actions.reduce(draftReducer, state);

const length = (text: string) => [...text].length;

describe("parseMode", () => {
  it("accepts a known mode", () => {
    expect(parseMode("video")).toBe("video");
  });

  it.each([["banana"], [undefined], [["video", "x"]]])(
    "falls back to image for %j",
    (value) => {
      expect(parseMode(value)).toBe("image");
    },
  );
});

describe("initial draft", () => {
  it("starts with three channels and Instagram showing", () => {
    const state = initialDraft();
    expect(state.channels).toEqual(["instagram", "pinterest", "threads"]);
    expect(state.activeChannel).toBe("instagram");
    expect(scheduleStatus(state)).toEqual({
      count: 3,
      canSchedule: true,
      reason: null,
      scheduled: false,
    });
  });

  it("gives Instagram the 161-character sample caption", () => {
    const caption = captionFor(initialDraft(), "instagram");
    expect(length(caption)).toBe(161);
    expect(caption).toContain("#MakeRoom #FormaStudio");
  });
});

describe("choosing channels", () => {
  it("keeps selected channels in display order", () => {
    const state = apply(
      initialDraft(),
      { type: "toggleChannel", id: "tiktok" },
      { type: "toggleChannel", id: "facebook" },
    );
    expect(state.channels).toEqual([
      "instagram",
      "pinterest",
      "threads",
      "facebook",
      "tiktok",
    ]);
  });

  it("moves the open tab when its channel is switched off", () => {
    const state = apply(initialDraft(), {
      type: "toggleChannel",
      id: "instagram",
    });
    expect(state.channels).toEqual(["pinterest", "threads"]);
    expect(state.activeChannel).toBe("pinterest");
  });

  it("cannot schedule with no channels", () => {
    const state = apply(
      initialDraft(),
      { type: "toggleChannel", id: "instagram" },
      { type: "toggleChannel", id: "pinterest" },
      { type: "toggleChannel", id: "threads" },
    );
    expect(state.channels).toEqual([]);
    expect(state.activeChannel).toBeNull();
    expect(scheduleStatus(state)).toEqual({
      count: 0,
      canSchedule: false,
      reason: "Choose at least one channel.",
      scheduled: false,
    });
  });

  it("opens the first channel switched on from empty", () => {
    const state = apply(
      initialDraft(),
      { type: "toggleChannel", id: "instagram" },
      { type: "toggleChannel", id: "pinterest" },
      { type: "toggleChannel", id: "threads" },
      { type: "toggleChannel", id: "threads" },
    );
    expect(state.activeChannel).toBe("threads");
  });

  it("ignores showing a channel that is not selected", () => {
    const state = initialDraft();
    expect(draftReducer(state, { type: "showChannel", id: "facebook" })).toBe(
      state,
    );
  });

  it("shows a selected channel", () => {
    const state = apply(initialDraft(), { type: "showChannel", id: "threads" });
    expect(state.activeChannel).toBe("threads");
  });
});

describe("captions", () => {
  it("keeps each channel's caption separate", () => {
    const state = apply(initialDraft(), {
      type: "setCaption",
      id: "threads",
      value: "Short one.",
    });
    expect(captionFor(state, "threads")).toBe("Short one.");
    expect(captionFor(state, "instagram")).toBe(
      captionFor(initialDraft(), "instagram"),
    );
  });

  it("follows the chosen variation unless the caption was edited", () => {
    const edited = apply(initialDraft(), {
      type: "setCaption",
      id: "threads",
      value: "Short one.",
    });
    const state = apply(edited, { type: "pickVariation", id: "contrast" });
    expect(captionFor(state, "instagram")).not.toBe(
      captionFor(edited, "instagram"),
    );
    expect(captionFor(state, "threads")).toBe("Short one.");
  });
});

describe("checks", () => {
  it("blocks scheduling when a caption is over the network's limit", () => {
    const state = apply(
      initialDraft(),
      { type: "toggleChannel", id: "x" },
      { type: "setCaption", id: "x", value: "a".repeat(281) },
    );
    const problem = "Caption is 281 characters; X allows 280.";
    expect(channelProblems(state, "x")).toEqual([problem]);
    expect(scheduleStatus(state)).toEqual({
      count: 4,
      canSchedule: false,
      reason: problem,
      scheduled: false,
    });
  });

  it("blocks scheduling an image to a video-only network", () => {
    const state = apply(initialDraft(), {
      type: "toggleChannel",
      id: "youtube",
    });
    expect(channelProblems(state, "youtube")).toEqual([
      "YouTube does not accept image posts.",
    ]);
    expect(scheduleStatus(state).canSchedule).toBe(false);
  });

  it("passes the three starting channels", () => {
    const state = initialDraft();
    for (const id of state.channels) {
      expect(channelProblems(state, id)).toEqual([]);
    }
  });
});

describe("studio edits", () => {
  it("updates brief, direction, variation and scene", () => {
    const state = apply(
      initialDraft(),
      { type: "setBrief", value: "New brief" },
      { type: "setDirection", value: "New direction" },
      { type: "pickVariation", id: "soft" },
      { type: "pickScene", id: "reveal" },
    );
    expect(state).toMatchObject({
      brief: "New brief",
      direction: "New direction",
      variation: "soft",
      scene: "reveal",
    });
  });
});

describe("release date and time", () => {
  it("starts on the sample release, labelled as the design shows it", () => {
    const state = initialDraft();
    expect(state.release).toEqual({ date: "2026-11-30", time: "10:30" });
    expect(releaseLabels(state.release)).toEqual({
      day: "30",
      monthLine: "November 2026 / Monday",
      shortMonthLine: "Nov 2026 / Mon",
      summaryDate: "Nov 30",
      time: "10:30 AM",
    });
  });

  it("changes the date and the time", () => {
    const state = apply(
      initialDraft(),
      { type: "setReleaseDate", value: "2026-12-04" },
      { type: "setReleaseTime", value: "18:05" },
    );
    expect(releaseLabels(state.release)).toMatchObject({
      day: "04",
      monthLine: "December 2026 / Friday",
      summaryDate: "Dec 4",
      time: "6:05 PM",
    });
  });

  it.each([["2026-02-30"], ["tomorrow"], [""]])(
    "ignores the impossible date %j",
    (value) => {
      const state = initialDraft();
      expect(draftReducer(state, { type: "setReleaseDate", value })).toBe(
        state,
      );
    },
  );

  it.each([["25:00"], ["10:75"], ["soon"], [""]])(
    "ignores the impossible time %j",
    (value) => {
      const state = initialDraft();
      expect(draftReducer(state, { type: "setReleaseTime", value })).toBe(
        state,
      );
    },
  );

  it("cannot schedule before the sample's today", () => {
    const state = apply(initialDraft(), {
      type: "setReleaseDate",
      value: "2026-11-27",
    });
    expect(scheduleStatus(state)).toMatchObject({
      canSchedule: false,
      reason: "Choose a date on or after Nov 28.",
    });
  });
});

describe("scheduling", () => {
  it("is not scheduled to begin with, and the queue shows the sample row", () => {
    const state = initialDraft();
    expect(state.scheduled).toBeNull();
    expect(scheduleStatus(state).scheduled).toBe(false);
    expect(queueView(state)[0]).toMatchObject({
      id: "make-room",
      destinations: "Instagram + Pinterest",
      statusLabel: "Scheduled / 10:30",
      byVisitor: false,
    });
  });

  it("records what was scheduled and shows it in the queue", () => {
    const state = apply(
      initialDraft(),
      { type: "pickVariation", id: "soft" },
      { type: "toggleChannel", id: "facebook" },
      { type: "setReleaseTime", value: "14:00" },
      { type: "schedule" },
    );
    expect(state.scheduled).toEqual({
      variation: "soft",
      channels: ["instagram", "pinterest", "threads", "facebook"],
      release: { date: "2026-11-30", time: "14:00" },
    });
    expect(scheduleStatus(state).scheduled).toBe(true);
    const [row, film] = queueView(state);
    expect(row).toMatchObject({
      destinations: "Instagram + Pinterest + Threads + Facebook",
      statusLabel: "Scheduled / Nov 30 · 2:00 PM",
      compactStatus: "Nov 30 · 2:00 PM / Scheduled",
      art: { kind: "image", variation: "soft" },
      byVisitor: true,
    });
    expect(film.id).toBe("less-noise");
    expect(film.byVisitor).toBe(false);
  });

  it("refuses to schedule a draft that fails its checks", () => {
    const blocked = apply(initialDraft(), {
      type: "toggleChannel",
      id: "youtube",
    });
    expect(draftReducer(blocked, { type: "schedule" })).toBe(blocked);
  });

  it("knows when the draft has moved on from what was scheduled", () => {
    const scheduled = apply(initialDraft(), { type: "schedule" });
    const edited = apply(scheduled, { type: "toggleChannel", id: "threads" });
    expect(scheduleStatus(edited).scheduled).toBe(false);
    expect(queueView(edited)[0].destinations).toBe(
      "Instagram + Pinterest + Threads",
    );
    expect(scheduleStatus(apply(edited, { type: "schedule" })).scheduled).toBe(
      true,
    );
  });

  it("goes back to the sample row when the schedule is cancelled", () => {
    const state = apply(
      initialDraft(),
      { type: "schedule" },
      { type: "cancelSchedule" },
    );
    expect(state.scheduled).toBeNull();
    expect(queueView(state)[0].byVisitor).toBe(false);
  });
});

describe("parseStoredDraft", () => {
  const stored = (overrides: Record<string, unknown> = {}) =>
    JSON.stringify({ ...initialDraft(), ...overrides });

  it("round-trips an edited draft", () => {
    const draft = apply(
      initialDraft(),
      { type: "setBrief", value: "My brief" },
      { type: "pickVariation", id: "soft" },
      { type: "toggleChannel", id: "x" },
      { type: "setCaption", id: "x", value: "Short one" },
      { type: "showChannel", id: "x" },
      { type: "setReleaseDate", value: "2026-12-01" },
      { type: "schedule" },
    );
    expect(parseStoredDraft(JSON.stringify(draft))).toEqual(draft);
  });

  it.each([
    ["nothing stored", null],
    ["text that is not JSON", "{not json"],
    ["a list", "[]"],
    ["a missing brief", stored({ brief: undefined })],
    ["an unknown variation", stored({ variation: "neon" })],
    ["an unknown scene", stored({ scene: "finale" })],
    ["channels that are not a list", stored({ channels: "instagram" })],
    ["captions that are not a record", stored({ captions: [] })],
    ["a draft from before release dates", stored({ release: undefined })],
    [
      "an impossible release date",
      stored({ release: { date: "2026-13-01", time: "10:30" } }),
    ],
  ])("refuses %s", (_name, raw) => {
    expect(parseStoredDraft(raw)).toBeNull();
  });

  it("drops unknown channels and keeps the listing order", () => {
    const draft = parseStoredDraft(
      stored({ channels: ["x", "myspace", "instagram"] }),
    );
    expect(draft?.channels).toEqual(["instagram", "x"]);
  });

  it("moves the open tab to a selected channel", () => {
    const draft = parseStoredDraft(
      stored({ channels: ["threads"], activeChannel: "youtube" }),
    );
    expect(draft?.activeChannel).toBe("threads");
    expect(
      parseStoredDraft(stored({ channels: [], activeChannel: "x" }))
        ?.activeChannel,
    ).toBeNull();
  });

  it("drops a stored schedule that is not a valid one", () => {
    const bad = {
      variation: "neon",
      channels: ["instagram"],
      release: { date: "2026-11-30", time: "10:30" },
    };
    expect(parseStoredDraft(stored({ scheduled: bad }))?.scheduled).toBeNull();
    expect(
      parseStoredDraft(stored({ scheduled: "yes" }))?.scheduled,
    ).toBeNull();
  });

  it("drops captions for unknown channels or of the wrong type", () => {
    const draft = parseStoredDraft(
      stored({ captions: { x: "Kept", myspace: "No", threads: 4 } }),
    );
    expect(draft?.captions).toEqual({ x: "Kept" });
  });
});
