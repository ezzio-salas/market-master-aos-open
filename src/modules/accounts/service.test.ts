import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/db", async () => {
  const { createTestDb } = await import("@/test/db");
  const testDb = await createTestDb();
  return { db: () => testDb, schema: await import("@/db/schema") };
});

import { db, schema } from "@/db";
import { env } from "@/env";
import type { ConnectedAccount } from "@/integrations/social/connect/types";
import { tokenContext } from "@/integrations/social/tokens";
import { decryptSecret } from "@/lib/crypto";
import { createWorkspace } from "@/test/workspace";
import {
  disconnectAccount,
  listAccounts,
  saveConnectedAccounts,
} from "./service";

const { socialAccounts, workspaces } = schema;

const page = (token = "page-token-1"): ConnectedAccount => ({
  network: "facebook",
  externalId: "page-1",
  handle: "Forma Studio",
  tokens: { accessToken: token },
});
const instagram: ConnectedAccount = {
  network: "instagram",
  externalId: "ig-1",
  handle: "@forma",
  tokens: { accessToken: "page-token-1" },
};

beforeEach(async () => {
  await db().delete(workspaces);
});

describe("saveConnectedAccounts", () => {
  it("stores the token encrypted and bound to its row", async () => {
    const workspaceId = await createWorkspace();
    expect(await saveConnectedAccounts(workspaceId, [page(), instagram])).toBe(
      2,
    );

    const rows = await db().select().from(socialAccounts);
    expect(rows).toHaveLength(2);
    for (const row of rows) {
      expect(row.accessTokenEncrypted).not.toContain("page-token-1");
      const context = tokenContext(
        { workspaceId, network: row.network, externalId: row.externalId },
        "access",
      );
      expect(
        decryptSecret(
          row.accessTokenEncrypted,
          env().TOKEN_ENCRYPTION_KEY,
          context,
        ),
      ).toBe("page-token-1");
    }

    // The same token on two rows is two different ciphertexts, and one row's
    // ciphertext does not decrypt as the other's.
    const [a, b] = rows;
    expect(a.accessTokenEncrypted).not.toBe(b.accessTokenEncrypted);
    expect(() =>
      decryptSecret(
        a.accessTokenEncrypted,
        env().TOKEN_ENCRYPTION_KEY,
        tokenContext(
          { workspaceId, network: b.network, externalId: b.externalId },
          "access",
        ),
      ),
    ).toThrow();
  });

  it("replaces the token when an account is connected again", async () => {
    const workspaceId = await createWorkspace();
    await saveConnectedAccounts(workspaceId, [page("old-token")]);
    await saveConnectedAccounts(workspaceId, [
      { ...page("new-token"), handle: "Forma Studio (renamed)" },
    ]);

    const rows = await db().select().from(socialAccounts);
    expect(rows).toHaveLength(1);
    expect(rows[0].handle).toBe("Forma Studio (renamed)");
    expect(
      decryptSecret(
        rows[0].accessTokenEncrypted,
        env().TOKEN_ENCRYPTION_KEY,
        tokenContext(
          { workspaceId, network: "facebook", externalId: "page-1" },
          "access",
        ),
      ),
    ).toBe("new-token");
  });

  it("saves nothing when one account cannot be saved", async () => {
    const workspaceId = await createWorkspace();
    const broken = {
      ...instagram,
      handle: null,
    } as unknown as ConnectedAccount;

    await expect(
      saveConnectedAccounts(workspaceId, [page(), broken]),
    ).rejects.toThrow();
    expect(await db().select().from(socialAccounts)).toHaveLength(0);
  });
});

describe("reconnecting", () => {
  it("removes accounts the new grant no longer includes", async () => {
    const workspaceId = await createWorkspace();
    const other: ConnectedAccount = {
      network: "facebook",
      externalId: "page-2",
      handle: "Deselected",
      tokens: { accessToken: "t2" },
    };
    const youtube: ConnectedAccount = {
      network: "youtube",
      externalId: "yt-1",
      handle: "Channel",
      tokens: { accessToken: "yt" },
    };
    await saveConnectedAccounts(workspaceId, [
      page(),
      other,
      instagram,
      youtube,
    ]);

    await saveConnectedAccounts(
      workspaceId,
      [page()],
      ["facebook", "instagram"],
    );

    const left = await listAccounts(workspaceId);
    expect(left.map((account) => account.handle).sort()).toEqual([
      "Channel",
      "Forma Studio",
    ]);
  });

  it("keeps everything when no networks are named", async () => {
    const workspaceId = await createWorkspace();
    await saveConnectedAccounts(workspaceId, [page(), instagram]);
    await saveConnectedAccounts(workspaceId, [page()]);
    expect(await listAccounts(workspaceId)).toHaveLength(2);
  });
});

describe("listAccounts", () => {
  it("returns identity only, never a token", async () => {
    const workspaceId = await createWorkspace();
    await saveConnectedAccounts(workspaceId, [page(), instagram]);

    const accounts = await listAccounts(workspaceId);
    expect(
      accounts.map(({ network, handle }) => ({ network, handle })),
    ).toEqual([
      { network: "facebook", handle: "Forma Studio" },
      { network: "instagram", handle: "@forma" },
    ]);
    for (const account of accounts) {
      expect(Object.keys(account).sort()).toEqual([
        "connectedAt",
        "handle",
        "id",
        "network",
      ]);
    }
  });
});

describe("disconnectAccount", () => {
  it("deletes the account and its tokens", async () => {
    const workspaceId = await createWorkspace();
    await saveConnectedAccounts(workspaceId, [page(), instagram]);
    const [first] = await listAccounts(workspaceId);

    expect(await disconnectAccount(workspaceId, first.id)).toBe(true);
    expect(await listAccounts(workspaceId)).toHaveLength(1);
    expect(await disconnectAccount(workspaceId, first.id)).toBe(false);
  });

  it("lists only the workspace's own accounts", async () => {
    const mine = await createWorkspace("Mine");
    const theirs = await createWorkspace("Theirs");
    await saveConnectedAccounts(mine, [page()]);
    await saveConnectedAccounts(theirs, [instagram]);

    expect((await listAccounts(mine)).map((a) => a.handle)).toEqual([
      "Forma Studio",
    ]);
    expect((await listAccounts(theirs)).map((a) => a.handle)).toEqual([
      "@forma",
    ]);
  });

  it("cannot reach an account in another workspace", async () => {
    const mine = await createWorkspace();
    await saveConnectedAccounts(mine, [page()]);
    const [account] = await listAccounts(mine);
    const [other] = await db()
      .insert(workspaces)
      .values({ name: "Other" })
      .returning();

    expect(await disconnectAccount(other.id, account.id)).toBe(false);
    expect(await listAccounts(mine)).toHaveLength(1);
  });
});
