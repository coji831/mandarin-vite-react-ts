#!/usr/bin/env node
/**
 * story-check.mjs - the test layers a change needs, picked from the files it touched.
 *
 *   npm run story:check                       changes since HEAD (uncommitted)
 *   npm run story:check -- --base origin/main changes since a revision
 *   npm run story:check -- --dry              print the picks, run nothing
 *   npm run story:check -- --close            also run the layers that are due at epic close
 *
 * A story runs static checks and unit tests. Database tests and the screen check wait for epic close,
 * except when the schema or the client-server contract changed. The full suite runs at epic close
 * (`npm run verify:pr`).
 */
import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

const isCode = (file) => /\.(ts|tsx|js|mjs|prisma|sql)$/.test(file);
const isTestOnly = (file) => /\.(test|spec|stories)\.tsx?$|__tests__\/|\/tests\//.test(file);

/** Which layers these changed files need. Pure, so a replay over old commits can call it. */
export function pickLayers(files, base = "HEAD") {
  const touched = files.filter((file) => !file.endsWith(".md"));
  const any = (pattern, filter = () => true) =>
    touched.some((file) => pattern.test(file) && filter(file));
  const product = (file) => isCode(file) && !isTestOnly(file);
  const steps = [];
  const add = (name, why, command, due = "now") => steps.push({ name, why, command, due });
  // A schema, a migration, a route or a request/response shape: unit tests with fakes cannot see these.
  const contract = any(
    /^apps\/backend\/(prisma\/|src\/.*(\.controller|\.dto)\.ts$)|^packages\/shared-types\//,
    product,
  );
  const suffix = base === "HEAD" ? "" : ` -- --base=${base}`;

  if (any(/^(apps|packages|scripts)\//, isCode)) {
    add("lint", "code changed", "npm run lint");
    add("typecheck", "code changed", "npm run typecheck");
  }
  if (any(/\.css$/)) {
    add("css lint", "styles changed", "npm run lint:css --workspace=@mandarin/frontend");
  }
  if (any(/^packages\//, product)) {
    add("tests", "a shared package changed", "npm run test:full");
  } else {
    if (any(/^apps\/frontend\/(src|vite)/)) {
      add("frontend tests", "frontend files", `npm run test:changed:frontend${suffix}`);
    }
    if (any(/^apps\/backend\/(src|scripts|tests|prisma)\//)) {
      add("backend tests", "backend files", `npm run test:changed:backend${suffix}`);
    }
  }
  if (
    any(/^apps\/backend\/(prisma\/|src\/.*\/(nest|repositories)\/|tests\/integration\/)/, isCode)
  ) {
    add(
      "database tests",
      contract ? "the schema or contract changed" : "an endpoint or query changed",
      "npm run test:integration --workspace=@mandarin/backend -- --run",
      contract ? "now" : "close",
    );
  }
  if (any(/^apps\/frontend\/(src\/.*\.(tsx|css)$|e2e\/screens)/, (file) => !isTestOnly(file))) {
    add(
      "screen check",
      "a screen changed",
      "npm run e2e:screens --workspace=@mandarin/frontend",
      "close",
    );
  }
  if (any(/(^|\/)(vite\.config|tsconfig[^/]*|package)\.(ts|json)$|^Dockerfile$/)) {
    add("build", "build settings changed", "npm run build");
  }
  return steps;
}

function main() {
  const args = process.argv.slice(2);
  const at = args.indexOf("--base");
  const base = at >= 0 ? args[at + 1] : "HEAD";
  const git = (...params) => {
    const done = spawnSync("git", params, { cwd: ROOT, encoding: "utf8" });
    if (done.status !== 0) {
      console.error(`story:check: git ${params.join(" ")} failed\n${done.stderr}`);
      process.exit(2);
    }
    return done.stdout.split("\n").filter(Boolean);
  };
  const files = [
    ...git("diff", "--name-only", base),
    ...git("ls-files", "--others", "--exclude-standard"),
  ];

  const steps = pickLayers(files, base);
  console.log(`story:check: ${files.length} changed file(s) since ${base}`);
  const runNow = steps.filter((step) => step.due === "now" || args.includes("--close"));
  for (const step of steps) {
    const later = runNow.includes(step) ? "" : " (due at epic close)";
    console.log(`  ${step.name.padEnd(16)} because ${step.why}${later}`);
  }
  if (steps.length === 0) console.log("  nothing to run");
  if (args.includes("--dry")) return;

  const failed = runNow.filter((step) => {
    console.log(`\n=== ${step.name}: ${step.command}`);
    return spawnSync(step.command, { cwd: ROOT, shell: true, stdio: "inherit" }).status !== 0;
  });
  console.log(
    failed.length ? `\nFAILED: ${failed.map((s) => s.name).join(", ")}` : "\nAll passed.",
  );
  process.exit(failed.length ? 1 : 0);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) main();
