import "server-only";
import { drizzle } from "drizzle-orm/node-postgres";
import { env } from "@/env";
import * as schema from "./schema";

function createDb() {
  return drizzle(env().DATABASE_URL, { schema, casing: "snake_case" });
}

let instance: ReturnType<typeof createDb> | undefined;

/** Lazy so that importing this module never requires a database. */
export function db() {
  instance ??= createDb();
  return instance;
}

export { schema };
