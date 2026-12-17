/**
 * @file apps/backend/src/modules/tone-gate/__tests__/tone-gate-attempts-openapi.test.ts
 * @description OpenAPI contract test for the gate scoring orchestrator route
 * (Epic 31 / Story 31-4): `ROUTE_PATTERNS.toneGateAttempts` matches the
 * OpenAPI path, the multipart body and `Idempotency-Key` header are declared,
 * and 200/400/503/504 responses are documented.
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
  properties?: Record<string, OpenApiSchema>;
  required?: string[];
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
  paths?: Record<string, { post?: OpenApiOperation }>;
}

const spec = yaml.load(raw) as OpenApiSpec;
const pathKey = ROUTE_PATTERNS.toneGateAttempts;
const operation = spec.paths?.[pathKey]?.post;

describe("OpenAPI tone-gate attempts (Story 31-4)", () => {
  it("declares ROUTE_PATTERNS.toneGateAttempts and matches the OpenAPI POST path verbatim", () => {
    expect(pathKey).toBe("/v1/tone-gate/attempts");
    expect(operation, `POST ${pathKey}`).toBeDefined();
    expect(operation?.tags).toEqual(["Tone Gate"]);
  });

  it("documents the multipart request fields and the required Idempotency-Key header", () => {
    const content = operation?.requestBody?.content?.["multipart/form-data"];
    expect(operation?.requestBody?.required).toBe(true);
    expect(content).toBeDefined();

    const schema = content?.schema;
    const properties = schema?.properties ?? {};
    expect(properties.drillId?.type).toBe("string");
    expect(properties.drillIndex?.type).toBe("integer");
    expect(properties.totalDrills?.type).toBe("integer");
    expect(properties.durationMs?.type).toBe("number");
    expect(properties.f0?.type).toBe("string");
    expect(properties.audio?.type).toBe("string");
    expect(properties.audio?.format).toBe("binary");
    expect(properties.format).toBeUndefined();
    expect(schema?.required).toEqual([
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
});
