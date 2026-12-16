import { NotImplementedError } from "../errors";
import type { AiProvider, AiProviderId } from "./types";

function stubProvider(
  id: AiProviderId,
  name: string,
  supports: AiProvider["supports"],
): AiProvider {
  const fail = async (): Promise<never> => {
    throw new NotImplementedError(`${name} generation`);
  };
  return { id, name, supports, start: fail, check: fail };
}

/**
 * Stubs until API keys are in place. To bring one online, add
 * `./providers/<id>.ts` implementing AiProvider and register it here.
 *
 * - openai: image generation through the OpenAI API (OPENAI_API_KEY).
 * - google: Gemini images and Veo video through the Gemini API
 *   (GOOGLE_GENAI_API_KEY). Clips made by hand in Flow are uploaded to the
 *   library instead.
 */
const providers: Record<AiProviderId, AiProvider> = {
  openai: stubProvider("openai", "OpenAI", ["image"]),
  google: stubProvider("google", "Google Gemini / Veo", ["image", "video"]),
};

export function getAiProvider(id: AiProviderId): AiProvider {
  return providers[id];
}

export function listAiProviders(): AiProvider[] {
  return Object.values(providers);
}
