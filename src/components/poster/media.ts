import type { StaticImageData } from "next/image";
import city from "@/assets/campaign/city.jpg";
import linen from "@/assets/campaign/linen.jpg";
import roomContrast from "@/assets/campaign/room-contrast.jpg";
import room from "@/assets/campaign/room.jpg";
import type { SceneId, VariationId } from "@/modules/sample/data";

/**
 * The campaign photographs, exported from the Figma file. They are demo
 * media: stand-ins for what an image or video engine would return.
 */

type Photo = {
  src: StaticImageData;
  /** Where the crop is anchored when the frame is a different shape. */
  position: string;
};

export const VARIATION_PHOTO: Record<VariationId, Photo> = {
  editorial: { src: room, position: "50% 50%" },
  contrast: { src: roomContrast, position: "50% 50%" },
  soft: { src: linen, position: "50% 40%" },
};

export const SCENE_PHOTO: Record<SceneId, Photo> = {
  noise: { src: city, position: "50% 50%" },
  pause: { src: linen, position: "50% 50%" },
  reveal: { src: room, position: "68% 50%" },
};
