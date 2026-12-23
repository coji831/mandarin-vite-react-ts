/**
 * @file apps/backend/scripts/database/seed-dev.mjs
 * @description The local dev seed (`npm run db:seed`). Runs `prisma db seed` with NODE_ENV set to
 *   "development" unless the caller already set NODE_ENV. The seed's fixture gate is default-deny
 *   (prisma/fixture-user-gate.ts): an unset NODE_ENV skips the fixture users and the LIVE release-flag
 *   rows, so the dev seed must name its environment explicitly. Production is never reached through this
 *   script; it targets whatever DATABASE_URL the Prisma CLI resolves for the local checkout.
 */
import { spawnSync } from "node:child_process";

const result = spawnSync("prisma db seed", {
  stdio: "inherit",
  shell: true,
  env: { ...process.env, NODE_ENV: process.env.NODE_ENV ?? "development" },
});

if (result.error) {
  console.error("Failed to run dev seed", result.error.message);
  process.exit(1);
}
process.exit(result.status ?? 1);
