import Image from "next/image";
import type { VariationId } from "@/modules/sample/data";
import { VARIATION_PHOTO } from "./media";
import { at, Scaled, u } from "./scaled";

/** What each poster shows, used as its alt text. */
export const POSTER_ALT: Record<VariationId, string> = {
  editorial:
    "Ivory lounge chair and orange side table in a sunlit room, with “Make room.” below.",
  contrast:
    "The sunlit room with the ivory lounge chair in deeper contrast, with “Make room.” on a dark band below.",
  soft: "Sunlit linen curtain at a window, with “Make room.” on a soft orange band below.",
};

type Treatment = {
  index: string;
  band: string;
  line: string;
  lineClass: string;
};

/**
 * "editorial" is the Figma campaign master. The other two are derived from
 * it: the frames draw only their thumbnails, so each keeps the master's
 * layout with its own photograph and band.
 */
const TREATMENTS: Record<VariationId, Treatment> = {
  editorial: {
    index: "01",
    band: "bg-sheet text-ink",
    line: "LESS NOISE. MORE POSSIBILITY.",
    lineClass: "text-muted",
  },
  contrast: {
    index: "02",
    band: "bg-ink text-paper",
    line: "LESS NOISE. MORE ROOM.",
    lineClass: "text-paper",
  },
  soft: {
    index: "03",
    band: "bg-tint text-ink",
    line: "A QUIETER COLLECTION.",
    lineClass: "text-ink",
  },
};

/** A 4:5 post image for one variation, at whatever width it is given. */
export function Poster({
  variation,
  className,
  sizes = "340px",
  decorative = false,
}: {
  variation: VariationId;
  className?: string;
  /** The rendered width, so a thumbnail does not fetch the full photograph. */
  sizes?: string;
  /** For a poster beside text that already names it. */
  decorative?: boolean;
}) {
  const photo = VARIATION_PHOTO[variation];
  const treatment = TREATMENTS[variation];
  return (
    <Scaled
      width={340}
      height={425}
      label={decorative ? null : POSTER_ALT[variation]}
      className={className}
    >
      <div
        className="bg-well"
        style={{ ...at(0, 0), width: u(340), height: u(330) }}
      >
        <Image
          src={photo.src}
          alt=""
          fill
          sizes={sizes}
          placeholder="blur"
          className="object-cover"
          style={{ objectPosition: photo.position }}
        />
      </div>
      <div
        className="bg-sheet text-ink"
        style={{ ...at(16, 16), width: u(161), height: u(26) }}
      >
        <p
          className="font-mono font-medium"
          style={at(8, 6, { size: 10, leading: 15 })}
        >
          FORMA / NEW COLLECTION
        </p>
      </div>
      <div
        className="bg-signal text-ink"
        style={{ ...at(292, 0), width: u(48), height: u(48) }}
      >
        <p
          className="font-display font-semibold"
          style={at(10, 10, { size: 20, leading: 25 })}
        >
          {treatment.index}
        </p>
      </div>
      <div
        className={treatment.band}
        style={{ ...at(0, 330), width: u(340), height: u(95) }}
      >
        <p
          className="font-display font-bold"
          style={at(16, 8, { size: 44, leading: 44.88 })}
        >
          Make room.
        </p>
        <p
          className={`font-mono font-medium ${treatment.lineClass}`}
          style={at(18, 66, { size: 10, leading: 15 })}
        >
          {treatment.line}
        </p>
      </div>
    </Scaled>
  );
}

/**
 * The 40 × 50 thumbnail in the variation list. As in the frame, the first is
 * the finished poster and the other two are their photographs.
 */
export function VariationThumb({
  variation,
  className = "",
}: {
  variation: VariationId;
  className?: string;
}) {
  if (variation === "editorial") {
    return (
      <Poster
        variation={variation}
        sizes="80px"
        decorative
        className={className}
      />
    );
  }
  const photo = VARIATION_PHOTO[variation];
  return (
    <span aria-hidden className={`relative block aspect-[4/5] ${className}`}>
      <Image
        src={photo.src}
        alt=""
        fill
        sizes="80px"
        className="object-cover"
        style={{ objectPosition: photo.position }}
      />
    </span>
  );
}
