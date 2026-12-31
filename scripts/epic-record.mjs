#!/usr/bin/env node
/**
 * epic-record.mjs - the part of an epic's record that git and CI already know.
 *
 *   npm run epic:record -- 54
 *
 * Prints, per story file: its status and the commits that changed it, then the latest CI result of the
 * checked-out commit (needs `gh`). Paste it at close instead of writing commit ids by hand.
 */
import { execFileSync, spawnSync } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";

const epic = process.argv[2];
if (!/^\d+$/.test(epic ?? "")) {
  console.error("Usage: npm run epic:record -- <epic number>");
  process.exit(2);
}
const dir = `docs/epics/epic-${epic}`;
const git = (...args) => execFileSync("git", args, { encoding: "utf8" }).trim();

console.log("| Story | Status | Commits |\n| --- | --- | --- |");
for (const file of readdirSync(dir)
  .filter((name) => name.startsWith("story-"))
  .sort()) {
  const status = /\*\*Status:\*\*\s*(.+)/.exec(readFileSync(`${dir}/${file}`, "utf8"))?.[1] ?? "?";
  const commits = git("log", "--reverse", "--format=%h", "--", `${dir}/${file}`).split("\n");
  console.log(`| ${file.replace(/\.md$/, "")} | ${status.trim()} | ${commits.join(" ")} |`);
}

const head = git("rev-parse", "HEAD");
const ci = spawnSync("gh", ["run", "list", "--commit", head, "--json", "name,conclusion"], {
  encoding: "utf8",
});
const runs = ci.status === 0 ? JSON.parse(ci.stdout) : [];
const result = runs.map((run) => `${run.name}: ${run.conclusion || "running"}`).join(", ");
console.log(`\nCI for ${head.slice(0, 8)}: ${result || "no run found"}`);
