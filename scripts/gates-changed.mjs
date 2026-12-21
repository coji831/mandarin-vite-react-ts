#!/usr/bin/env node

/**
 * gates-changed.mjs — run only the gates a change can actually break.
 *
 * WHY THIS EXISTS
 *   The measured cost of this repo's gate set is not one slow gate, it is that every edit runs the
 *   same 18 gates over the whole tree. A docs sentence pays for `check:design-parity`; a CSS token
 *   edit pays for `validate:chengyu-content`. The frequency is the tax, and the scope is why the
 *   frequency is expensive.
 *
 *   This maps the files that changed onto the gates those files can affect, then hands the result to
 *   `run-gate-set.mjs` (one npm invocation, each gate's own exit code). It decides WHICH gates run,
 *   never what a gate asserts.
 *
 * FAIL OPEN, ALWAYS
 *   - an unreadable git state, an unresolvable base, or an empty change set → every gate runs;
 *   - a dependency manifest, a tsconfig, a build/test config → every gate runs;
 *   - any path no rule claims → every gate runs, and the path is named.
 *   A selector that guesses narrow on unknown input is the failure mode this exists to avoid.
 *
 * Usage:
 *   npm run gates:changed                    # changed vs HEAD (staged + unstaged + untracked)
 *   npm run gates:changed -- --base origin/main
 *   npm run gates:changed -- --dry-run       # print the decision, run nothing
 *   npm run gates:changed -- --list          # print the gate list only
 *
 * Exit codes: 0 = every selected gate passed · 1 = at least one failed (named) · 2 = usage error.
 */

import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const dryRun = args.includes("--dry-run");
const listOnly = args.includes("--list");
const baseIdx = args.indexOf("--base");
const base = baseIdx >= 0 ? args[baseIdx + 1] : "HEAD";

if (baseIdx >= 0 && !base) {
  console.error("gates:changed: --base needs a revision.");
  process.exit(2);
}

/** Every gate this selector may choose. Kept as data so a new gate is one line, not a new branch. */
const ALWAYS = [
  "format:check:changed",
  // a commit-message check reads git history, not the changed files
  "check:commit-message",
];

const CLASSES = [
  {
    name: "docs",
    why: "a markdown edit can only break link and map truth",
    match: (f) => f.startsWith("docs/") || f.endsWith(".md"),
    gates: ["check:doc-links", "check:system-map"],
  },
  {
    name: "design",
    why: "the design truth and its token mirror moved",
    match: (f) =>
      f === "DESIGN.md" ||
      f.endsWith("globals.css") ||
      f.endsWith("components.css") ||
      f.endsWith("animations.css") ||
      f.startsWith("tools/design-"),
    gates: [
      "design:lint",
      "check:design-parity",
      "check:spine-parity",
      "check:class-catalog",
      "check:closure",
    ],
  },
  {
    name: "rule-surface",
    why: "the rule surface has its own byte ratchet and a parity gate over it",
    match: (f) => f.startsWith(".github/") || f.startsWith(".claude/") || f.startsWith(".solar/"),
    gates: ["check:load", "check:solar-parity"],
  },
  {
    name: "content",
    why: "seed content: the three authoring-time validators are its only gate",
    match: (f) => f.startsWith("content/"),
    gates: ["validate:radical-content", "validate:grammar-content", "validate:chengyu-content"],
  },
  {
    name: "frontend",
    why: "frontend code: lint, its three ledgers, modules, and its own tests",
    match: (f) => f.startsWith("apps/frontend/"),
    gates: [
      "lint",
      "check:registry-stories",
      "check:page-inventory",
      "check:module-boundaries",
      "check:closure",
      // `build` IS the frontend type-check (tsc -b); without it a type error in a test file
      // passed every local gate and was caught by CI instead — measured 2026-12-12.
      "build",
      "test:changed:frontend",
    ],
  },
  {
    name: "backend",
    why: "backend code: lint, TS graph, module boundaries, its own tests",
    match: (f) => f.startsWith("apps/backend/") || f.includes(".prisma"),
    gates: ["lint", "typecheck", "check:module-boundaries", "test:changed:backend"],
  },
  {
    name: "gate-tooling",
    why: "gate scripts: prettier's parse is their only check; lint is workspace-scoped and skips them",
    match: (f) => f.startsWith("scripts/") || f.startsWith("tools/"),
    gates: [],
  },
  {
    name: "packages",
    why: "a shared package rebuilds every consumer",
    match: (f) => f.startsWith("packages/"),
    gates: ["lint", "build", "test:full", "test:parity"],
  },
];

/** A change here can invalidate any gate's answer, so nothing is narrowed. */
const FAIL_OPEN = [
  /^package\.json$/,
  /^package-lock\.json$/,
  /(^|\/)tsconfig[^/]*\.json$/,
  /(^|\/)(vite|vitest|eslint|prettier)[^/]*\.(ts|js|mjs|cjs|json)$/,
];

/**
 * Scripts whose names start like a gate but cannot be run bare, or are expected red. Sweeping them
 * into a fail-open run would make every such run fail for reasons that are not the change's fault —
 * the exact noise this selector exists to remove. Named, never silently dropped.
 */
const KNOWN_UNRUNNABLE = {
  "check:token-values": "requires --before <rev>; exit 2 is a usage error",
};

function git(argv) {
  return spawnSync("git", argv, { cwd: ROOT, encoding: "utf8" });
}

function changedFiles() {
  const tracked = git(["diff", "--name-only", "--diff-filter=ACMR", base]);
  if (tracked.status !== 0) return { error: `git diff against "${base}" failed` };
  const untracked = git(["ls-files", "--others", "--exclude-standard"]);
  const lines = `${tracked.stdout}\n${untracked.stdout ?? ""}`
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);
  return { files: [...new Set(lines)] };
}

function allGates() {
  const scripts =
    JSON.parse(fs.readFileSync(path.join(ROOT, "package.json"), "utf8")).scripts ?? {};
  return Object.keys(scripts).filter(
    (n) =>
      (n.startsWith("check:") ||
        n.startsWith("design:") ||
        n.startsWith("validate:") ||
        n === "lint" ||
        n === "typecheck" ||
        n === "build" ||
        n === "test:full") &&
      !(n in KNOWN_UNRUNNABLE),
  );
}

/**
 * The files to classify. `--files` exists so the classifier can be tested without manufacturing a
 * git state, and so CI can pass a list it already computed.
 */
const filesIdx = args.indexOf("--files");
const found =
  filesIdx >= 0
    ? {
        files: (args[filesIdx + 1] ?? "")
          .split(",")
          .map((f) => f.trim())
          .filter(Boolean),
      }
    : changedFiles();

function decide() {
  const open = found.files.filter((f) => FAIL_OPEN.some((re) => re.test(f)));
  if (open.length) {
    console.log(`gates:changed: dependency or build config changed (${open.join(", ")})`);
    console.log("              — running every gate (fail open)");
    return { gates: allGates(), reasons: [`fail open: ${open.join(", ")}`] };
  }

  const wanted = new Set(ALWAYS);
  const reasons = [];
  const unclaimed = [];
  for (const f of found.files) {
    const hit = CLASSES.filter((c) => c.match(f));
    if (hit.length === 0) {
      unclaimed.push(f);
      continue;
    }
    for (const c of hit) {
      if (!reasons.some((r) => r.name === c.name)) reasons.push(c);
      c.gates.forEach((g) => wanted.add(g));
    }
  }
  if (unclaimed.length) {
    console.log(
      `gates:changed: no rule claims ${unclaimed.join(", ")} — running every gate (fail open)`,
    );
    return { gates: allGates(), reasons: [`fail open: ${unclaimed.join(", ")}`] };
  }
  console.log(`gates:changed: ${found.files.length} file(s) vs ${base}`);
  for (const c of reasons) console.log(`  ${c.name.padEnd(13)} ${c.why}`);
  return { gates: [...wanted], reasons: reasons.map((r) => r.name) };
}

const decision =
  found.error || found.files.length === 0
    ? (console.log(
        `gates:changed: ${found.error ?? "nothing changed"} — running every gate (fail open)`,
      ),
      { gates: allGates() })
    : decide();

const unique = [...new Set(decision.gates)].sort();
console.log(`\n  ${unique.length} gate(s) selected:`);
for (const g of unique) console.log(`    ${g}`);
if (decision.gates.length === allGates().length) {
  console.log("\n  not run, because they cannot be run bare:");
  for (const [g, why] of Object.entries(KNOWN_UNRUNNABLE)) console.log(`    ${g} — ${why}`);
}

if (dryRun || listOnly) process.exit(0);

const run = spawnSync(process.execPath, [path.join("scripts", "run-gate-set.mjs"), ...unique], {
  cwd: ROOT,
  stdio: "inherit",
});
process.exit(run.status ?? 1);
