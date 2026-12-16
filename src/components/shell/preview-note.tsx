"use client";

import { usePathname } from "next/navigation";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

type Show = (what: string) => void;

const PreviewNoteContext = createContext<Show | null>(null);

/** How long an explanation stays up before it clears itself. */
const VISIBLE_MS = 5000;

/**
 * Says why a control that is drawn but not built does nothing, so pressing it
 * is answered instead of ignored. One line, announced to screen readers.
 */
export function PreviewNoteProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [note, setNote] = useState<{ text: string; path: string } | null>(null);
  const show = useCallback<Show>(
    (what) =>
      setNote({
        text: `${what} is not part of this preview yet.`,
        path: pathname,
      }),
    [pathname],
  );
  // An explanation belongs to the screen it was asked on.
  const visible = note !== null && note.path === pathname;

  useEffect(() => {
    if (!note) return;
    const timer = setTimeout(() => setNote(null), VISIBLE_MS);
    return () => clearTimeout(timer);
  }, [note]);

  return (
    <PreviewNoteContext.Provider value={show}>
      {children}
      <div
        role="status"
        className="pointer-events-none fixed inset-x-0 bottom-[calc(var(--dock-height)+76px)] z-20 flex justify-center px-5 md:bottom-6"
      >
        {visible && (
          <p className="bg-ink text-paper border-paper type-body-compact rounded-control border px-4 py-3">
            {note.text}
          </p>
        )}
      </div>
    </PreviewNoteContext.Provider>
  );
}

/**
 * Props for a control that is shown but not built: `inert("Crop")`. It stays
 * focusable and, when pressed, explains itself.
 */
export function useInert() {
  const show = useContext(PreviewNoteContext);
  if (!show)
    throw new Error("useInert must be used inside PreviewNoteProvider.");
  return (what: string) =>
    ({ "aria-disabled": true, onClick: () => show(what) }) as const;
}
