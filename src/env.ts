import { z } from "zod";

/**
 * A secret someone actually generated: long enough, and not the placeholder
 * text from an env template. `.env.example` is public, so a value copied from
 * it protects nothing.
 */
const secret = (minLength: number) =>
  z
    .string()
    .min(minLength)
    .refine((value) => !/replace-me|change-?me/i.test(value), {
      message: "is still a placeholder",
    });

/**
 * Server-side environment. Parsed lazily so `next build` works without
 * secrets; a missing value fails at the first request that needs it.
 * Provider keys are optional: an integration without its key is "not connected".
 */
const schema = z.object({
  DATABASE_URL: z.string().min(1),
  SESSION_SECRET: secret(32),
  TOKEN_ENCRYPTION_KEY: z.string().min(1),
  CRON_SECRET: secret(16),
  // Seals the Auth0 session cookie. 32+ characters; `openssl rand -hex 32`.
  AUTH0_SECRET: secret(32),
  // Hostname only, for example tenant.us.auth0.com.
  AUTH0_DOMAIN: z
    .string()
    .min(1)
    .refine(
      (value) =>
        !value.includes("://") && !/replace-me|change-?me/i.test(value),
      { message: "is a hostname, without a scheme" },
    ),
  AUTH0_CLIENT_ID: z.string().min(1),
  AUTH0_CLIENT_SECRET: secret(1),
  // Selects this app's login branding. Without it, Auth0 shows the shared tenant logo.
  AUTH0_ORGANIZATION: z
    .string()
    .regex(/^org_[A-Za-z0-9]+$/, "is an Auth0 organization id"),

  /**
   * The person who takes over a workspace created before memberships existed.
   * Only needed on an install that already has one; ignored after that.
   */
  OWNER_EMAIL: z.string().email().optional(),

  /** Public origin of the app, used to build OAuth redirect URIs. */
  APP_URL: z.string().url().optional(),

  BLOB_READ_WRITE_TOKEN: z.string().optional(),
  OPENAI_API_KEY: z.string().optional(),
  GOOGLE_GENAI_API_KEY: z.string().optional(),

  META_APP_ID: z.string().optional(),
  META_APP_SECRET: z.string().optional(),
  THREADS_APP_ID: z.string().optional(),
  THREADS_APP_SECRET: z.string().optional(),
  TIKTOK_CLIENT_KEY: z.string().optional(),
  TIKTOK_CLIENT_SECRET: z.string().optional(),
  PINTEREST_APP_ID: z.string().optional(),
  PINTEREST_APP_SECRET: z.string().optional(),
  YOUTUBE_CLIENT_ID: z.string().optional(),
  YOUTUBE_CLIENT_SECRET: z.string().optional(),
  X_CLIENT_ID: z.string().optional(),
  X_CLIENT_SECRET: z.string().optional(),
});

export type Env = z.infer<typeof schema>;

let cached: Env | undefined;

/** Exported for tests; the app reads the environment through `env()`. */
export function parseEnv(source: Record<string, string | undefined>) {
  // Empty strings in .env files mean "not set".
  const raw = Object.fromEntries(
    Object.entries(source).filter(([, value]) => value !== ""),
  );
  return schema.safeParse(raw);
}

export function env(): Env {
  if (!cached) {
    const parsed = parseEnv(process.env);
    if (!parsed.success) {
      const missing = parsed.error.issues
        .map((issue) => issue.path.join("."))
        .join(", ");
      throw new Error(`Invalid or missing environment variables: ${missing}`);
    }
    cached = parsed.data;
  }
  return cached;
}
