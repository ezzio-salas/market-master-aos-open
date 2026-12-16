import type { NetworkId } from "@/config/networks";

/**
 * The encryption context for one stored token: which account it belongs to
 * and which column it sits in. Use the same value to encrypt and to decrypt.
 * It is built from the account's identity rather than its row id so that it
 * is known before the row is inserted.
 */
export function tokenContext(
  account: { workspaceId: string; network: NetworkId; externalId: string },
  kind: "access" | "refresh",
): string {
  return [
    "social_accounts",
    account.workspaceId,
    account.network,
    account.externalId,
    kind,
  ].join(":");
}
