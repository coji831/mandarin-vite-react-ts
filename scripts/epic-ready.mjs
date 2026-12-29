#!/usr/bin/env node

/**
 * epic-ready.mjs - can this epic start? (closure contract clause 9, docs/planning/README.md)
 *
 * WHY THIS EXISTS
 *   Every epic's dependencies are lower-numbered ("a dependency sits behind the epic"), so the number
 *   is the build order, and an epic starts only when every dependency is closed. Two checks, one
 *   command: a dependency ahead of the epic, or a dependency that is not `completed`, is a finding.
 *
 * WHAT IT DOES
 *   reads docs/planning/epics/epic-NN.md front-matter:
 *     epic-status   planned | in-progress | completed | completed-with-gaps | deferred
 *     dependencies  [29, 30]   (the machine-readable mirror of the Dependencies: line)
 *
 * Usage:
 *   node scripts/epic-ready.mjs --epic 31   one epic: status, each dependency's status, READY / BLOCKED
 *   node scripts/epic-ready.mjs             the sequence 29-48: status and readiness of each epic
 *
 * Exit codes: 0 = ready (or the listing printed) · 1 = blocked or a behind-rule violation · 2 = usage/IO.
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const EPICS = path.join(ROOT, "docs/planning/epics");
// A close with owner-accepted gaps is still a close: its gaps are recorded in the epic's own pack.
const CLOSED = new Set(["completed", "completed-with-gaps"]);

const USAGE = `Usage:
  node scripts/epic-ready.mjs --epic 31
  node scripts/epic-ready.mjs`;

function readEpic(n) {
  const file = path.join(EPICS, `epic-${n}.md`);
  if (!fs.existsSync(file)) return null;
  const text = fs.readFileSync(file, "utf8");
  const fm = text.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  const block = fm ? fm[1] : "";
  const status = (block.match(/^epic-status:\s*([^\s#]+)/m) || [])[1] || "unknown";
  const raw = (block.match(/^dependencies:\s*\[([^\]]*)\]/m) || [])[1];
  const deps =
    raw === undefined
      ? null
      : raw
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean)
          .map(Number);
  const title = (text.match(/^# ([^\r\n]+)/m) || [])[1] || "";
  return { n, status, deps, title };
}

function analyse(n) {
  const e = readEpic(n);
  if (!e) return { n, error: `epic-${n}.md not found` };
  const problems = [];
  if (e.deps === null) problems.push("no `dependencies:` field in the front-matter");
  for (const d of e.deps || []) {
    if (d >= n) problems.push(`dependency ${d} is not behind the epic (clause 9)`);
    const de = readEpic(d);
    if (!de) problems.push(`dependency ${d} has no epic file`);
    else if (!CLOSED.has(de.status)) problems.push(`dependency ${d} is ${de.status}, not closed`);
  }
  const depStatus = (e.deps || []).map((d) => `${d} (${(readEpic(d) || {}).status || "missing"})`);
  return { ...e, depStatus, problems };
}

function row(n) {
  const e = analyse(n);
  if (e.error) return `${n}  ERROR  ${e.error}`;
  const mark = CLOSED.has(e.status)
    ? "done"
    : e.status === "in-progress"
      ? "in progress"
      : e.status === "deferred"
        ? "deferred"
        : e.problems.length
          ? `BLOCKED: ${e.problems[0]}`
          : "ready";
  return `${String(n).padStart(2)}  ${e.status.padEnd(11)}  ${mark.padEnd(48)}  ${e.title}`;
}

const args = process.argv.slice(2);
let target = null;
for (let i = 0; i < args.length; i++) {
  const a = args[i];
  if (a === "--help" || a === "-h") {
    console.log(USAGE);
    process.exit(0);
  } else if (a === "--epic") {
    target = Number(args[++i]);
  } else if (/^\d+$/.test(a)) {
    target = Number(a);
  } else {
    console.error(`unknown argument: ${a}\n${USAGE}`);
    process.exit(2);
  }
}

if (target === null) {
  const rows = [];
  let next = null;
  for (let n = 29; n <= 48; n++) {
    rows.push(row(n));
    if (!next) {
      const e = analyse(n);
      if (!e.error && e.status === "planned" && e.problems.length === 0) next = n;
    }
  }
  console.log(rows.join("\n"));
  console.log("\nclause 9: a dependency sits behind the epic and must be closed before it starts.");
  console.log(next ? `START HERE: epic ${next}` : "nothing is ready to start");
  process.exit(0);
}

const e = analyse(target);
if (e.error) {
  console.error(e.error);
  process.exit(2);
}
console.log(e.title);
console.log(`  epic-status:  ${e.status}`);
console.log(`  dependencies: ${e.depStatus.length ? e.depStatus.join(", ") : "(none)"}`);
if (e.status !== "planned") {
  console.log(`  · epic-status is ${e.status} — nothing to start.`);
  process.exit(0);
}
if (e.problems.length) {
  for (const p of e.problems) console.log(`  ✗ ${p}`);
  console.log("  BLOCKED — do not plan this epic, do not cut a branch.");
  process.exit(1);
}
console.log("  ✓ READY — every dependency is closed.");
process.exit(0);
