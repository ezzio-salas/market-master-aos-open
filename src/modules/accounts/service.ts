import "server-only";
import { and, asc, eq, notInArray } from "drizzle-orm";
import { db, schema } from "@/db";
import { env } from "@/env";
import type { NetworkId } from "@/config/networks";
import type { ConnectedAccount } from "@/integrations/social/connect/types";
import { tokenContext } from "@/integrations/social/tokens";
import { encryptSecret } from "@/lib/crypto";

const { socialAccounts } = schema;

/** What the screen may know about an account. No token ever leaves this module. */
export type AccountSummary = {
  id: string;
  network: NetworkId;
  handle: string;
  connectedAt: Date;
};

/**
 * Stores every granted account, encrypting each token for its own row.
 * All or nothing: a failure part-way leaves the previous state untouched.
 * Connecting an account again replaces its token.
 *
 * `replaceNetworks` names the networks this grant speaks for. Accounts on
 * those networks that are no longer in the grant are removed, so a Page the
 * owner deselected does not keep a token here.
 */
export async function saveConnectedAccounts(
  workspaceId: string,
  accounts: ConnectedAccount[],
  replaceNetworks: readonly NetworkId[] = [],
): Promise<number> {
  const key = env().TOKEN_ENCRYPTION_KEY;

  const rows = accounts.map((account) => {
    const identity = {
      workspaceId,
      network: account.network,
      externalId: account.externalId,
    };
    const { accessToken, refreshToken, expiresAt } = account.tokens;
    return {
      ...identity,
      handle: account.handle,
      accessTokenEncrypted: encryptSecret(
        accessToken,
        key,
        tokenContext(identity, "access"),
      ),
      refreshTokenEncrypted: refreshToken
        ? encryptSecret(refreshToken, key, tokenContext(identity, "refresh"))
        : null,
      tokenExpiresAt: expiresAt ?? null,
    };
  });

  await db().transaction(async (tx) => {
    for (const network of replaceNetworks) {
      const kept = rows
        .filter((row) => row.network === network)
        .map((row) => row.externalId);
      await tx
        .delete(socialAccounts)
        .where(
          and(
            eq(socialAccounts.workspaceId, workspaceId),
            eq(socialAccounts.network, network),
            kept.length > 0
              ? notInArray(socialAccounts.externalId, kept)
              : undefined,
          ),
        );
    }
    for (const row of rows) {
      await tx
        .insert(socialAccounts)
        .values(row)
        .onConflictDoUpdate({
          target: [
            socialAccounts.workspaceId,
            socialAccounts.network,
            socialAccounts.externalId,
          ],
          set: {
            handle: row.handle,
            accessTokenEncrypted: row.accessTokenEncrypted,
            refreshTokenEncrypted: row.refreshTokenEncrypted,
            tokenExpiresAt: row.tokenExpiresAt,
          },
        });
    }
  });
  return rows.length;
}

export async function listAccounts(
  workspaceId: string,
): Promise<AccountSummary[]> {
  return db()
    .select({
      id: socialAccounts.id,
      network: socialAccounts.network,
      handle: socialAccounts.handle,
      connectedAt: socialAccounts.createdAt,
    })
    .from(socialAccounts)
    .where(eq(socialAccounts.workspaceId, workspaceId))
    .orderBy(asc(socialAccounts.network), asc(socialAccounts.handle));
}

/**
 * Deletes our copy of the account. Returns false when the account is not in
 * this workspace. A Page and its Instagram account hold the same token in
 * two rows, so the token itself is gone once both are disconnected.
 */
export async function disconnectAccount(
  workspaceId: string,
  accountId: string,
): Promise<boolean> {
  const deleted = await db()
    .delete(socialAccounts)
    .where(
      and(
        eq(socialAccounts.id, accountId),
        eq(socialAccounts.workspaceId, workspaceId),
      ),
    )
    .returning({ id: socialAccounts.id });
  return deleted.length > 0;
}
