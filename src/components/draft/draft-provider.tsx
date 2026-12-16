"use client";

import {
  createContext,
  useContext,
  useMemo,
  useState,
  useSyncExternalStore,
  type Dispatch,
  type ReactNode,
} from "react";
import {
  draftReducer,
  initialDraft,
  parseStoredDraft,
  type DraftAction,
  type DraftState,
} from "@/modules/draft/draft";

type DraftContextValue = {
  state: DraftState;
  dispatch: Dispatch<DraftAction>;
};

const DraftContext = createContext<DraftContextValue | null>(null);

/** What the server renders, and what the browser shows until storage is read. */
const DEFAULT_DRAFT = initialDraft();

/**
 * The draft, kept in this browser's storage. Storage can be missing or full
 * (private windows, blocked site data): the draft then still works for the
 * visit and is simply not kept.
 */
function createDraftStore(storageKey: string) {
  let state = DEFAULT_DRAFT;
  let loaded = false;
  const listeners = new Set<() => void>();

  const load = () => {
    if (loaded) return;
    loaded = true;
    try {
      const stored = parseStoredDraft(window.localStorage.getItem(storageKey));
      if (stored) state = stored;
    } catch {
      // Storage is unavailable: start from the default.
    }
  };

  return {
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    getSnapshot() {
      load();
      return state;
    },
    dispatch(action: DraftAction) {
      load();
      const next = draftReducer(state, action);
      if (next === state) return;
      state = next;
      try {
        window.localStorage.setItem(storageKey, JSON.stringify(state));
      } catch {
        // Not kept, but the draft carries on for this visit.
      }
      listeners.forEach((listener) => listener());
    },
  };
}

const getServerSnapshot = () => DEFAULT_DRAFT;

/**
 * Holds the draft for the screens, so choices made in Make are what
 * Distribute shows, and keeps it across reloads in this browser. The server
 * render and the first client render use the default draft; the stored one
 * replaces it straight after, which is what keeps hydration consistent.
 */
export function DraftProvider({
  storageKey,
  children,
}: {
  /** The signed-in app and the public demo each keep their own draft. */
  storageKey: string;
  children: ReactNode;
}) {
  const [store] = useState(() => createDraftStore(storageKey));
  const state = useSyncExternalStore(
    store.subscribe,
    store.getSnapshot,
    getServerSnapshot,
  );
  const value = useMemo(
    () => ({ state, dispatch: store.dispatch }),
    [state, store],
  );
  return (
    <DraftContext.Provider value={value}>{children}</DraftContext.Provider>
  );
}

export function useDraft(): DraftContextValue {
  const value = useContext(DraftContext);
  if (!value) throw new Error("useDraft must be used inside DraftProvider.");
  return value;
}

/**
 * A "preview only" confirmation that holds for the draft it was given for.
 * Any later edit clears it, so it never sits beside a draft it did not
 * describe. Returns whether to show it and the function that shows it.
 */
export function useDraftNotice(): [boolean, () => void] {
  const { state } = useDraft();
  const [shownFor, setShownFor] = useState<DraftState | null>(null);
  return [shownFor === state, () => setShownFor(state)];
}
