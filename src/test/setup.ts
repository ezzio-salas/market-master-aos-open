import { randomBytes } from "node:crypto";

// Values for `env()`. Nothing here is a real secret.
Object.assign(process.env, {
  DATABASE_URL: "postgres://unused-in-tests",
  SESSION_SECRET: "test-session-secret-at-least-32-chars",
  TOKEN_ENCRYPTION_KEY: randomBytes(32).toString("base64"),
  CRON_SECRET: "test-cron-secret",
  AUTH0_SECRET: "test-auth0-secret-at-least-32-chars",
  AUTH0_DOMAIN: "tenant.example.auth0.com",
  AUTH0_CLIENT_ID: "test-client-id",
  AUTH0_CLIENT_SECRET: "test-client-secret",
  AUTH0_ORGANIZATION: "org_test",
});
