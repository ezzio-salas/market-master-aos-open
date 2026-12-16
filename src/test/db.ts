import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import * as schema from "@/db/schema";

/**
 * A real Postgres running in-process, with the project's migrations applied.
 * Use with `vi.mock("@/db", ...)` to test code that queries the database.
 */
export async function createTestDb() {
  const testDb = drizzle(new PGlite(), { schema, casing: "snake_case" });
  await migrate(testDb, { migrationsFolder: "./drizzle" });
  return testDb;
}
