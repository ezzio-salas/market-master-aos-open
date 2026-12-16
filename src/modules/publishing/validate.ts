import { NETWORKS, type MediaKind, type NetworkId } from "@/config/networks";

export type PostDraft = {
  caption: string;
  media: { kind: MediaKind }[];
};

/**
 * Checks a draft against one network's rules. Returns human-readable problems;
 * an empty list means the draft can be published there.
 */
export function validateForNetwork(
  draft: PostDraft,
  network: NetworkId,
): string[] {
  const rules = NETWORKS[network];
  const problems: string[] = [];
  const length = [...draft.caption].length;

  if (length > rules.captionLimit) {
    problems.push(
      `Caption is ${length} characters; ${rules.name} allows ${rules.captionLimit}.`,
    );
  }
  if (rules.requiresMedia && draft.media.length === 0) {
    const kinds = rules.media.length === 1 ? `a ${rules.media[0]}` : "media";
    problems.push(`${rules.name} needs ${kinds} to post.`);
  }
  if (draft.media.length === 0 && draft.caption.trim() === "") {
    problems.push("The post is empty.");
  }
  for (const kind of new Set(draft.media.map((item) => item.kind))) {
    if (!rules.media.includes(kind)) {
      problems.push(`${rules.name} does not accept ${kind} posts.`);
    }
  }
  return problems;
}
