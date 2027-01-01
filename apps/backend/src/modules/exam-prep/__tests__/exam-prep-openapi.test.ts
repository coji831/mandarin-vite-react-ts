/**
 * @file apps/backend/src/modules/exam-prep/__tests__/exam-prep-openapi.test.ts
 * @description Story 46-4 AC4: the start and submit routes match `ROUTE_PATTERNS` and the
 *   OpenAPI contract (`{ success, data }` envelope, error envelopes, guests allowed).
 */
import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import yaml from "js-yaml";
import { ROUTE_PATTERNS } from "@mandarin/shared-constants";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const raw = fs.readFileSync(path.resolve(__dirname, "../../../shared/docs/openapi.yaml"), "utf-8");

interface Schema {
  $ref?: string;
  type?: string;
  enum?: unknown[];
  required?: string[];
  properties?: Record<string, Schema>;
}
interface Operation {
  tags?: string[];
  security?: unknown;
  requestBody?: { content?: Record<string, { schema?: Schema }> };
  responses?: Record<string, { content?: Record<string, { schema?: Schema }> }>;
}
const spec = yaml.load(raw) as {
  paths?: Record<string, { post?: Operation }>;
  components?: { schemas?: Record<string, Schema> };
};
const schemas = spec.components?.schemas ?? {};
const json = (r?: { content?: Record<string, { schema?: Schema }> }) =>
  r?.content?.["application/json"]?.schema;

describe.each([
  [
    "examPrepMockStart",
    "/v1/exam-prep/mocks/start",
    "MockExamStartRequest",
    "MockExamStartResponse",
  ],
  [
    "examPrepMockSubmit",
    "/v1/exam-prep/mocks/submit",
    "MockExamSubmitRequest",
    "MockExamSubmitResponse",
  ],
] as const)("OpenAPI %s (Story 46-4)", (key, route, request, response) => {
  const operation = spec.paths?.[route]?.post;

  it("matches ROUTE_PATTERNS verbatim and is tagged Exam Prep", () => {
    expect(ROUTE_PATTERNS[key]).toBe(route);
    expect(operation, `POST ${route}`).toBeDefined();
    expect(operation?.tags).toEqual(["Exam Prep"]);
  });

  it("allows guests (no security requirement)", () => {
    expect(operation?.security).toBeUndefined();
  });

  it("references the request, the success envelope and the error envelopes", () => {
    expect(json(operation?.requestBody)?.$ref).toBe(`#/components/schemas/${request}`);
    expect(json(operation?.responses?.["200"])?.$ref).toBe(`#/components/schemas/${response}`);
    for (const status of ["400", "404", "500"]) {
      expect(json(operation?.responses?.[status])?.$ref, status).toBe(
        "#/components/schemas/ErrorEnvelope",
      );
    }
  });

  it("wraps data in { success, data }", () => {
    const envelope = schemas[response];
    expect(envelope?.required).toEqual(["success", "data"]);
    expect(envelope?.properties?.success?.enum).toEqual([true]);
  });
});

describe("OpenAPI exam-prep schemas (Story 46-4)", () => {
  it("documents one whole mock per level: no part on the request, the closed level set", () => {
    const start = schemas.MockExamStartRequest;
    expect(start?.required).toEqual(["level"]);
    expect(start?.properties?.part).toBeUndefined();
    expect(start?.properties?.level?.enum).toEqual([1, 2, 3, 4, 5, 6]);
    expect(schemas.MockExamSubmitRequest?.required).toEqual(["level", "seed", "answers"]);
    expect(schemas.MockExamSubmitRequest?.properties?.part).toBeUndefined();
  });

  it("documents the per-part split on the score and the part on each item", () => {
    expect(schemas.MockExamScore?.required).toContain("parts");
    expect(schemas.MockExam?.required).not.toContain("part");
    expect(schemas.MockExamItem?.required).toContain("part");
    expect(schemas.MockExamItem?.properties?.part?.enum).toEqual(["listening", "reading"]);
  });

  it("labels levels from the 2025 series only and never exposes the key in the mock", () => {
    expect(schemas.MockExamLevelLabel?.properties?.syllabus?.enum).toEqual(["2025"]);
    expect(JSON.stringify(schemas.MockExam)).not.toContain("correctOptionId");
    expect(schemas.MockExamScore?.properties?.scaledScore?.type).toBe("integer");
  });
});

describe("OpenAPI examPrepPredictions (Story 46-6)", () => {
  const operation = spec.paths?.["/v1/exam-prep/predictions"]?.post;

  it("matches ROUTE_PATTERNS verbatim, is tagged Exam Prep and allows guests", () => {
    expect(ROUTE_PATTERNS.examPrepPredictions).toBe("/v1/exam-prep/predictions");
    expect(operation?.tags).toEqual(["Exam Prep"]);
    expect(operation?.security).toBeUndefined();
  });

  it("references the request, the success envelope and the error envelopes", () => {
    expect(json(operation?.requestBody)?.$ref).toBe("#/components/schemas/ExamPredictionRequest");
    expect(json(operation?.responses?.["200"])?.$ref).toBe(
      "#/components/schemas/ExamPredictionResponse",
    );
    for (const status of ["400", "500"]) {
      expect(json(operation?.responses?.[status])?.$ref, status).toBe(
        "#/components/schemas/ErrorEnvelope",
      );
    }
    expect(schemas.ExamPredictionResponse?.required).toEqual(["success", "data"]);
    expect(schemas.PartPrediction?.properties?.band?.enum).toEqual(["pass", "not_yet"]);
    expect(schemas.PartPrediction?.properties?.status?.enum).toEqual(["none", "predicted"]);
  });
});

describe("OpenAPI examPrepSummaries (Story 46-8)", () => {
  const operation = spec.paths?.["/v1/exam-prep/summaries"]?.post;

  it("matches ROUTE_PATTERNS verbatim, is tagged Exam Prep and allows guests", () => {
    expect(ROUTE_PATTERNS.examPrepSummaries).toBe("/v1/exam-prep/summaries");
    expect(operation?.tags).toEqual(["Exam Prep"]);
    expect(operation?.security).toBeUndefined();
  });

  it("references the request, the success envelope and the error envelopes", () => {
    expect(json(operation?.requestBody)?.$ref).toBe("#/components/schemas/ExamSummaryRequest");
    expect(json(operation?.responses?.["200"])?.$ref).toBe(
      "#/components/schemas/ExamSummaryResponse",
    );
    for (const status of ["400", "404", "500"]) {
      expect(json(operation?.responses?.[status])?.$ref, status).toBe(
        "#/components/schemas/ErrorEnvelope",
      );
    }
    expect(schemas.ExamSummaryResponse?.required).toEqual(["success", "data"]);
  });
});
