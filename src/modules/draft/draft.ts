import { isNetworkId, NETWORKS, type NetworkId } from "@/config/networks";
import { validateForNetwork } from "@/modules/publishing/validate";
import {
  SAMPLE,
  type QueueItem,
  type SceneId,
  type VariationId,
} from "@/modules/sample/data";

/**
 * The draft a person is working on across Make and Distribute. It lives in
 * the browser only, kept in this browser's storage so a reload does not lose
 * it: nothing here reaches the database, is generated or is published.
 */

export const MAKE_MODES = ["image", "video", "slides", "text"] as const;
export type MakeMode = (typeof MAKE_MODES)[number];

export function parseMode(value: string | string[] | undefined): MakeMode {
  return typeof value === "string" &&
    (MAKE_MODES as readonly string[]).includes(value)
    ? (value as MakeMode)
    : "image";
}

/** The order channels are listed in, and so the order of tabs. */
export const CHANNEL_ORDER: readonly NetworkId[] = [
  "instagram",
  "pinterest",
  "threads",
  "facebook",
  "tiktok",
  "youtube",
  "x",
];

/** When the release goes out: a calendar date and a wall-clock time. */
export type Release = { date: string; time: string };

/** What the visitor last scheduled. A record in this browser, nothing more. */
export type Scheduled = {
  variation: VariationId;
  channels: NetworkId[];
  release: Release;
};

export type DraftState = {
  brief: string;
  direction: string;
  variation: VariationId;
  scene: SceneId;
  channels: NetworkId[];
  activeChannel: NetworkId | null;
  /** Captions edited for one channel. Unedited channels follow the variation. */
  captions: Partial<Record<NetworkId, string>>;
  release: Release;
  scheduled: Scheduled | null;
};

export type DraftAction =
  | { type: "setBrief"; value: string }
  | { type: "setDirection"; value: string }
  | { type: "pickVariation"; id: VariationId }
  | { type: "pickScene"; id: SceneId }
  | { type: "toggleChannel"; id: NetworkId }
  | { type: "showChannel"; id: NetworkId }
  | { type: "setCaption"; id: NetworkId; value: string }
  | { type: "setReleaseDate"; value: string }
  | { type: "setReleaseTime"; value: string }
  | { type: "schedule" }
  | { type: "cancelSchedule" };

export function initialDraft(): DraftState {
  return {
    brief: SAMPLE.image.brief,
    direction: SAMPLE.film.direction,
    variation: "editorial",
    scene: "noise",
    channels: ["instagram", "pinterest", "threads"],
    activeChannel: "instagram",
    captions: {},
    release: { date: SAMPLE.release.date, time: SAMPLE.release.time },
    scheduled: null,
  };
}

/** The date as UTC midnight, or null if it is not a real calendar date. */
function parseDate(value: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) &&
    date.toISOString().slice(0, 10) === value
    ? date
    : null;
}

const isTime = (value: string) => /^([01]\d|2[0-3]):[0-5]\d$/.test(value);

const isRelease = (value: unknown): value is Release =>
  isRecord(value) &&
  typeof value.date === "string" &&
  typeof value.time === "string" &&
  parseDate(value.date) !== null &&
  isTime(value.time);

const dateLabel = (options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("en-US", { timeZone: "UTC", ...options });
const LONG_MONTH = dateLabel({ month: "long", year: "numeric" });
const LONG_DAY = dateLabel({ weekday: "long" });
const SHORT_MONTH = dateLabel({ month: "short", year: "numeric" });
const SHORT_DAY = dateLabel({ weekday: "short" });
const SUMMARY = dateLabel({ month: "short", day: "numeric" });

/**
 * The release as the screens word it. Formatted in UTC from the calendar
 * date, so the server and every browser print the same text.
 */
export function releaseLabels(release: Release) {
  const date = parseDate(release.date) ?? new Date(0);
  const [hours, minutes] = release.time.split(":");
  const hour = Number(hours);
  return {
    day: release.date.slice(8),
    monthLine: `${LONG_MONTH.format(date)} / ${LONG_DAY.format(date)}`,
    shortMonthLine: `${SHORT_MONTH.format(date)} / ${SHORT_DAY.format(date)}`,
    summaryDate: SUMMARY.format(date),
    time: `${hour % 12 || 12}:${minutes} ${hour < 12 ? "AM" : "PM"}`,
  };
}

function toggleChannel(state: DraftState, id: NetworkId): DraftState {
  const selected = state.channels.includes(id);
  const channels = CHANNEL_ORDER.filter((channel) =>
    channel === id ? !selected : state.channels.includes(channel),
  );
  const activeStillSelected =
    state.activeChannel !== null && channels.includes(state.activeChannel);
  return {
    ...state,
    channels,
    activeChannel: activeStillSelected
      ? state.activeChannel
      : (channels[0] ?? null),
  };
}

export function draftReducer(
  state: DraftState,
  action: DraftAction,
): DraftState {
  switch (action.type) {
    case "setBrief":
      return { ...state, brief: action.value };
    case "setDirection":
      return { ...state, direction: action.value };
    case "pickVariation":
      return { ...state, variation: action.id };
    case "pickScene":
      return { ...state, scene: action.id };
    case "toggleChannel":
      return toggleChannel(state, action.id);
    case "showChannel":
      return state.channels.includes(action.id)
        ? { ...state, activeChannel: action.id }
        : state;
    case "setCaption":
      return {
        ...state,
        captions: { ...state.captions, [action.id]: action.value },
      };
    case "setReleaseDate":
      return parseDate(action.value)
        ? { ...state, release: { ...state.release, date: action.value } }
        : state;
    case "setReleaseTime":
      return isTime(action.value)
        ? { ...state, release: { ...state.release, time: action.value } }
        : state;
    case "schedule":
      return checkDraft(state).reason === null
        ? {
            ...state,
            scheduled: {
              variation: state.variation,
              channels: state.channels,
              release: state.release,
            },
          }
        : state;
    case "cancelSchedule":
      return state.scheduled ? { ...state, scheduled: null } : state;
  }
}

export function variationOf(state: DraftState) {
  return (
    SAMPLE.image.variations.find((item) => item.id === state.variation) ??
    SAMPLE.image.variations[0]
  );
}

export function captionFor(state: DraftState, id: NetworkId): string {
  const edited = state.captions[id];
  if (edited !== undefined) return edited;
  const { caption, hashtags } = variationOf(state);
  return `${caption}\n\n${hashtags}`;
}

/** Problems that stop this draft going to one network. Empty means it passes. */
export function channelProblems(state: DraftState, id: NetworkId): string[] {
  return validateForNetwork(
    { caption: captionFor(state, id), media: [{ kind: "image" }] },
    id,
  );
}

/** The first thing stopping this draft being scheduled, or null. */
function checkDraft(state: DraftState): { reason: string | null } {
  if (state.channels.length === 0) {
    return { reason: "Choose at least one channel." };
  }
  if (state.release.date < SAMPLE.today.iso) {
    const earliest = releaseLabels({
      ...state.release,
      date: SAMPLE.today.iso,
    });
    return { reason: `Choose a date on or after ${earliest.summaryDate}.` };
  }
  for (const id of state.channels) {
    const [problem] = channelProblems(state, id);
    if (problem) return { reason: problem };
  }
  return { reason: null };
}

const sameList = (a: readonly string[], b: readonly string[]) =>
  a.length === b.length && a.every((item, index) => item === b[index]);

export function scheduleStatus(state: DraftState): {
  count: number;
  canSchedule: boolean;
  reason: string | null;
  /** True while the draft is exactly what was last scheduled. */
  scheduled: boolean;
} {
  const { reason } = checkDraft(state);
  const last = state.scheduled;
  return {
    count: state.channels.length,
    canSchedule: reason === null,
    reason,
    scheduled:
      last !== null &&
      last.variation === state.variation &&
      last.release.date === state.release.date &&
      last.release.time === state.release.time &&
      sameList(last.channels, state.channels),
  };
}

export type QueueRow = QueueItem & {
  /** True for the row the visitor scheduled in this browser. */
  byVisitor: boolean;
};

/**
 * The desk's queue. The campaign post follows what the visitor scheduled;
 * until they schedule, every row is the sample.
 */
export function queueView(state: DraftState): QueueRow[] {
  const last = state.scheduled;
  return SAMPLE.queue.items.map((item) => {
    if (!last || item.art.kind !== "image") {
      return { ...item, byVisitor: false };
    }
    const { summaryDate, time } = releaseLabels(last.release);
    const when = `${summaryDate} · ${time}`;
    return {
      ...item,
      destinations: last.channels.map((id) => NETWORKS[id].name).join(" + "),
      statusLabel: `Scheduled / ${when}`,
      compactStatus: `${when} / Scheduled`,
      art: { kind: "image", variation: last.variation },
      byVisitor: true,
    };
  });
}

/** Where the draft is kept in the browser. Bump the version if the shape changes. */
export const DRAFT_STORAGE_KEY = "aos.draft.v2";
/** The public demo keeps its own draft, apart from the signed-in one. */
export const DEMO_STORAGE_KEY = "aos.demo.v1";

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/**
 * Reads a draft back from storage. Storage is outside the app's control (an
 * older version, another tab, a person editing it), so anything that is not a
 * complete, valid draft is refused and the caller starts from the default.
 */
export function parseStoredDraft(raw: string | null): DraftState | null {
  if (!raw) return null;
  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!isRecord(value)) return null;

  const { brief, direction, captions } = value;
  const variation = SAMPLE.image.variations.find(
    (item) => item.id === value.variation,
  );
  const scene = SAMPLE.film.scenes.find((item) => item.id === value.scene);
  if (
    typeof brief !== "string" ||
    typeof direction !== "string" ||
    !variation ||
    !scene ||
    !Array.isArray(value.channels) ||
    !isRecord(captions) ||
    !isRelease(value.release)
  ) {
    return null;
  }

  const stored = value.channels;
  const channels = CHANNEL_ORDER.filter((id) => stored.includes(id));
  const active = value.activeChannel;
  const edited: DraftState["captions"] = {};
  for (const [id, caption] of Object.entries(captions)) {
    if (isNetworkId(id) && typeof caption === "string") edited[id] = caption;
  }

  return {
    brief,
    direction,
    variation: variation.id,
    scene: scene.id,
    channels,
    activeChannel:
      typeof active === "string" && channels.some((id) => id === active)
        ? (active as NetworkId)
        : (channels[0] ?? null),
    captions: edited,
    release: { date: value.release.date, time: value.release.time },
    scheduled: parseScheduled(value.scheduled),
  };
}

function parseScheduled(value: unknown): Scheduled | null {
  if (!isRecord(value) || !Array.isArray(value.channels)) return null;
  const variation = SAMPLE.image.variations.find(
    (item) => item.id === value.variation,
  );
  const stored = value.channels;
  const channels = CHANNEL_ORDER.filter((id) => stored.includes(id));
  if (!variation || channels.length === 0 || !isRelease(value.release)) {
    return null;
  }
  return {
    variation: variation.id,
    channels,
    release: { date: value.release.date, time: value.release.time },
  };
}
