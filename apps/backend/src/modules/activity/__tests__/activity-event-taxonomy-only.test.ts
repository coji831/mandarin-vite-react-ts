/**
 * @file apps/backend/src/modules/activity/__tests__/activity-event-taxonomy-only.test.ts
 * @description Epic 32 / Story 32-6 tests: the discriminated union covers all
 *   15 `ACTIVITY_EVENT_TYPES` (both directions), the eight taxonomy-only
 *   members validate their fixtures (incl. T20 leg-1 sample capture tags),
 *   strict bounds/unknown-key rejection, recursive PII rejection and a
 *   conservative production-source scan proving nothing outside the activity
 *   module names the 8 taxonomy-only member strings as an event type.
 */
import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { ACTIVITY_EVENT_TYPES, type ActivityEventInput } from "@mandarin/shared-types";
import {
  activityEventSchema,
  findPiiKeys,
  parseActivityEvent,
  TAXONOMY_ONLY_ACTIVITY_EVENT_TYPES,
} from "../schemas/activity-event.schema.js";
import {
  conversationTurnLowConfidenceFixture,
  conversationTurnRedirectFixture,
  TAXONOMY_ONLY_EVENT_FIXTURES,
} from "./fixtures/taxonomy-only.fixtures.js";

const EXPECTED_ACTIVITY_EVENT_TYPES = [
  "conversation_started",
  "conversation_turn",
  "topic_coverage",
  "vocab_produced",
  "speaking_session_logged",
  "speaking_zero_output_flagged",
  "account_registered",
  "review_rating",
  "pinyin_reveal_logged",
  "gate_passed",
  "quiz_completed",
  "register_cta_shown",
  "track_selected",
  "reader_tokens_opened",
  "typing_candidate_wrong",
  "listening_practice_completed",
];

const TAXONOMY_ONLY_MEMBERS = [...TAXONOMY_ONLY_ACTIVITY_EVENT_TYPES];

/** Spread extra keys onto a fixture payload (used for rejection tests). */
function withPayload(event: ActivityEventInput, extra: Record<string, unknown>) {
  return {
    type: event.type,
    payload: { ...(event.payload as Record<string, unknown>), ...extra },
  };
}

function withPayloadOverride(event: ActivityEventInput, overrides: Record<string, unknown>) {
  const payload = { ...(event.payload as Record<string, unknown>) };
  for (const key of Object.keys(overrides)) {
    if (overrides[key] === undefined) delete payload[key];
    else payload[key] = overrides[key];
  }
  return { type: event.type, payload };
}

describe("ActivityEvent 16-member union parity (Story 32-6)", () => {
  it("discriminated union keys match ACTIVITY_EVENT_TYPES exactly (both directions)", () => {
    const unionKeys = activityEventSchema.options.map(
      (option) => option.shape.type.value as string,
    );

    expect(unionKeys).toHaveLength(16);
    expect(new Set(unionKeys).size).toBe(16);
    expect([...unionKeys].sort()).toEqual([...ACTIVITY_EVENT_TYPES].sort());
    expect([...ACTIVITY_EVENT_TYPES]).toEqual(EXPECTED_ACTIVITY_EVENT_TYPES);

    const taxonomyOnly = new Set<string>(TAXONOMY_ONLY_MEMBERS);
    for (const type of ACTIVITY_EVENT_TYPES) {
      expect(unionKeys, `union covers ${type}`).toContain(type);
      if (taxonomyOnly.has(type)) {
        expect(unionKeys, `taxonomy-only ${type} in union`).toContain(type);
      }
    }
    for (const key of unionKeys) {
      expect(ACTIVITY_EVENT_TYPES, `union key ${key} is in taxonomy`).toContain(key);
    }
  });

  it("taxonomy-only schema list covers exactly the 8 non-closed-epic members", () => {
    expect(TAXONOMY_ONLY_MEMBERS).toEqual([
      "conversation_started",
      "conversation_turn",
      "topic_coverage",
      "vocab_produced",
      "speaking_session_logged",
      "speaking_zero_output_flagged",
      "pinyin_reveal_logged",
      "register_cta_shown",
    ]);
    for (const type of TAXONOMY_ONLY_MEMBERS) {
      expect(ACTIVITY_EVENT_TYPES).toContain(type);
    }
  });
});

describe("taxonomy-only member fixtures (Story 32-6)", () => {
  it("has one canonical fixture per taxonomy-only member", () => {
    expect(Object.keys(TAXONOMY_ONLY_EVENT_FIXTURES).sort()).toEqual(
      [...TAXONOMY_ONLY_MEMBERS].sort(),
    );
  });

  for (const name of TAXONOMY_ONLY_MEMBERS) {
    it(`${name} validates its fixture`, () => {
      const fixture = TAXONOMY_ONLY_EVENT_FIXTURES[name];
      expect(fixture.type).toBe(name);

      const parsed = activityEventSchema.safeParse(fixture);
      expect(parsed.success).toBe(true);

      const result = parseActivityEvent(fixture);
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data).toEqual(fixture);
      }
    });
  }

  it("accepts experimentId and variant on all eight members", () => {
    for (const name of TAXONOMY_ONLY_MEMBERS) {
      const fixture = TAXONOMY_ONLY_EVENT_FIXTURES[name];

      const withExperiment = withPayload(fixture, {
        experimentId: "exp-1",
        variant: "variant-a",
      });
      expect(parseActivityEvent(withExperiment).success, `${name} experimentId`).toBe(true);

      const withNulls = withPayload(fixture, { experimentId: null, variant: null });
      expect(parseActivityEvent(withNulls).success, `${name} nullable experiment`).toBe(true);
    }
  });

  it("accepts the T20 leg-1 low-confidence and redirect conversation_turn samples", () => {
    for (const fixture of [conversationTurnLowConfidenceFixture, conversationTurnRedirectFixture]) {
      const parsed = activityEventSchema.safeParse(fixture);
      expect(parsed.success).toBe(true);
      expect(parseActivityEvent(fixture).success).toBe(true);
    }

    const lowConfidence = parseActivityEvent(conversationTurnLowConfidenceFixture);
    expect(lowConfidence.success).toBe(true);
    if (lowConfidence.success && lowConfidence.data.type === "conversation_turn") {
      expect(lowConfidence.data.payload.lowConfidence).toBe(true);
      expect(lowConfidence.data.payload.redirect).toBe(false);
    }

    const redirect = parseActivityEvent(conversationTurnRedirectFixture);
    expect(redirect.success).toBe(true);
    if (redirect.success && redirect.data.type === "conversation_turn") {
      expect(redirect.data.payload.lowConfidence).toBe(false);
      expect(redirect.data.payload.redirect).toBe(true);
    }
  });
});

describe("conversation_turn strictness (Story 32-6)", () => {
  const fixture = TAXONOMY_ONLY_EVENT_FIXTURES.conversation_turn;

  it("rejects missing lowConfidence", () => {
    const result = parseActivityEvent(withPayloadOverride(fixture, { lowConfidence: undefined }));
    expect(result.success).toBe(false);
  });

  it("rejects missing redirect", () => {
    const result = parseActivityEvent(withPayloadOverride(fixture, { redirect: undefined }));
    expect(result.success).toBe(false);
  });

  it("rejects negative and non-integer turnIndex", () => {
    expect(parseActivityEvent(withPayload(fixture, { turnIndex: -1 })).success).toBe(false);
    expect(parseActivityEvent(withPayload(fixture, { turnIndex: 1.5 })).success).toBe(false);
    expect(parseActivityEvent(withPayloadOverride(fixture, { turnIndex: 0 })).success).toBe(true);
  });

  it("rejects transcript and text keys", () => {
    for (const key of ["transcript", "text"]) {
      const event = withPayload(fixture, { [key]: "你好世界" });
      expect(activityEventSchema.safeParse(event).success, `${key} strict schema`).toBe(false);

      const result = parseActivityEvent(event);
      expect(result.success, `${key} parseActivityEvent`).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0].message).toContain("PII key");
      }
    }
  });

  it("rejects an empty sessionId and missing sessionId", () => {
    expect(parseActivityEvent(withPayload(fixture, { sessionId: "" })).success).toBe(false);
    expect(parseActivityEvent(withPayloadOverride(fixture, { sessionId: undefined })).success).toBe(
      false,
    );
  });
});

describe("taxonomy-only payload bounds and empty strings (Story 32-6)", () => {
  it("speaking_session_logged minutes accepts 0..1440 and rejects -1 / 1441", () => {
    const fixture = TAXONOMY_ONLY_EVENT_FIXTURES.speaking_session_logged;
    expect(parseActivityEvent(withPayload(fixture, { minutes: 0 })).success).toBe(true);
    expect(parseActivityEvent(withPayload(fixture, { minutes: 1440 })).success).toBe(true);
    expect(parseActivityEvent(withPayload(fixture, { minutes: -1 })).success).toBe(false);
    expect(parseActivityEvent(withPayload(fixture, { minutes: 1441 })).success).toBe(false);
    expect(parseActivityEvent(withPayload(fixture, { minutes: Number.NaN })).success).toBe(false);
    expect(
      parseActivityEvent(withPayload(fixture, { minutes: Number.POSITIVE_INFINITY })).success,
    ).toBe(false);
  });

  it("speaking_session_logged promptId is optional but non-empty when present", () => {
    const fixture = TAXONOMY_ONLY_EVENT_FIXTURES.speaking_session_logged;
    expect(parseActivityEvent(withPayloadOverride(fixture, { promptId: undefined })).success).toBe(
      true,
    );
    expect(parseActivityEvent(withPayload(fixture, { promptId: "" })).success).toBe(false);
  });

  it("speaking_zero_output_flagged consecutiveZeroWeeks rejects 0 and accepts 1", () => {
    const fixture = TAXONOMY_ONLY_EVENT_FIXTURES.speaking_zero_output_flagged;
    expect(parseActivityEvent(withPayload(fixture, { consecutiveZeroWeeks: 0 })).success).toBe(
      false,
    );
    expect(parseActivityEvent(withPayload(fixture, { consecutiveZeroWeeks: 1 })).success).toBe(
      true,
    );
    expect(parseActivityEvent(withPayload(fixture, { consecutiveZeroWeeks: 1.5 })).success).toBe(
      false,
    );
  });

  it("rejects empty strings on every required string field", () => {
    const expectations: Array<[keyof typeof TAXONOMY_ONLY_EVENT_FIXTURES, string]> = [
      ["conversation_started", "sessionId"],
      ["conversation_turn", "sessionId"],
      ["topic_coverage", "topicId"],
      ["vocab_produced", "vocabId"],
      ["pinyin_reveal_logged", "surface"],
      ["pinyin_reveal_logged", "itemId"],
      ["register_cta_shown", "surface"],
    ];

    for (const [name, field] of expectations) {
      const fixture = TAXONOMY_ONLY_EVENT_FIXTURES[name];
      const result = parseActivityEvent(withPayload(fixture, { [field]: "" }));
      expect(result.success, `${name}.${field} empty string`).toBe(false);
    }
  });

  it("rejects a pinyin_reveal_logged payload missing a required field (Epic 40 / Story 40-4)", () => {
    expect(
      parseActivityEvent({ type: "pinyin_reveal_logged", payload: { surface: "reader" } }).success,
    ).toBe(false);
    expect(
      parseActivityEvent({ type: "pinyin_reveal_logged", payload: { itemId: "w_00001" } }).success,
    ).toBe(false);
    expect(
      parseActivityEvent({
        type: "pinyin_reveal_logged",
        payload: { surface: "reader", itemId: "w_00001" },
      }).success,
    ).toBe(true);
  });

  it("rejects unknown keys on all eight taxonomy-only payloads", () => {
    for (const name of TAXONOMY_ONLY_MEMBERS) {
      const fixture = TAXONOMY_ONLY_EVENT_FIXTURES[name];
      const result = parseActivityEvent(withPayload(fixture, { unexpectedKey: true }));
      expect(result.success, `${name} unknown payload key`).toBe(false);
    }
  });
});

describe("PII walker on taxonomy-only payloads (Story 32-6)", () => {
  it("findPiiKeys detects nested email keys on every taxonomy-only fixture payload", () => {
    for (const name of TAXONOMY_ONLY_MEMBERS) {
      const fixture = TAXONOMY_ONLY_EVENT_FIXTURES[name];
      const event = withPayload(fixture, {
        meta: { email: "learner@example.com" },
      });
      expect(findPiiKeys(event), `${name} nested email`).toEqual(["payload.meta.email"]);

      const result = parseActivityEvent(event);
      expect(result.success, `${name} parse rejects nested email`).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0].path).toEqual(["payload", "meta", "email"]);
        expect(result.error.issues[0].message).toContain("PII key");
      }
    }
  });

  it("findPiiKeys detects transcript keys on conversation payloads", () => {
    const started = withPayload(TAXONOMY_ONLY_EVENT_FIXTURES.conversation_started, {
      transcript: "你好",
    });
    expect(findPiiKeys(started)).toEqual(["payload.transcript"]);

    const turn = withPayload(TAXONOMY_ONLY_EVENT_FIXTURES.conversation_turn, {
      nested: { transcript: "你好" },
    });
    expect(findPiiKeys(turn)).toEqual(["payload.nested.transcript"]);
    expect(parseActivityEvent(turn).success).toBe(false);
  });
});

// ─── Production-source scan (taxonomy-only in Epic 32) ──────────────────────

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const BACKEND_ROOT = path.resolve(__dirname, "../../../..");
const SRC_ROOT = path.join(BACKEND_ROOT, "src");
const ACTIVITY_MODULE_DIR = path.join(SRC_ROOT, "modules", "activity") + path.sep;

function listProductionSources(dir: string): string[] {
  const files: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === "__tests__") continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (
        full === path.join(SRC_ROOT, "modules", "activity") ||
        full.startsWith(ACTIVITY_MODULE_DIR)
      ) {
        continue;
      }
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

function buildQuotedMemberPattern(names: string[]): RegExp {
  const alternatives = names.map((name) => name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  return new RegExp(`["'\`](?:${alternatives.join("|")})["'\`]`);
}

function collectTaxonomyOnlyTypeHits(source: string, pattern: RegExp): string[] {
  const hits: string[] = [];
  for (const line of source.split(/\r?\n/)) {
    if (/^\s*(?:\/\/|\*|\/\*)/.test(line)) continue;
    const match = pattern.exec(line);
    if (match) hits.push(match[0]);
  }
  return hits;
}

/**
 * Reviewed non-emitter files: Epic 34's AI task list shares the string
 * `conversation_turn` as an AI *task* name (gateway routing), not an
 * ActivityEvent emitter. Scanned out explicitly so the emitter guard stays
 * strict everywhere else.
 */
const REVIEWED_NON_EMITTER_FILES = new Set(["src/modules/ai/types/ai-tasks.ts"]);

/**
 * Epic 37 emitter allowlist: the speaking-guardrail module is the one
 * sanctioned producer of `speaking_session_logged` and
 * `speaking_zero_output_flagged`. Scoped to that module's directory only, and
 * only for those two types; every other module (and every other taxonomy-only
 * type, even inside this module) stays a violation.
 */
const EPIC_37_EMITTER_MODULE_PREFIX = "src/modules/speaking-guardrail/";
const EPIC_37_EMITTED_TYPES = ["speaking_session_logged", "speaking_zero_output_flagged"];

/**
 * Epic 40 emitter allowlist: the readers reveal-tap route is the one sanctioned
 * producer of `pinyin_reveal_logged` (Story 40-4). Scoped to that single file and
 * only for that type; every other file, and every other taxonomy-only type inside
 * it, stays a violation.
 */
const EPIC_40_EMITTER_FILE = "src/modules/readers/nest/readers-nest.controller.ts";
const EPIC_40_EMITTED_TYPES = ["pinyin_reveal_logged"];

describe("taxonomy-only member scan (Story 32-6)", () => {
  const pattern = buildQuotedMemberPattern(TAXONOMY_ONLY_MEMBERS);

  it("the scan pattern matches all eight quoted member names in the activity schema", () => {
    const schemaSource = fs.readFileSync(
      path.join(SRC_ROOT, "modules", "activity", "schemas", "activity-event.schema.ts"),
      "utf-8",
    );
    for (const name of TAXONOMY_ONLY_MEMBERS) {
      expect(schemaSource, `schema mentions ${name}`).toContain(`"${name}"`);
    }
    expect(collectTaxonomyOnlyTypeHits(schemaSource, pattern).length).toBeGreaterThanOrEqual(8);
  });

  it("no production source outside the activity module names a taxonomy-only event type", () => {
    const violations: string[] = [];
    for (const file of listProductionSources(SRC_ROOT)) {
      const relative = path.relative(BACKEND_ROOT, file).split(path.sep).join("/");
      if (REVIEWED_NON_EMITTER_FILES.has(relative)) continue;
      const source = fs.readFileSync(file, "utf-8");
      const scanPattern = relative.startsWith(EPIC_37_EMITTER_MODULE_PREFIX)
        ? buildQuotedMemberPattern(
            TAXONOMY_ONLY_MEMBERS.filter((name) => !EPIC_37_EMITTED_TYPES.includes(name)),
          )
        : relative === EPIC_40_EMITTER_FILE
          ? buildQuotedMemberPattern(
              TAXONOMY_ONLY_MEMBERS.filter((name) => !EPIC_40_EMITTED_TYPES.includes(name)),
            )
          : pattern;
      const hits = collectTaxonomyOnlyTypeHits(source, scanPattern);
      if (hits.length > 0) {
        violations.push(`${relative}: ${hits.join(", ")}`);
      }
    }

    expect(
      violations,
      `unexpected taxonomy-only emitter references:\n${violations.join("\n")}`,
    ).toEqual([]);
  });
});
