import Image from "next/image";
import type { SceneId } from "@/modules/sample/data";
import { SCENE_PHOTO } from "./media";
import { at, Scaled, u } from "./scaled";

/**
 * What each still shows, used as its alt text. They are photographs standing
 * in for footage: no film has been generated, and the labels say so.
 */
const STILL_ALT: Record<SceneId, string> = {
  noise:
    "Scene mockup, still image: commuters crossing a city street in warm evening light, captioned “Less noise. More you.”",
  pause:
    "Scene mockup, still image: sunlit linen curtain moving at a window, captioned “Less noise. More you.”",
  reveal:
    "Scene mockup, still image: the Forma lounge chair in a sunlit room, captioned “Less noise. More you.”",
};

/**
 * A 9:16 scene mockup for one scene, at whatever width it is given. "noise"
 * is the Figma frame; the other two keep its slug and caption over their own
 * photograph, which the frames show only as timeline stills.
 */
export function FilmFrame({
  scene,
  className,
  sizes = "198px",
  decorative = false,
}: {
  scene: SceneId;
  className?: string;
  sizes?: string;
  decorative?: boolean;
}) {
  const photo = SCENE_PHOTO[scene];
  return (
    <Scaled
      width={198}
      height={352}
      label={decorative ? null : STILL_ALT[scene]}
      className={className}
    >
      <div className="bg-ink absolute inset-0">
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
        className="bg-signal text-ink"
        style={{ ...at(10, 10), width: u(90), height: u(22) }}
      >
        <p
          className="font-mono font-medium"
          style={at(8, 5, { size: 10, leading: 15 })}
        >
          F O R M A
        </p>
      </div>
      <div
        className="bg-ink text-sheet"
        style={{ ...at(0, 272), width: u(198), height: u(80) }}
      >
        <p
          className="font-display font-bold"
          style={at(12, 10, { size: 27, leading: 27.54 })}
        >
          Less noise.
          <br />
          More you.
        </p>
      </div>
    </Scaled>
  );
}

/** A scene's photograph cropped to whatever box it is given. Decorative. */
export function SceneStill({
  scene,
  sizes,
  className = "",
}: {
  scene: SceneId;
  sizes: string;
  className?: string;
}) {
  const photo = SCENE_PHOTO[scene];
  return (
    <span aria-hidden className={`relative block overflow-hidden ${className}`}>
      <Image
        src={photo.src}
        alt=""
        fill
        sizes={sizes}
        className="object-cover"
        style={{ objectPosition: photo.position }}
      />
    </span>
  );
}
