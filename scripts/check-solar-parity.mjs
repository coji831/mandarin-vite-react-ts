#!/usr/bin/env node

/**
 * check-solar-parity.mjs - can a governed run actually execute every gate the workflow declares?
 *
 * WHY THIS EXISTS
 *   `.solar/commands.json` is the closed set of commands a governed run may execute. It drifted from
 *   the gate table: it declared 22 commands and could not run seven of the repo's own gates, so a
 *   governed run could report a pass it had no way to take. Nothing noticed, because the gate table
 *   and the solar manifest were never compared. This compares them.
 *
 * WHAT IT CHECKS
 *   The gate tables are the INPUT. Script names are never hardcoded here: every `npm run <script>`
 *   inside a `| <number> | ... |` row of the gate skill (`GATE_TABLES` in
 *   `scripts/lib/gate-table.mjs` names `quality-gates`) is a gate, so a gate added to a table is a
 *   finding on the next run.
 *   A. the gate resolves: the script exists at the root, or in the workspace its `--workspace=` names.
 *   B. solar can run it: some `.solar/commands.json` entry's argv carries the same `run <script>`
 *      pair. `--silent` may precede it. When the script exists only inside a workspace, that entry
 *      must carry the same `--workspace=`, or the command cannot succeed at runtime.
 *   C. solar invents nothing: every solar entry that runs an npm script names a script that exists.
 *   D. agent parity: every registry agent has `.claude/agents/<key>.md`, and every agent file
 *      on disk is either a registry agent or a declared runtime agent (`.solar/config.json`).
 *
 * Usage:
 *   node scripts/check-solar-parity.mjs
 *
 * Exit codes: 0 = every gate is executable by a governed run, 1 = at least one finding.
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { GATE_TABLES, gateCommands, readGateTable } from "./lib/gate-table.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const readJson = (rel) => JSON.parse(fs.readFileSync(path.join(ROOT, rel), "utf8"));
const has = (obj, key) => Object.prototype.hasOwnProperty.call(obj ?? {}, key);
const pad = (v, w) => String(v) + " ".repeat(Math.max(0, w - String(v).length));

const rootPkg = readJson("package.json");
const rootScripts = rootPkg.scripts ?? {};
const solar = readJson(".solar/commands.json");
const config = readJson(".solar/config.json");
const registry = readJson(".solar/registry.json");

/** workspace package name -> its scripts, discovered through the root manifest, not a path list. */
const workspaceScripts = new Map();
for (const pattern of rootPkg.workspaces ?? []) {
  const base = path.join(ROOT, pattern.replace(/\/\*$/, ""));
  if (!fs.existsSync(base)) continue;
  for (const entry of fs.readdirSync(base, { withFileTypes: true })) {
    const manifest = path.join(base, entry.name, "package.json");
    if (!entry.isDirectory() || !fs.existsSync(manifest)) continue;
    const pkg = JSON.parse(fs.readFileSync(manifest, "utf8"));
    if (pkg.name) workspaceScripts.set(pkg.name, pkg.scripts ?? {});
  }
}
const scriptAnywhere = (s) =>
  has(rootScripts, s) || [...workspaceScripts.values()].some((ws) => has(ws, s));

/** The scripts an argv runs: the token after each `run`, which a leading `--silent` never disturbs. */
const runTargets = (argv) =>
  argv.flatMap((t, i) =>
    t === "run" && argv[i + 1] && !argv[i + 1].startsWith("-") ? [argv[i + 1]] : [],
  );

/** Every gate command the table declares, flat and in table order. */
const gates = gateCommands(readGateTable(ROOT));

const resolves = (g) =>
  g.workspace ? has(workspaceScripts.get(g.workspace), g.script) : has(rootScripts, g.script);

/** The solar key that runs this gate, or null. Judged by argv, never by the key's own name. */
function solarRunner(g) {
  for (const [key, command] of Object.entries(solar)) {
    const argv = command.argv ?? [];
    if (!runTargets(argv).includes(g.script)) continue;
    const needsWorkspace = g.workspace && !has(rootScripts, g.script);
    if (needsWorkspace && !argv.includes(`--workspace=${g.workspace}`)) continue;
    return key;
  }
  return null;
}
const rows = gates.map((g) => ({ ...g, ok: resolves(g), runner: solarRunner(g) }));

const invented = Object.entries(solar)
  .map(([key, c]) => ({ key, missing: runTargets(c.argv ?? []).filter((s) => !scriptAnywhere(s)) }))
  .filter((e) => e.missing.length);

const onDisk = fs
  .readdirSync(path.join(ROOT, ".claude", "agents"))
  .filter((f) => f.endsWith(".md"))
  .map((f) => f.replace(/\.md$/, ""));
const workers = Object.entries(registry)
  .filter(([, v]) => v && typeof v === "object" && typeof v.system === "string")
  .map(([k]) => k);
const runtime = Array.isArray(config.runtime_agents) ? config.runtime_agents : [];

// E. dispatch policy parity (A2, 2026-12-20): the registry is the source of each role's IDE dispatch
// model and effort (`ide_dispatch`; hermes via `config.runtime_dispatch`), and the governor reference
// §2a table must say the same. Only haiku and sonnet are allowed; opus and fable are refused.
const REF = "docs/guides/governance/governor-reference.md";
const ALLOWED_MODELS = new Set(["haiku", "sonnet"]);
function refDispatchTable() {
  const text = fs.readFileSync(path.join(ROOT, REF), "utf8");
  const start = text.indexOf("## 2a.");
  if (start < 0) return null;
  const rest = text.slice(start + 1);
  const section = rest.slice(0, Math.max(0, rest.search(/\n## /)) || undefined);
  const table = new Map();
  for (const line of section.split("\n")) {
    const m = /^\|\s*([a-z-]+)\s*\|[^|]*\|\s*`(\w+)`\s*\|\s*`(\w+)`\s*\|/.exec(line);
    if (m) table.set(m[1], { model: m[2], effort: m[3] });
  }
  return table;
}
const expected = new Map();
for (const [k, v] of Object.entries(registry)) {
  if (v && typeof v === "object" && v.ide_dispatch) expected.set(k, v.ide_dispatch);
}
for (const [k, v] of Object.entries(config.runtime_dispatch ?? {})) expected.set(k, v);
const refTable = refDispatchTable();
const dispatchFails = [];
if (!refTable) dispatchFails.push(`${REF} has no "## 2a." section`);
else {
  for (const [agent, want] of expected) {
    const got = refTable.get(agent);
    if (!got)
      dispatchFails.push(
        `${agent}: missing from ${REF} §2a (registry says ${want.model}/${want.effort})`,
      );
    else if (got.model !== want.model || got.effort !== want.effort)
      dispatchFails.push(
        `${agent}: ${REF} §2a says ${got.model}/${got.effort}, registry says ${want.model}/${want.effort}`,
      );
  }
  for (const agent of refTable.keys())
    if (!expected.has(agent)) dispatchFails.push(`${agent}: in ${REF} §2a but not in the registry`);
}
for (const [agent, want] of expected)
  if (!ALLOWED_MODELS.has(want.model))
    dispatchFails.push(`${agent}: model ${want.model} is not allowed (haiku or sonnet)`);

const gatesFailed = rows.filter((r) => !r.ok || !r.runner);
const agentFails = [
  ...workers.filter((k) => !onDisk.includes(k)).map((a) => `no .claude/agents/${a}.md`),
  ...onDisk
    .filter((x) => !workers.includes(x) && !runtime.includes(x))
    .map((a) => `.claude/agents/${a}.md is neither a registry worker nor a runtime agent`),
  ...runtime
    .filter((x) => !onDisk.includes(x))
    .map((a) => `runtime_agents declares "${a}" but its agent file is missing`),
];
const fails = [
  ...rows
    .filter((r) => !r.ok)
    .map((r) => `gate ${r.row} ${r.label}: no npm script named "${r.script}"`),
  ...rows
    .filter((r) => r.ok && !r.runner)
    .map((r) => `gate ${r.row} ${r.label}: no solar command runs "${r.script}"`),
  ...invented.map((e) => `solar:${e.key} runs nonexistent script(s): ${e.missing.join(", ")}`),
  ...agentFails,
  ...dispatchFails.map((f) => `dispatch policy: ${f}`),
];

const L = Math.max(...rows.map((r) => r.label.length), 5);
const S = Math.max(...rows.map((r) => `${r.script} ${r.workspace ?? ""}`.trim().length), 6);
const stats = `${rows.length} gate commands · ${Object.keys(solar).length} solar commands`;
const agents = `${workers.length} workers · ${onDisk.length} agents · ${runtime.length} runtime`;
console.log(`\n🔍 Solar parity: ${GATE_TABLES.join(" + ")}`);
console.log(`  ${stats}\n  ${agents}\n`);
for (const r of rows) {
  const cmd = `${r.script}${r.workspace ? " " + r.workspace : ""}`;
  const state = r.ok ? "resolves" : "NO SUCH SCRIPT";
  const where = r.runner ? `solar:${r.runner}` : "not in solar";
  console.log(`  ${pad(r.row, 2)} ${pad(r.label, L)}  ${pad(cmd, S)}  ${pad(state, 10)}  ${where}`);
}

console.log(`\n${"─".repeat(64)}`);
console.log(`  A+B gate coverage: ${rows.length - gatesFailed.length}/${rows.length}`);
console.log(
  `  C solar invents nothing: ${invented.length ? `${invented.length} finding(s)` : "ok"}`,
);
console.log(`  D agent parity: ${agentFails.length ? `${agentFails.length} finding(s)` : "ok"}`);
console.log(
  `  E dispatch policy (registry = §2a): ${dispatchFails.length ? `${dispatchFails.length} finding(s)` : `ok, ${expected.size} agents`}`,
);
for (const f of fails) console.log(`  ✗ ${f}`);
const verdict = fails.length
  ? `❌ ${fails.length} finding(s): a governed run cannot execute this gate set`
  : "✅ every gate resolves and is runnable by solar";
console.log(`  ${verdict}`);
console.log(`${"─".repeat(64)}\n`);
process.exit(fails.length ? 1 : 0);
