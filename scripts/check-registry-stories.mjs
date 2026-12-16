#!/usr/bin/env node

/**
 * check-registry-stories.mjs
 *
 * Machine-checkable Storybook contract for the shared component registry.
 *
 * Every shared-family component in `.github/component-registry.json` — a local
 * component (`importPath` starting with `shared/components`) or a spine
 * component (`importPath` `@coji831/spine-react`, or a `source: "spine"`
 * field) — MUST declare a `storybook` block:
 *
 *   "storybook": {
 *     "storyFile": "<repo-relative path to the .stories.tsx file>",
 *     "states": ["variant-catalog", "default", "loading", "error", "empty", "disabled", "edge"]
 *   }
 *
 * This script asserts:
 *   1. `storybook.storyFile` is a string and the file exists on disk
 *      (storyFile is repo-relative, e.g. `apps/frontend/src/shared/components/...`,
 *      resolved against the repo root).
 *   2. `storybook.states` is a non-empty array whose values are all in the
 *      allowed enum.
 *
 * Feature components (neither local shared nor spine) are skipped —
 * they are documented in their feature docs/design.md, not the registry.
 *
 * Usage:
 *   node scripts/check-registry-stories.mjs
 *
 * Exit codes:
 *   0 = all shared components PASS
 *   1 = at least one FAIL (missing storyFile, missing file, or bad states)
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

// ─── Configuration ───────────────────────────────────────────────────────────

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const REGISTRY_PATH = path.join(ROOT, ".github", "component-registry.json");

const ALLOWED_STATES = [
  "variant-catalog",
  "default",
  "loading",
  "error",
  "empty",
  "disabled",
  "edge",
  "with-description",
  "with-cta",
  "with-eyebrow",
  // Tier-0 vibrancy (Wave 3): Icon + EmptyState state catalog (ADR-010/Q8)
  "decorative",
  "with-title",
  "with-icon",
  "with-action",
  // ADR-012: PageShell's paper reading register (the surface prop)
  "reading-surface",
];

// ─── Main ────────────────────────────────────────────────────────────────────

function main() {
  if (!fs.existsSync(REGISTRY_PATH)) {
    console.error(`❌ Registry not found: ${path.relative(ROOT, REGISTRY_PATH)}`);
    process.exit(1);
  }

  const registry = JSON.parse(fs.readFileSync(REGISTRY_PATH, "utf-8"));
  const entries = Object.entries(registry.components ?? {});
  const isLocalShared = ([, c]) => String(c.importPath ?? "").startsWith("shared/components");
  const isSpine = ([, c]) => c.importPath === "@coji831/spine-react" || c.source === "spine";
  const shared = entries.filter((entry) => isLocalShared(entry) || isSpine(entry));
  const localCount = entries.filter(isLocalShared).length;
  const spineCount = entries.filter((entry) => !isLocalShared(entry) && isSpine(entry)).length;
  const feature = entries.filter((entry) => !isLocalShared(entry) && !isSpine(entry));

  console.log(`\n🔍 Registry Storybook Contract: ${path.relative(ROOT, REGISTRY_PATH)}\n`);
  console.log(
    `  Components: ${entries.length} total (${shared.length} shared family — ${localCount} local + ${spineCount} spine, ${feature.length} feature — skipped)\n`,
  );

  let failures = 0;

  for (const [name, component] of shared) {
    const problems = [];

    // 1. storybook block present
    if (!component.storybook) {
      problems.push("missing `storybook` block");
    } else {
      const { storyFile, states } = component.storybook;

      // 1a. storyFile is a string and points to a real file
      if (typeof storyFile !== "string" || storyFile.length === 0) {
        problems.push("`storybook.storyFile` missing or not a string");
      } else {
        // storyFile is repo-relative; resolve against the repo root.
        const absPath = path.resolve(ROOT, storyFile);
        if (!fs.existsSync(absPath)) {
          problems.push(`storyFile not found on disk: ${storyFile}`);
        }
      }

      // 1b. states is a non-empty array of allowed enum values
      if (!Array.isArray(states) || states.length === 0) {
        problems.push("`storybook.states` missing or empty (expected ≥1 state)");
      } else {
        const invalid = states.filter((s) => !ALLOWED_STATES.includes(s));
        if (invalid.length > 0) {
          problems.push(
            `invalid state(s): ${invalid.join(", ")} (allowed: ${ALLOWED_STATES.join(", ")})`,
          );
        }

        // 1c. every declared state exists as an export in that file.
        //     Before 2026-12-13 this gate only checked that the FILE existed, so an
        //     empty story or one renamed export satisfied it: it printed the state
        //     list it had never looked for. `variant-catalog` -> `VariantCatalog`,
        //     `with-icon` -> `WithIcon`.
        if (typeof storyFile === "string" && storyFile.length > 0) {
          const absPath = path.resolve(ROOT, storyFile);
          if (fs.existsSync(absPath)) {
            const source = fs.readFileSync(absPath, "utf-8");
            const exported = new Set(
              [...source.matchAll(/^\s*export\s+const\s+([A-Za-z0-9_]+)\s*:/gm)].map((m) => m[1]),
            );
            for (const state of states) {
              if (invalid.includes(state)) continue;
              const expected = state
                .split("-")
                .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
                .join("");
              if (!exported.has(expected)) {
                problems.push(
                  `state "${state}" has no export "${expected}" in the story file` +
                    (exported.size
                      ? ` (found: ${[...exported].join(", ")})`
                      : " (no story exports)"),
                );
              }
            }
          }
        }
      }
    }

    if (problems.length > 0) {
      failures++;
      console.log(`❌ ${name}`);
      for (const p of problems) console.log(`     - ${p}`);
    } else {
      const states = component.storybook.states.join(", ");
      console.log(`✅ ${name}  (${component.storybook.storyFile} — ${states})`);
    }
  }

  console.log(`\n${"─".repeat(50)}`);
  if (failures > 0) {
    console.log(
      `  ${failures} of ${shared.length} shared component(s) FAILED the storybook contract`,
    );
    console.log(`${"─".repeat(50)}\n`);
    process.exit(1);
  }
  console.log(`  All ${shared.length} shared component(s) PASS the storybook contract`);
  console.log(`${"─".repeat(50)}\n`);
  process.exit(0);
}

main();
