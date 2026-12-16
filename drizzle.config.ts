import { defineConfig } from "drizzle-kit";

// Migrations want a direct connection. Neon's Vercel integration provides one
// as DATABASE_URL_UNPOOLED next to the pooled DATABASE_URL the app uses.
const url = process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL ?? "";

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/db/schema.ts",
  out: "./drizzle",
  casing: "snake_case",
  dbCredentials: { url },
});
