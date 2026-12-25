#!/usr/bin/env node
/**
 * @file scripts/check-env-template.mjs
 * @description `.env.example` is the source of truth for environment variable names. Fails when tracked
 *   code reads a variable the template does not list, or the template lists one that no code reads.
 *   `missing` looks at product code; `unused` accepts a mention in any tracked code, tests included.
 *   A commented line (`# NAME=`) counts as listed. It reads names only, and never opens `.env.local`.
 */
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

const TEMPLATE = ".env.example";

/** Set by a tool, the runtime, the image or a parent script, so never written in an env file. */
const NOT_USER_SET = new Set([
  "DEV", // Vite
  "VITEST", // Vitest
  "LOAD_ROOT_ENV", // set by the integration test config
  "WEB_DIST_DIR", // set by the Dockerfile
  "USER_EMAIL", // one-off script argument
]);

const READS = [
  /(?:process\.env|import\.meta\.env)(?:\.|\[["'])([A-Z][A-Z0-9_]+)/g,
  /\benv\(\s*["']([A-Z][A-Z0-9_]+)["']/g, // prisma.config.ts
  /\benv\.([A-Z][A-Z0-9_]{2,})/g, // an injected `env` object
  /\bjsonEnv\(\s*["']([A-Z][A-Z0-9_]+)["']/g, // shared/config
  /_authToken=\$\{([A-Z][A-Z0-9_]+)\}/g, // .npmrc
];

const files = execFileSync("git", ["ls-files", "apps", "packages", "scripts"], { encoding: "utf8" })
  .split("\n")
  .filter((f) => /\.(ts|tsx|js|mjs|cjs)$/.test(f))
  .filter((f) => !/__tests__|\.test\.|\/tests\/|\/archive\//.test(f))
  .filter((f) => f !== "scripts/check-env-template.mjs")
  .concat(".npmrc"); // npm expands its variable at install time

const readBy = new Map();
for (const file of files) {
  let text;
  try {
    text = readFileSync(file, "utf8");
  } catch {
    continue; // deleted but still indexed
  }
  for (const pattern of READS) {
    for (const [, name] of text.matchAll(pattern)) {
      if (!readBy.has(name)) readBy.set(name, file);
    }
  }
}

const listed = new Set(
  [...readFileSync(TEMPLATE, "utf8").matchAll(/^(?:#\s*)?([A-Z][A-Z0-9_]+)=/gm)].map((m) => m[1]),
);

const missing = [...readBy.keys()].filter((n) => !listed.has(n) && !NOT_USER_SET.has(n)).sort();
/** Every tracked code and workflow file, for the "does anything still use this name" question. */
const everything = execFileSync("git", ["ls-files", "apps", "packages", "scripts", "tools"], {
  encoding: "utf8",
})
  .split("\n")
  .filter((f) => /\.(ts|tsx|js|mjs|cjs)$/.test(f) && f !== "scripts/check-env-template.mjs")
  .map((f) => {
    try {
      return readFileSync(f, "utf8");
    } catch {
      return "";
    }
  })
  .concat(readFileSync(".npmrc", "utf8"))
  .join("\n");
const unused = [...listed].filter((n) => !new RegExp(`\\b${n}\\b`).test(everything)).sort();

console.log(
  `env template: ${files.length} files, ${readBy.size} names read, ${listed.size} listed, ` +
    `${missing.length} missing, ${unused.length} unused`,
);
for (const name of missing)
  console.log(`  missing from ${TEMPLATE}: ${name} (${readBy.get(name)})`);
for (const name of unused) console.log(`  in ${TEMPLATE} but no code reads it: ${name}`);
process.exit(missing.length + unused.length > 0 ? 1 : 0);
