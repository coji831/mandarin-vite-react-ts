#!/usr/bin/env node

/**
 * test-changed.mjs — run the tests a change can affect, and PROVE it selected something.
 *
 * WHY THIS EXISTS
 *   `vitest run --changed` returns exit 0 when it selects zero files, so a broken git lookup, a
 *   deleted file that only `import.meta.glob` referenced (vitest#12022), or a CSS `@import` edit
 *   (vitest#12120) reads as a green run over nothing. Measured on this tree 2026-12-12: a clean
 *   checkout exits 0 with no "Test Files" line at all.
 *
 *   So this wraps it with the fallback Microsoft's TIA documents and this repo's own rule demands:
 *   if there WERE changes but zero test files were selected, run the full suite instead and say why.
 *   Fail open, never fail silent.
 *
 * Usage:
 *   node scripts/test-changed.mjs apps/frontend --project=!storybook
 *   node scripts/test-changed.mjs apps/backend
 *   node scripts/test-changed.mjs apps/backend --base=origin/main   # committed work too
 *
 * Exit codes: 0 = the selected (or fallback) suite passed · 1 = it failed · 2 = usage/unreadable.
 */

import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const argv = process.argv.slice(2);
const workspace = argv[0];
const base = argv.find((arg) => arg.startsWith("--base="))?.slice("--base=".length) ?? "HEAD";
const extra = argv.slice(1).filter((arg) => !arg.startsWith("--base="));

if (!workspace || workspace.startsWith("-")) {
  console.error("test-changed: name a workspace directory, e.g. apps/frontend");
  process.exit(2);
}

const cwd = path.join(ROOT, workspace);
if (!fs.existsSync(path.join(cwd, "package.json"))) {
  console.error(`test-changed: ${workspace} has no package.json`);
  process.exit(2);
}

function git(args) {
  return spawnSync("git", args, { cwd: ROOT, encoding: "utf8" });
}

/** Files this workspace owns that differ from the base, including untracked ones. */
function changed() {
  const tracked = git(["diff", "--name-only", "--diff-filter=ACMR", base, "--", workspace]);
  const other = git(["ls-files", "--others", "--exclude-standard", "--", workspace]);
  if (tracked.status !== 0) return { error: true };
  return {
    files: `${tracked.stdout}\n${other.stdout ?? ""}`
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean),
  };
}

function runVitest(changedOnly) {
  const args = ["vitest", "run", ...(changedOnly ? ["--changed", base] : []), ...extra];
  const run = spawnSync("npx", args, {
    cwd,
    encoding: "utf8",
    shell: process.platform === "win32",
  });
  return {
    exit: run.status ?? 1,
    output: `${run.stdout ?? ""}${run.stderr ?? ""}`,
  };
}

/** "Test Files  168 passed (168)" → 168; absent → 0. */
function filesRun(output) {
  const m = output.match(/Test Files\s+(\d+)\s+(?:passed|failed)/);
  return m ? Number(m[1]) : 0;
}

const change = changed();
if (change.error) {
  console.log("test-changed: git could not report changes — running the full suite (fail open)");
  const full = runVitest(false);
  process.stdout.write(full.output);
  process.exit(full.exit);
}

if (change.files.length === 0) {
  console.log(`test-changed: nothing changed in ${workspace} — no tests to run`);
  process.exit(0);
}

// Markdown and the Playwright walks are in no vitest project, so they select nothing and would fall
// through to the full suite below. CSS stays in: an `@import` edit can change a test (vitest#12120).
if (change.files.every((file) => /\.md$|\/e2e\//.test(file))) {
  console.log(`test-changed: only docs or e2e files changed in ${workspace} — no tests to run`);
  process.exit(0);
}

console.log(
  `test-changed: ${change.files.length} file(s) changed in ${workspace} — running affected tests`,
);
const scoped = runVitest(true);
process.stdout.write(scoped.output);

const ran = filesRun(scoped.output);
if (scoped.exit !== 0) {
  console.log(`\ntest-changed: affected tests FAILED (${ran} file(s))`);
  process.exit(1);
}
if (ran === 0) {
  console.log(
    "\ntest-changed: affected selection ran ZERO test files although files changed — " +
      "running the full suite instead (fail open; see vitest#12120 / #12022)",
  );
  const full = runVitest(false);
  process.stdout.write(full.output);
  process.exit(full.exit);
}

console.log(`\ntest-changed: ${ran} file(s) passed, scoped to the change`);
process.exit(0);
