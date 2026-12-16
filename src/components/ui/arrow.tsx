/**
 * The right-pointing arrow used across the interface. Drawn here because the
 * Latin subsets of the three typefaces do not include an arrow glyph, so a
 * typed "→" would fall back to a system font. Sized by the surrounding text.
 */
export function Arrow({
  bold = false,
  className = "",
}: {
  bold?: boolean;
  className?: string;
}) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 16 12"
      fill="none"
      stroke="currentColor"
      strokeWidth={bold ? 2.4 : 1.5}
      className={`inline-block h-[0.6em] w-[0.8em] shrink-0 align-baseline ${className}`}
    >
      <path d="M1 6h13M9.5 1.5 14 6l-4.5 4.5" />
    </svg>
  );
}

/** A tick, drawn for the same reason as the arrow. */
export function Check({ className = "" }: { className?: string }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 12 12"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      className={`inline-block size-[0.75em] shrink-0 ${className}`}
    >
      <path d="M1.5 6.5 4.5 9.5 10.5 2.5" />
    </svg>
  );
}

/** A small downward chevron for pickers. */
export function Chevron({ className = "" }: { className?: string }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 12 12"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      className={`inline-block size-[0.75em] shrink-0 ${className}`}
    >
      <path d="M2.5 4.5 6 8l3.5-3.5" />
    </svg>
  );
}
