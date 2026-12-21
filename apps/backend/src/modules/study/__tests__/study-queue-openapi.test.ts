/**
 * @file apps/backend/src/modules/study/__tests__/study-queue-openapi.test.ts
 * @description OpenAPI contract test for the study queue route (Epic 35 /
 *   Story 35-5): `ROUTE_PATTERNS.studyQueue` matches the OpenAPI path
 *   verbatim, the `limit` parameter and error envelopes are documented, and
 *   the `StudyQueueResponse` schema mirrors the shared contract.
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
  items?: OpenApiSchema;
  properties?: Record<string, OpenApiSchema>;
  required?: string[];
  minimum?: number;
  maximum?: number;
  default?: number;
}

interface OpenApiMedia {
  schema?: OpenApiSchema;
}

interface OpenApiResponse {
  description?: string;
  content?: Record<string, OpenApiMedia>;
}

interface OpenApiParameter {
  in?: string;
  name?: string;
  required?: boolean;
  schema?: OpenApiSchema;
}

interface OpenApiOperation {
  tags?: string[];
  parameters?: OpenApiParameter[];
  responses?: Record<string, OpenApiResponse>;
}

interface OpenApiSpec {
  info?: { description?: string };
  components?: { schemas?: Record<string, OpenApiSchema> };
  paths?: Record<string, { get?: OpenApiOperation }>;
}

const spec = yaml.load(raw) as OpenApiSpec;
const pathKey = ROUTE_PATTERNS.studyQueue;
const operation = spec.paths?.[pathKey]?.get;

function responseSchema(status: string): OpenApiSchema | undefined {
  return operation?.responses?.[status]?.content?.["application/json"]?.schema;
}

describe("OpenAPI study queue route (Epic 35 / Story 35-5)", () => {
  it("declares ROUTE_PATTERNS.studyQueue and matches the OpenAPI GET path verbatim", () => {
    expect(pathKey).toBe("/v1/study/queue");
    expect(operation, `GET ${pathKey}`).toBeDefined();
    expect(operation?.tags).toEqual(["Study"]);
  });

  it("documents the optional limit query parameter with the 10–50 range and default 20", () => {
    const limit = operation?.parameters?.find(
      (parameter) => parameter.in === "query" && parameter.name === "limit",
    );
    expect(limit).toBeDefined();
    expect(limit?.required).toBe(false);
    expect(limit?.schema?.type).toBe("integer");
    expect(limit?.schema?.minimum).toBe(10);
    expect(limit?.schema?.maximum).toBe(50);
    expect(limit?.schema?.default).toBe(20);
  });

  it("references StudyQueueResponse and the 400/403/500 error envelopes", () => {
    expect(responseSchema("200")?.$ref).toBe("#/components/schemas/StudyQueueResponse");
    for (const status of ["400", "403", "500"]) {
      expect(responseSchema(status)?.$ref, status).toBe("#/components/schemas/ErrorEnvelope");
    }
    expect(operation?.responses?.["400"]?.description).toContain("VALIDATION_ERROR");
    expect(operation?.responses?.["403"]?.description).toContain("TONE_GATE_REQUIRED");
    expect(operation?.responses?.["500"]?.description).toContain("LOAD_FAILED");
  });

  it("documents the StudyQueueResponse shape from the shared contract", () => {
    const response = spec.components?.schemas?.StudyQueueResponse;
    const properties = response?.properties ?? {};

    expect(properties.activeTrack?.nullable).toBe(true);
    expect(properties.activeTrack?.enum).toEqual(["fast_casual", "standard_hsk"]);
    expect(properties.degraded?.type).toBe("boolean");
    expect(properties.bands?.type).toBe("array");
    expect(properties.bands?.items?.$ref).toBe("#/components/schemas/StudyQueueBand");
    expect(properties.blocks?.type).toBe("array");
    expect(properties.blocks?.items?.$ref).toBe("#/components/schemas/StudyQueueBlock");
    expect(response?.required).toEqual([
      "activeTrack",
      "skillWeights",
      "bands",
      "blocks",
      "degraded",
    ]);

    const weights = properties.skillWeights?.properties ?? {};
    expect(weights.listening_speaking?.$ref).toBe("#/components/schemas/StudyBandBounds");
    expect(weights.reading_recognition?.$ref).toBe("#/components/schemas/StudyBandBounds");
    expect(weights.writing?.$ref).toBe("#/components/schemas/StudyBandBounds");
    expect(properties.skillWeights?.required).toEqual([
      "listening_speaking",
      "reading_recognition",
      "writing",
    ]);
  });

  it("documents the band, block, item and chunk-frame schemas", () => {
    const band = spec.components?.schemas?.StudyQueueBand;
    expect(band?.properties?.skillMode?.$ref).toBe("#/components/schemas/StudySkillMode");
    expect(band?.properties?.count?.type).toBe("integer");
    expect(band?.properties?.ratio?.type).toBe("number");
    expect(band?.properties?.inBounds?.type).toBe("boolean");
    expect(band?.required).toEqual(["skillMode", "count", "ratio", "inBounds"]);

    expect(spec.components?.schemas?.StudySkillMode?.enum).toEqual([
      "listening_speaking",
      "reading_recognition",
      "writing",
    ]);

    const block = spec.components?.schemas?.StudyQueueBlock;
    expect(block?.properties?.skillMode?.$ref).toBe("#/components/schemas/StudySkillMode");
    expect(block?.properties?.lane?.enum).toEqual(["review", "quiz"]);
    expect(block?.properties?.items?.items?.$ref).toBe("#/components/schemas/StudyQueueItem");
    expect(block?.required).toEqual(["skillMode", "lane", "items"]);

    const item = spec.components?.schemas?.StudyQueueItem;
    expect(item?.properties?.skillDimension?.nullable).toBe(true);
    expect(item?.properties?.skillDimension?.enum).toEqual([
      "audio_spoken",
      "digital_recognition",
      "handwriting",
      "grammar_usage",
    ]);
    expect(item?.properties?.kind?.enum).toEqual([
      "word_recognition",
      "word_production",
      "audio_intro",
      "chunk_frame",
      "grammar_pattern",
      "writing_subset_character",
      "radical_char",
    ]);
    expect(item?.required).toEqual([
      "key",
      "itemType",
      "itemId",
      "skillDimension",
      "skillMode",
      "kind",
      "hskLevel",
      "front",
      "back",
    ]);

    const chunk = spec.components?.schemas?.FormulaicChunkFrame;
    expect(chunk?.required).toEqual(["frame", "pinyin", "gloss"]);
  });

  it("keeps the header route/module counts truthful", () => {
    const description = spec.info?.description ?? "";
    expect(Object.keys(spec.paths ?? {})).toHaveLength(83);
    expect(description).toContain("83 route paths");
    expect(description).toContain("25 backend modules");
    expect(description).toContain("study");
  });
});
