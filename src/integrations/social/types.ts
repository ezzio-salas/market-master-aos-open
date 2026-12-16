import type { MediaKind, NetworkId } from "@/config/networks";

export type TokenSet = {
  accessToken: string;
  refreshToken?: string;
  expiresAt?: Date;
};

export type PublishMedia = {
  kind: MediaKind;
  url: string;
  mimeType: string;
};

export type PublishRequest = {
  account: { externalId: string; tokens: TokenSet };
  caption: string;
  media: PublishMedia[];
};

export type PublishResult = {
  externalPostId: string;
  url?: string;
};

/**
 * The one contract every network implements. The rest of the app only ever
 * talks to this interface, so a network can go live without touching callers.
 * Connecting an account is a separate concern: see `./connect/types.ts`.
 */
export interface SocialAdapter {
  readonly network: NetworkId;
  refreshTokens(tokens: TokenSet): Promise<TokenSet>;
  publish(request: PublishRequest): Promise<PublishResult>;
}
