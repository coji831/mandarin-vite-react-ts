#!/usr/bin/env node
/**
 * check-script-callers.mjs - every npm script is run or documented somewhere, so none lingers unused.
 * A script that is neither is listed in `.github/script-allowlist.json` until someone keeps or removes it.
 */
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

const PACKAGES = ["package.json", "apps/backend/package.json", "apps/frontend/package.json"];
const NPM_BUILT_IN = /^(pre|post)|^(start|test|prepare)$/;
const ALLOWED = JSON.parse(readFileSync(".github/script-allowlist.json", "utf8")).scripts;

const tracked = execFileSync("git", ["ls-files"], { encoding: "utf8" })
  .split("\n")
  .filter((file) => /\.(md|json|mjs|js|ts|ya?ml|toml)$|Dockerfile$|^\.githooks\//.test(file))
  .filter(
    (file) =>
      !/package(-lock)?\.json$|^docs\/(epics|archive|issue-implementation|business-requirements)\//.test(
        file,
      ),
  )
  .filter((file) => !/^(CHANGELOG|verification-artifacts)|script-allowlist\.json$/.test(file));
const texts = tracked.map((file) => readFileSync(file, "utf8"));

const unused = [];
const stale = new Set(ALLOWED);
for (const file of PACKAGES) {
  const { scripts } = JSON.parse(readFileSync(file, "utf8"));
  for (const name of Object.keys(scripts)) {
    if (NPM_BUILT_IN.test(name)) continue;
    const word = new RegExp(`(run |\\b)${name.replace(/[.*+?^$()|[\]\\]/g, "\\$&")}(?![\\w:-])`);
    const run = new RegExp(`run (--silent )?${name}(?![\\w:-])`);
    // A plain word such as `dev` counts only as `npm run dev`; a name with `:` or `-` is unmistakable.
    const pattern = /[:-]/.test(name) ? word : run;
    const others = Object.entries(scripts).filter(([other]) => other !== name);
    const named =
      others.some(([, command]) => pattern.test(command)) || texts.some((t) => pattern.test(t));
    const key = `${file}:${name}`;
    if (named) continue;
    if (ALLOWED.includes(key)) stale.delete(key);
    else unused.push(key);
  }
}

for (const key of unused) console.log(`  unused: ${key}`);
for (const key of stale) console.log(`  allowlisted but now used or gone: ${key}`);
console.log(
  `script callers: ${unused.length} unused, ${stale.size} stale, ${ALLOWED.length} allowlisted`,
);
process.exit(unused.length || stale.size ? 1 : 0);
