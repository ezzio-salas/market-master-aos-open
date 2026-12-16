import { FilmFrame } from "@/components/poster/film-frame";
import { Poster } from "@/components/poster/poster";
import type { QueueItem } from "@/modules/sample/data";

/**
 * The small campaign artwork beside a queued post: the poster, or the film's
 * cover centred in the same 98 × 122 slot.
 */
export function QueueArt({
  art,
  className = "",
}: {
  art: QueueItem["art"];
  className?: string;
}) {
  if (art.kind === "image") {
    return (
      <Poster variation={art.variation} sizes="98px" className={className} />
    );
  }
  return (
    <div className={`flex aspect-[98/122] justify-center ${className}`}>
      <FilmFrame scene="noise" sizes="69px" className="w-[70.4%]" />
    </div>
  );
}
