import type { ReactNode } from "react";

/**
 * One section of a signed-in screen: what it is, where it stands, and what to
 * do next. Used wherever there is no real data yet, so the screen says what
 * is missing instead of showing a number or a post nobody made.
 */
export function Section({
  id,
  status,
  tone = "muted",
  title,
  children,
}: {
  id: string;
  /** The line above the heading, for example "2 / online". */
  status: string;
  tone?: "ready" | "review" | "muted";
  title: string;
  children: ReactNode;
}) {
  const toneClass = {
    ready: "text-ready",
    review: "text-review",
    muted: "text-muted",
  }[tone];

  return (
    <section aria-labelledby={id} className="border-ink border-t pt-4 pb-8">
      <p className={`type-overline ${toneClass}`}>{status}</p>
      <h2 id={id} className="type-section mt-2">
        {title}
      </h2>
      {children}
    </section>
  );
}

/** The explanation inside a section that has nothing to list. */
export function Note({ children }: { children: ReactNode }) {
  return <p className="type-body text-muted mt-2 max-w-prose">{children}</p>;
}
