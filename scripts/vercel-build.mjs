// Vercel runs this instead of `npm run build` (the `vercel-build` script).
// A production deploy applies pending database migrations first, so new code
// never goes live against an old schema; if a migration fails, the deploy
// fails and the previous version keeps serving. Preview deploys only build.
import { execSync } from "node:child_process";

const run = (command) => execSync(command, { stdio: "inherit" });

if (process.env.VERCEL_ENV === "production") {
  run("npx drizzle-kit migrate");
}
run("npx next build");
