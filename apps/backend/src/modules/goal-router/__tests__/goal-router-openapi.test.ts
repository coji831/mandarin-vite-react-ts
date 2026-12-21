/**
 * @file apps/backend/src/modules/goal-router/__tests__/goal-router-openapi.test.ts
 * @description OpenAPI contract tests for Epic 30: the `PhaseGate` schema
 *   documents the full phase-gate payload (Story 30-2) and the goal-router
 *   decision endpoint matches `ROUTE_PATTERNS` (Story 30-3). Story 35-13 adds
 *   the public read-only `GET /v1/goal-router/preview` contract.
 */
import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import yaml from "js-yaml";
import { ROUTE_PATTERNS } from "@mandarin/shared-constants";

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
  oneOf?: OpenApiSchema[];
}

interface OpenApiResponse {
  description?: string;
  content?: Record<string, { schema?: OpenApiSchema }>;
}

interface OpenApiOperation {
  tags?: string[];
  responses?: Record<string, OpenApiResponse>;
  requestBody?: OpenApiResponse;
  security?: Array<Record<string, unknown[]>>;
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

describe("OpenAPI goal-router decision endpoint (Story 30-3)", () => {
  const pathKey = ROUTE_PATTERNS.goalRouterDecisions;
  const operation = spec.paths?.[pathKey]?.post;
  const requestSchema = operation?.requestBody?.content?.["application/json"]?.schema;
  const responseSchemaDef = responseSchema(pathKey, "post", "200");

  it("declares the path in ROUTE_PATTERNS and matches the OpenAPI path verbatim", () => {
    expect(pathKey).toBe("/v1/goal-router/decisions");
    expect(operation, `POST ${pathKey}`).toBeDefined();
    expect(operation?.security).toEqual([{ bearerAuth: [] }]);
  });

  it("references the request and response schemas and the error envelopes", () => {
    expect(requestSchema?.$ref).toBe("#/components/schemas/GoalRouterDecisionRequest");
    expect(responseSchemaDef?.$ref).toBe("#/components/schemas/GoalRouterDecisionResponse");

    for (const status of ["400", "401", "403", "500"]) {
      expect(responseSchema(pathKey, "post", status)?.$ref, `error ${status}`).toBe(
        "#/components/schemas/ErrorEnvelope",
      );
    }
  });

  it("documents the closed request option sets", () => {
    expect(requestSchema?.$ref).toBe("#/components/schemas/GoalRouterDecisionRequest");
    const request = spec.components?.schemas?.GoalRouterDecisionRequest;
    const properties = request?.properties ?? {};
    expect(properties.objective?.enum).toEqual(["certification", "everyday", "not_sure"]);
    expect(properties.horizon?.enum).toEqual(["within_3m", "3_to_6m", "6_to_12m", "open"]);
    expect(properties.handwriting?.enum).toEqual(["avoid", "some", "want"]);
    expect(properties.syllabusPreference?.enum).toEqual(["2025"]);
    expect(properties.syllabusPreference?.nullable).toBe(true);
    expect(request?.required).toEqual(["objective", "horizon", "handwriting"]);
  });

  it("documents the authoritative response shape", () => {
    expect(responseSchemaDef?.$ref).toBe("#/components/schemas/GoalRouterDecisionResponse");
    const response = spec.components?.schemas?.GoalRouterDecisionResponse;
    const properties = response?.properties ?? {};
    expect(properties.track?.enum).toEqual(["fast_casual", "standard_hsk"]);
    expect(properties.previousTrack?.nullable).toBe(true);
    expect(properties.changed?.type).toBe("boolean");
    expect(properties.weeklyStudyHours?.type).toBe("integer");
    expect(properties.syllabusPreference?.nullable).toBe(true);
    expect(properties.goalObjective?.enum).toEqual(["certification", "everyday", "not_sure"]);
    expect(properties.historyEntryCreated?.type).toBe("boolean");
    expect(response?.required).toEqual([
      "track",
      "previousTrack",
      "changed",
      "weeklyStudyHours",
      "syllabusPreference",
      "goalObjective",
      "historyEntryCreated",
    ]);
  });

  it("keeps the header route/module counts truthful", () => {
    const description = spec.info?.description ?? "";
    expect(Object.keys(spec.paths ?? {})).toHaveLength(80);
    expect(description).toContain("80 route paths");
    expect(description).toContain("25 backend modules");
    expect(description).toContain("assistant");
    expect(description).toContain("activity");
    expect(description).toContain("ai,");
    expect(description).toContain("goal-router");
    expect(description).toContain("observability");
    expect(description).toContain("speech-scoring");
    expect(description).toContain("study");
  });
});

describe("OpenAPI goal-router preview endpoint (Epic 35 / Story 35-13)", () => {
  const previewPathKey = ROUTE_PATTERNS.goalRouterPreview;
  const previewOperation = spec.paths?.[previewPathKey]?.get;

  it("declares the preview path in ROUTE_PATTERNS and matches the OpenAPI GET path verbatim", () => {
    expect(previewPathKey).toBe("/v1/goal-router/preview");
    expect(spec.paths?.["/v1/goal-router/preview"]).toBeDefined();
    expect(previewOperation, `GET ${previewPathKey}`).toBeDefined();
    expect(previewOperation?.tags).toEqual(["Goal Router"]);
  });

  it("keeps the preview route public (no security requirement)", () => {
    expect(previewOperation?.security).toBeUndefined();
  });

  it("references LoopPreviewResponse and the 500 LOAD_FAILED error envelope", () => {
    expect(responseSchema(previewPathKey, "get", "200")?.$ref).toBe(
      "#/components/schemas/LoopPreviewResponse",
    );
    expect(responseSchema(previewPathKey, "get", "500")?.$ref).toBe(
      "#/components/schemas/ErrorEnvelope",
    );
    expect(previewOperation?.responses?.["500"]?.description).toContain("LOAD_FAILED");
  });

  it("documents LoopPreviewResponse with nullable standardHsk and fastCasual slots", () => {
    const response = spec.components?.schemas?.LoopPreviewResponse;
    const properties = response?.properties ?? {};
    expect(properties.standardHsk?.oneOf?.[0]?.$ref).toBe("#/components/schemas/LoopPreview");
    expect(properties.standardHsk?.oneOf?.[1]?.type).toBe("null");
    expect(properties.fastCasual?.oneOf?.[0]?.$ref).toBe("#/components/schemas/LoopPreview");
    expect(properties.fastCasual?.oneOf?.[1]?.type).toBe("null");
    expect(response?.required).toEqual(["standardHsk", "fastCasual"]);
  });

  it("documents the LoopPreview, LoopPreviewBand and LoopPreviewItem shapes", () => {
    const preview = spec.components?.schemas?.LoopPreview;
    const properties = preview?.properties ?? {};
    expect(properties.track?.enum).toEqual(["fast_casual", "standard_hsk"]);
    expect(properties.composition?.items?.$ref).toBe("#/components/schemas/LoopPreviewBand");
    expect(properties.sampleItems?.items?.$ref).toBe("#/components/schemas/LoopPreviewItem");
    expect(preview?.required).toEqual(["track", "title", "summary", "composition", "sampleItems"]);

    const band = spec.components?.schemas?.LoopPreviewBand;
    expect(band?.properties?.skillMode?.$ref).toBe("#/components/schemas/StudySkillMode");
    expect(band?.properties?.min?.type).toBe("number");
    expect(band?.properties?.max?.type).toBe("number");
    expect(band?.required).toEqual(["skillMode", "min", "max"]);

    const item = spec.components?.schemas?.LoopPreviewItem;
    expect(item?.properties?.skillDimension?.nullable).toBe(true);
    expect(item?.properties?.skillDimension?.enum).toEqual([
      "audio_spoken",
      "digital_recognition",
      "handwriting",
      "grammar_usage",
    ]);
    expect(item?.properties?.hskLevel?.nullable).toBe(true);
    expect(item?.required).toEqual([
      "itemType",
      "itemId",
      "front",
      "back",
      "skillDimension",
      "hskLevel",
    ]);
  });
});
