import type { NetworkId } from "@/config/networks";
import type { TokenSet } from "../types";

/** One account the owner granted access to. */
export type ConnectedAccount = {
  network: NetworkId;
  externalId: string;
  handle: string;
  tokens: TokenSet;
};

export const CONNECT_ERROR_CODES = [
  "denied",
  "state",
  "not_configured",
  "forbidden",
  "no_accounts",
  "upstream",
  "failed",
] as const;

export type ConnectErrorCode = (typeof CONNECT_ERROR_CODES)[number];

/**
 * Why a connect failed, as a code. The message is deliberately generic:
 * whatever the provider said, and any token involved, stays out of it so it
 * can never reach a log, a redirect or the screen.
 */
export class ConnectError extends Error {
  constructor(readonly code: ConnectErrorCode) {
    super(`Connecting failed (${code})`);
    this.name = "ConnectError";
  }
}

/**
 * One OAuth provider. A provider is not a network: a single Meta login
 * yields Facebook Pages and Instagram accounts, so connecting is modelled per
 * provider while publishing (`SocialAdapter`) stays per network.
 */
export interface ConnectProvider {
  readonly id: string;
  readonly name: string;
  readonly networks: readonly NetworkId[];
  /** Whether the app credentials for this provider are present. */
  isConfigured(): boolean;
  /** Where to send the owner to grant access. */
  getAuthorizationUrl(params: { redirectUri: string; state: string }): string;
  /** Completes OAuth and returns every account that was granted. */
  connect(params: {
    code: string;
    redirectUri: string;
  }): Promise<ConnectedAccount[]>;
}
