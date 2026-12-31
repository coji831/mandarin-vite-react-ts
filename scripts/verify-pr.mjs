#!/usr/bin/env node
/**
 * verify-pr.mjs - everything the pull request and the epic close will run, in one command.
 * Cheapest first; every step runs, and the summary lists what failed.
 *
 *   npm run verify:pr                  all of it
 *   npm run verify:pr -- --fast        without the full tests, database tests and screen check
 *
 * Keep this list equal to `.github/workflows/ci.yml`. The database tests need TEST_DATABASE_URL
 * (`npm run db:local`); the screen check needs Playwright's Chromium.
 */
import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const fast = process.argv.includes("--fast");

const steps = [
  ["format", "node scripts/check-format-changed.mjs --base origin/main"],
  ["commit messages", "node scripts/check-commit-message.mjs --range origin/main..HEAD"],
  ["check gates", "npm run check"],
  ["lint", "npm run lint"],
  ["css lint", "npm run lint:css --workspace=@mandarin/frontend"],
  ["typecheck", "npm run typecheck"],
  ["build", "npm run build"],
  ...(fast
    ? []
    : [
        ["parity", "npm run test:parity"],
        ["tests", "npm run test:full"],
        ["database tests", "npm run test:integration --workspace=@mandarin/backend -- --run"],
        ["screen check", "npm run e2e:screens --workspace=@mandarin/frontend"],
      ]),
];

const results = steps.map(([name, command]) => {
  console.log(`\n=== ${name}: ${command}`);
  const started = Date.now();
  const done = spawnSync(command, { cwd: ROOT, shell: true, stdio: "inherit" });
  return { name, ok: done.status === 0, seconds: Math.round((Date.now() - started) / 1000) };
});

console.log("");
for (const { name, ok, seconds } of results) {
  console.log(`${ok ? "pass" : "FAIL"}  ${name.padEnd(16)} ${seconds}s`);
}
process.exit(results.every((result) => result.ok) ? 0 : 1);
