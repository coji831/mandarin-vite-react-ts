/**
 * @file apps/backend/src/modules/goal-router/__tests__/goal-router-openapi.test.ts
 * @description OpenAPI contract tests for Epic 30: the `PhaseGate` schema
 *   documents the full phase-gate payload (Story 30-2) and the goal-router
 *   decision endpoint matches `ROUTE_PATTERNS` (Story 30-3).
 */
import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import yaml from "js-yaml";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OPENAPI_PATH = path.resolve(__dirname, "../../../shared/docs/openapi.yaml");
const raw = fs.readFileSync(OPENAPI_PATH, "utf-8");

interface OpenApiSchema {
  $ref?: string;
  type?: string;
  nullable?: boolean;
  enum?: unknown[];
  properties?: Record<string, OpenApiSchema>;
  required?: string[];
  items?: OpenApiSchema;
}

interface OpenApiResponse {
  content?: Record<string, { schema?: OpenApiSchema }>;
}

interface OpenApiOperation {
  responses?: Record<string, OpenApiResponse>;
  requestBody?: OpenApiResponse;
}

interface OpenApiPathItem {
  get?: OpenApiOperation;
  post?: OpenApiOperation;
  put?: OpenApiOperation;
}

interface OpenApiSpec {
  info?: { description?: string };
  components?: { schemas?: Record<string, OpenApiSchema> };
  paths?: Record<string, OpenApiPathItem>;
}

const spec = yaml.load(raw) as OpenApiSpec;

function responseSchema(pathKey: string, verb: "get" | "post" | "put", status: string) {
  return spec.paths?.[pathKey]?.[verb]?.responses?.[status]?.content?.["application/json"]?.schema;
}

describe("OpenAPI PhaseGate schema (Story 30-2)", () => {
  const phaseGate = spec.components?.schemas?.PhaseGate;

  it("documents the phase-gate payload with the goal-router fields", () => {
    expect(phaseGate, "components.schemas.PhaseGate").toBeDefined();
    expect(phaseGate?.type).toBe("object");

    const properties = phaseGate?.properties ?? {};
    expect(properties.track?.nullable).toBe(true);
    expect(properties.track?.enum).toEqual(["fast_casual", "standard_hsk"]);

    expect(properties.weeklyStudyHours?.type).toBe("integer");
    expect(properties.weeklyStudyHours?.nullable).toBe(true);

    expect(properties.syllabusPreference?.type).toBe("string");
    expect(properties.syllabusPreference?.nullable).toBe(true);
    expect(properties.syllabusPreference?.enum).toEqual(["2025"]);

    expect(properties.goalObjective?.enum).toEqual(["certification", "everyday", "not_sure"]);
    expect(properties.goalObjective?.nullable).toBe(true);
    expect(properties.goalHorizon?.enum).toEqual(["within_3m", "3_to_6m", "6_to_12m", "open"]);
    expect(properties.goalHorizon?.nullable).toBe(true);
    expect(properties.handwritingTolerance?.enum).toEqual(["avoid", "some", "want"]);
    expect(properties.handwritingTolerance?.nullable).toBe(true);

    expect(properties.toneGatePassed?.type).toBe("boolean");
    expect(properties.toneGatePassedAt?.nullable).toBe(true);
    expect(properties.isGuest?.type).toBe("boolean");
  });

  it("requires the base phase-gate fields and keeps the goal fields optional", () => {
    const required = phaseGate?.required ?? [];
    for (const field of [
      "id",
      "currentPhase",
      "phase1Passed",
      "phase2Passed",
      "phase3Passed",
      "phase4Unlocked",
      "qualificationScore",
      "placedPhase",
      "phase1Retention",
      "phase2Retention",
      "phase3Retention",
      "gateCriteria",
      "createdAt",
      "updatedAt",
    ]) {
      expect(required, `required ${field}`).toContain(field);
    }
    for (const optional of [
      "track",
      "toneGatePassed",
      "toneGatePassedAt",
      "weeklyStudyHours",
      "syllabusPreference",
      "goalObjective",
      "goalHorizon",
      "handwritingTolerance",
      "isGuest",
    ]) {
      expect(required, `optional ${optional}`).not.toContain(optional);
    }
  });

  it("references the PhaseGate schema from GET and PUT /v1/progression/phase-gate", () => {
    expect(responseSchema("/v1/progression/phase-gate", "get", "200")?.$ref).toBe(
      "#/components/schemas/PhaseGate",
    );
    expect(responseSchema("/v1/progression/phase-gate", "put", "200")?.$ref).toBe(
      "#/components/schemas/PhaseGate",
    );
  });
});
