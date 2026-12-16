import type { CSSProperties, ReactNode } from "react";

/** A length in artboard pixels, scaled to the artwork's rendered width. */
export const u = (pixels: number) => `calc(${pixels} * var(--u))`;

/** Absolute position and type size for one layer, in artboard pixels. */
export function at(
  left: number,
  top: number,
  type?: { size: number; leading: number },
): CSSProperties {
  return {
    position: "absolute",
    left: u(left),
    top: u(top),
    ...(type && { fontSize: u(type.size), lineHeight: u(type.leading) }),
  };
}

/**
 * Artwork drawn on a fixed artboard that scales with its own width, so the
 * same markup serves a full canvas and a thumbnail. The layers are hidden
 * from assistive technology: callers give the meaning in `label`, or pass
 * null where text beside the artwork already does.
 */
export function Scaled({
  width,
  height,
  label,
  className = "",
  children,
}: {
  width: number;
  height: number;
  label: string | null;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      role={label === null ? undefined : "img"}
      aria-label={label ?? undefined}
      aria-hidden={label === null ? true : undefined}
      className={`@container relative ${className}`}
      style={{ aspectRatio: `${width} / ${height}` }}
    >
      <div
        aria-hidden
        className="absolute inset-0 overflow-hidden whitespace-nowrap"
        style={{ "--u": `calc(100cqw / ${width})` } as CSSProperties}
      >
        {children}
      </div>
    </div>
  );
}
