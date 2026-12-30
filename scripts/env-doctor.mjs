#!/usr/bin/env node
/**
 * env-doctor.mjs - what a command run now would use. Prints names, hosts and versions, never a
 * secret: of a URL only the host, port and database.
 *
 *   npm run env:doctor
 */
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { parseEnv } from "node:util";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

// Same order as the loaders: the shell first, then .env.db.local, then .env.local.
const sources = [["shell", process.env]];
for (const name of [".env.db.local", ".env.local"]) {
  const file = path.join(ROOT, name);
  if (fs.existsSync(file)) sources.push([name, parseEnv(fs.readFileSync(file, "utf8"))]);
}

function target(key) {
  const found = sources.find(([, values]) => values[key]);
  if (!found) return "not set";
  const [source, values] = found;
  if (!URL.canParse(values[key])) return `unreadable value (from ${source})`;
  const { hostname, port, pathname } = new URL(values[key]);
  const local = ["localhost", "127.0.0.1", "[::1]"].includes(hostname);
  return `${local ? "LOCAL" : "SHARED/REMOTE"} ${hostname}${port ? `:${port}` : ""}${pathname.replace(/\/$/, "")} (from ${source})`;
}

const docker = spawnSync("docker info --format {{.ServerVersion}}", {
  shell: true,
  encoding: "utf8",
});
console.log(`Node:               ${process.version} (CI and production use 24)`);
console.log(`Docker:             ${docker.status === 0 ? "running" : "NOT running"}`);
console.log(`DATABASE_URL:       ${target("DATABASE_URL")}`);
console.log(`TEST_DATABASE_URL:  ${target("TEST_DATABASE_URL")}`);
console.log(`REDIS_URL:          ${target("REDIS_URL")}`);
console.log(
  "Deployed:           one container on Railway, released by `railway up` on the owner's yes;",
);
console.log("                    a merge deploys nothing (docs/guides/operations/deployment.md).");
