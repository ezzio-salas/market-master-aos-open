import { cpSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { describe, expect, it } from "vitest";

/** A copy of the migrations folder that stops after the first `count`. */
function migrationsUpTo(count: number) {
  const folder = mkdtempSync(join(tmpdir(), "migrations-"));
  cpSync("./drizzle", folder, { recursive: true });
  const journalPath = join(folder, "meta", "_journal.json");
  const journal = JSON.parse(readFileSync(journalPath, "utf8"));
  journal.entries = journal.entries.slice(0, count);
  writeFileSync(journalPath, JSON.stringify(journal));
  return folder;
}

// Starting Postgres and migrating twice is slow when every test file is
// doing the same in parallel, so this test gets more than the default 5s.
const SLOW = 60_000;

describe("0003 accounts and roles", () => {
  it(
    "keeps an existing workspace and its connected accounts",
    { timeout: SLOW },
    async () => {
      const database = drizzle(new PGlite(), { casing: "snake_case" });
      await migrate(database, { migrationsFolder: migrationsUpTo(3) });

      // An install as it was before memberships: one workspace, one account,
      // and a row someone added to `users` by hand.
      await database.execute(sql`
      insert into workspaces (id, name)
      values ('11111111-1111-4111-8111-111111111111', 'Market Master')`);
      await database.execute(sql`
      insert into social_accounts
        (workspace_id, network, external_id, handle, access_token_encrypted)
      values ('11111111-1111-4111-8111-111111111111', 'facebook', 'page-1',
              'Forma Studio', 'sealed')`);
      await database.execute(sql`
      insert into users (workspace_id, email)
      values ('11111111-1111-4111-8111-111111111111', 'old@example.com')`);
      await database.execute(
        sql`insert into login_attempts (ip) values ('::1')`,
      );

      await migrate(database, { migrationsFolder: "./drizzle" });

      const count = async (table: string) => {
        const result = await database.execute(
          sql.raw(`select count(*)::int as n from ${table}`),
        );
        return (result.rows[0] as { n: number }).n;
      };
      expect(await count("workspaces")).toBe(1);
      expect(await count("social_accounts")).toBe(1);
      // Nobody is a member yet: the owner claims it at their next request.
      expect(await count("workspace_members")).toBe(0);
      expect(await count("users")).toBe(0);
      await expect(count("login_attempts")).rejects.toThrow();
    },
  );
});
