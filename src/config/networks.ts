export const NETWORK_IDS = [
  "facebook",
  "instagram",
  "threads",
  "tiktok",
  "pinterest",
  "youtube",
  "x",
] as const;

export type NetworkId = (typeof NETWORK_IDS)[number];

export type MediaKind = "image" | "video";

export type NetworkConfig = {
  id: NetworkId;
  name: string;
  /** Maximum caption/description length in characters. */
  captionLimit: number;
  /** Media kinds the network accepts in a post. */
  media: readonly MediaKind[];
  /** True when a post cannot be published without media. */
  requiresMedia: boolean;
};

export const NETWORKS: Record<NetworkId, NetworkConfig> = {
  facebook: {
    id: "facebook",
    name: "Facebook",
    captionLimit: 63206,
    media: ["image", "video"],
    requiresMedia: false,
  },
  instagram: {
    id: "instagram",
    name: "Instagram",
    captionLimit: 2200,
    media: ["image", "video"],
    requiresMedia: true,
  },
  threads: {
    id: "threads",
    name: "Threads",
    captionLimit: 500,
    media: ["image", "video"],
    requiresMedia: false,
  },
  tiktok: {
    id: "tiktok",
    name: "TikTok",
    captionLimit: 2200,
    media: ["image", "video"],
    requiresMedia: true,
  },
  pinterest: {
    id: "pinterest",
    name: "Pinterest",
    captionLimit: 500,
    media: ["image", "video"],
    requiresMedia: true,
  },
  youtube: {
    id: "youtube",
    name: "YouTube",
    captionLimit: 5000,
    media: ["video"],
    requiresMedia: true,
  },
  x: {
    id: "x",
    name: "X",
    captionLimit: 280,
    media: ["image", "video"],
    requiresMedia: false,
  },
};

export function isNetworkId(value: string): value is NetworkId {
  return (NETWORK_IDS as readonly string[]).includes(value);
}
