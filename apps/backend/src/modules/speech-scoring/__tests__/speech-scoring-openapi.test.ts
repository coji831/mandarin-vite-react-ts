/**
 * @file apps/backend/src/modules/speech-scoring/__tests__/speech-scoring-openapi.test.ts
 * @description OpenAPI contract test for the speaking scoring seam (Epic 31 /
 * Story 31-2): `ROUTE_PATTERNS.speakingAttempts` matches the OpenAPI path, the
 * multipart body and 504 `SPEECH_API_LATENCY_EXCEEDED` are declared, and the
 * shared `ToneGateAttemptResponse` schema exists.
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
  format?: string;
  nullable?: boolean;
  enum?: unknown[];
  properties?: Record<string, OpenApiSchema>;
  required?: string[];
  items?: OpenApiSchema;
  oneOf?: OpenApiSchema[];
  minimum?: number;
}

interface OpenApiMedia {
  schema?: OpenApiSchema;
}

interface OpenApiResponse {
  description?: string;
  content?: Record<string, OpenApiMedia>;
}

interface OpenApiOperation {
  tags?: string[];
  parameters?: Array<{
    in?: string;
    name?: string;
    required?: boolean;
    schema?: OpenApiSchema;
  }>;
  requestBody?: { required?: boolean; content?: Record<string, OpenApiMedia> };
  responses?: Record<string, OpenApiResponse>;
}

interface OpenApiSpec {
  components?: { schemas?: Record<string, OpenApiSchema> };
  paths?: Record<string, { post?: OpenApiOperation }>;
}

const spec = yaml.load(raw) as OpenApiSpec;
const pathKey = ROUTE_PATTERNS.speakingAttempts;
const operation = spec.paths?.[pathKey]?.post;

describe("OpenAPI speaking scoring seam (Story 31-2)", () => {
  it("declares ROUTE_PATTERNS.speakingAttempts and matches the OpenAPI POST path verbatim", () => {
    expect(pathKey).toBe("/v1/speaking/attempts");
    expect(operation, `POST ${pathKey}`).toBeDefined();
    expect(operation?.tags).toEqual(["Speaking"]);
    // 31-4 adds /v1/tone-gate/attempts with its endpoint; not claimed here.
    expect(spec.paths?.["/v1/tone-gate/attempts"]).toBeUndefined();
  });

  it("documents the multipart request fields and the Idempotency-Key header", () => {
    const content = operation?.requestBody?.content?.["multipart/form-data"];
    expect(operation?.requestBody?.required).toBe(true);
    expect(content).toBeDefined();

    const schema = content?.schema;
    const properties = schema?.properties ?? {};
    expect(properties.format?.enum).toEqual(["shadowing", "read-aloud"]);
    expect(properties.drillId?.type).toBe("string");
    expect(properties.drillIndex?.type).toBe("integer");
    expect(properties.totalDrills?.type).toBe("integer");
    expect(properties.durationMs?.type).toBe("number");
    expect(properties.f0?.type).toBe("string");
    expect(properties.audio?.type).toBe("string");
    expect(properties.audio?.format).toBe("binary");
    expect(schema?.required).toEqual([
      "format",
      "drillId",
      "drillIndex",
      "totalDrills",
      "durationMs",
      "f0",
      "audio",
    ]);

    const idempotency = operation?.parameters?.find(
      (parameter) => parameter.in === "header" && parameter.name === "Idempotency-Key",
    );
    expect(idempotency).toBeDefined();
    expect(idempotency?.required).toBe(true);
    expect(idempotency?.schema?.type).toBe("string");
  });

  it("documents 200 ToneGateAttemptResponse and the 400/503/504 error envelopes", () => {
    expect(operation?.responses?.["200"]?.content?.["application/json"]?.schema?.$ref).toBe(
      "#/components/schemas/ToneGateAttemptResponse",
    );
    for (const status of ["400", "503", "504"]) {
      expect(
        operation?.responses?.[status]?.content?.["application/json"]?.schema?.$ref,
        status,
      ).toBe("#/components/schemas/ErrorEnvelope");
    }
    expect(operation?.responses?.["504"]?.description).toContain("SPEECH_API_LATENCY_EXCEEDED");
  });

  it("declares the shared scoring seam component schemas", () => {
    const schemas = spec.components?.schemas ?? {};

    const f0 = schemas.ToneF0Sample;
    expect(f0?.properties?.tMs?.type).toBe("number");
    expect(f0?.properties?.hz?.nullable).toBe(true);
    expect(f0?.required).toEqual(["tMs", "hz"]);

    const syllable = schemas.ToneSyllableVerdict;
    expect(syllable?.properties?.tone?.enum).toEqual([1, 2, 3, 4, 5]);
    expect(syllable?.properties?.verdict?.enum).toEqual(["pass", "fail"]);
    expect(syllable?.required).toEqual(["index", "tone", "verdict", "label"]);

    const verdict = schemas.ToneScoreVerdict;
    expect(verdict?.properties?.syllables?.items?.$ref).toBe(
      "#/components/schemas/ToneSyllableVerdict",
    );
    expect(verdict?.properties?.summary?.type).toBe("string");
    expect(verdict?.required).toEqual(["syllables", "summary"]);

    const failingPair = schemas.ToneGateFailingPair;
    expect(failingPair?.required).toEqual(["id", "pairText", "tonePattern"]);

    const attempt = schemas.ToneGateAttemptResponse;
    expect(attempt?.oneOf).toHaveLength(4);
    const statuses = (attempt?.oneOf ?? []).map((variant) => variant.properties?.status?.enum?.[0]);
    expect(statuses).toEqual(["in_progress", "passed", "retry", "self_check"]);
  });
});
