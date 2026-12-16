import type { MediaKind } from "@/config/networks";

export type AiProviderId = "openai" | "google";

export type GenerationRequest = {
  kind: MediaKind;
  prompt: string;
  /** e.g. "1:1", "9:16", "16:9" */
  aspectRatio?: string;
  durationSeconds?: number;
};

/**
 * Images usually come back in one call; video takes minutes. Both are modelled
 * as a job so the caller never waits on a request: `start` returns a provider
 * job id, `check` is polled until it is done.
 */
export type GenerationStatus =
  | { state: "running" }
  | { state: "succeeded"; data: ArrayBuffer; mimeType: string }
  | { state: "failed"; error: string };

export interface AiProvider {
  readonly id: AiProviderId;
  readonly name: string;
  readonly supports: readonly MediaKind[];
  start(request: GenerationRequest): Promise<{ externalJobId: string }>;
  check(externalJobId: string): Promise<GenerationStatus>;
}
