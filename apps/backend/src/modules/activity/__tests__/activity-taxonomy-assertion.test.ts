/**
 * @file apps/backend/src/modules/activity/__tests__/activity-taxonomy-assertion.test.ts
 * @description Epic 47 / Story 47-2 taxonomy assertion. Static test over production
 *   backend source:
 *   - every `type: "<event_name>"` literal written by a feature is a member of
 *     `ACTIVITY_EVENT_TYPES` (the closed union in `@mandarin/shared-types`);
 *   - the union read from the zod schema (`activityEventSchema`) and the exported
 *     constant agree, so the schema and the constant cannot drift apart;
 *   - the five Epic 47 named members are present;
 *   - the withdrawn names `track_preference_selected` and `track_switch_intent`
 *     appear in no union and in no telemetry query (`src/modules/telemetry`).
 */
import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { ACTIVITY_EVENT_TYPES } from "@mandarin/shared-types";
import { activityEventSchema } from "../schemas/activity-event.schema.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const BACKEND_ROOT = path.resolve(__dirname, "../../../..");
const SRC_ROOT = path.join(BACKEND_ROOT, "src");
const TELEMETRY_DIR = path.join(SRC_ROOT, "modules", "telemetry");
const SHARED_TYPES_INDEX = path.resolve(BACKEND_ROOT, "../../packages/shared-types/src/index.ts");
const ACTIVITY_SCHEMA = path.join(
  SRC_ROOT,
  "modules",
  "activity",
  "schemas",
  "activity-event.schema.ts",
);

const NAMED_MEMBERS = [
  "account_registered",
  "review_rating",
  "pinyin_reveal_logged",
  "speaking_session_logged",
  "speaking_zero_output_flagged",
] as const;

const WITHDRAWN_NAMES = ["track_preference_selected", "track_switch_intent"] as const;

/** `type: "snake_case_name"` as written by a feature (object.action style, underscore required). */
const EVENT_TYPE_LITERAL = /\btype:\s*["']([a-z]+(?:_[a-z]+)+)["']/g;

function listProductionSources(dir: string): string[] {
  const files: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === "__tests__") continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...listProductionSources(full));
      continue;
    }
    if (
      entry.name.endsWith(".ts") &&
      !entry.name.endsWith(".test.ts") &&
      !entry.name.endsWith(".spec.ts") &&
      !entry.name.endsWith(".d.ts")
    ) {
      files.push(full);
    }
  }
  return files;
}

function stripComments(source: string): string {
  return source.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
}

/** Map of event-type literal -> relative files that write it, across production source. */
function collectWrittenEventTypes(): Map<string, string[]> {
  const written = new Map<string, string[]>();
  for (const file of listProductionSources(SRC_ROOT)) {
    const source = stripComments(fs.readFileSync(file, "utf-8"));
    const relative = path.relative(BACKEND_ROOT, file).split(path.sep).join("/");
    for (const match of source.matchAll(EVENT_TYPE_LITERAL)) {
      const type = match[1];
      const files = written.get(type) ?? [];
      if (!files.includes(relative)) files.push(relative);
      written.set(type, files);
    }
  }
  return written;
}

function fileNamesWithin(file: string, names: readonly string[]): string[] {
  const source = fs.readFileSync(file, "utf-8");
  return names.filter((name) => source.includes(name));
}

describe("ActivityEvent taxonomy assertion (Epic 47 / Story 47-2)", () => {
  const taxonomy = new Set<string>(ACTIVITY_EVENT_TYPES);

  it("reads the union from the zod schema and it matches ACTIVITY_EVENT_TYPES", () => {
    const schemaMembers = activityEventSchema.options.map(
      (option) => option.shape.type.value as string,
    );
    expect(new Set(schemaMembers)).toEqual(taxonomy);
    expect(schemaMembers).toHaveLength(taxonomy.size);
  });

  it("no production feature writes an event type outside ACTIVITY_EVENT_TYPES", () => {
    const written = collectWrittenEventTypes();
    // Sanity: the scan must actually see the write sites, otherwise it proves nothing.
    expect(written.size).toBeGreaterThan(0);

    const outside = [...written.entries()]
      .filter(([type]) => !taxonomy.has(type))
      .map(([type, files]) => `${type} (${files.join(", ")})`);
    expect(outside).toEqual([]);
  });

  it("the five Epic 47 named members are present in the taxonomy", () => {
    for (const member of NAMED_MEMBERS) {
      expect(taxonomy.has(member), `${member} is a taxonomy member`).toBe(true);
    }
  });

  it("the withdrawn names appear in no union", () => {
    for (const name of WITHDRAWN_NAMES) {
      expect(taxonomy.has(name), `${name} not in ACTIVITY_EVENT_TYPES`).toBe(false);
      expect(activityEventSchema.safeParse({ type: name, payload: {} }).success).toBe(false);
    }
    expect(fileNamesWithin(SHARED_TYPES_INDEX, WITHDRAWN_NAMES)).toEqual([]);
    expect(fileNamesWithin(ACTIVITY_SCHEMA, WITHDRAWN_NAMES)).toEqual([]);
  });

  it("the withdrawn names appear in no telemetry query", () => {
    const telemetryFiles = listProductionSources(TELEMETRY_DIR);
    expect(telemetryFiles.length).toBeGreaterThan(0);
    for (const file of telemetryFiles) {
      expect(fileNamesWithin(file, WITHDRAWN_NAMES), path.relative(BACKEND_ROOT, file)).toEqual([]);
    }
  });
});
