import "server-only";
import { put } from "@vercel/blob";

/**
 * What the library accepts. Blobs are public and served with the content type
 * given here, so anything a browser would run (HTML, SVG, scripts) stays out.
 */
export const MEDIA_CONTENT_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "video/mp4",
  "video/quicktime",
  "video/webm",
] as const;

export type MediaContentType = (typeof MEDIA_CONTENT_TYPES)[number];

export function isMediaContentType(value: string): value is MediaContentType {
  return (MEDIA_CONTENT_TYPES as readonly string[]).includes(value);
}

/**
 * Stores a media file in Vercel Blob and returns its public URL. The URL is
 * unguessable but needs no sign-in: do not store anything here that must stay
 * private.
 */
export async function storeMedia(
  pathname: string,
  body: Blob | ArrayBuffer | ReadableStream,
  contentType: string,
): Promise<string> {
  if (!isMediaContentType(contentType)) {
    throw new Error(`Unsupported media type: ${contentType}`);
  }
  const blob = await put(pathname, body, {
    access: "public",
    contentType,
    addRandomSuffix: true,
  });
  return blob.url;
}
