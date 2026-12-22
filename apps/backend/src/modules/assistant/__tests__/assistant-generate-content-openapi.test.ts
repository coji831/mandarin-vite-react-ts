/**
 * @file apps/backend/src/modules/assistant/__tests__/assistant-generate-content-openapi.test.ts
 * @description OpenAPI contract test for `POST /v1/assistant/generate/content` (Epic 44 / Story 44-03). The first
 *   `/v1/assistant` path in `openapi.yaml`: it proves the path matches `ROUTE_PATTERNS.assistantGenerateContent`
 *   verbatim, the success body is the `{ success, data }` envelope, the refusal statuses use the error envelope, and
 *   the request schema closes the kind and target bounds the controller enforces.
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
  format?: string;
  minimum?: number;
  maximum?: number;
  additionalProperties?: boolean;
  properties?: Record<string, OpenApiSchema>;
  required?: string[];
  items?: OpenApiSchema;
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
  post?: OpenApiOperation;
}

interface OpenApiSpec {
  info?: { description?: string };
  components?: { schemas?: Record<string, OpenApiSchema> };
  paths?: Record<string, OpenApiPathItem>;
}

const spec = yaml.load(raw) as OpenApiSpec;
const pathKey = ROUTE_PATTERNS.assistantGenerateContent;
const operation = spec.paths?.[pathKey]?.post;

function responseSchema(status: string): OpenApiSchema | undefined {
  return operation?.responses?.[status]?.content?.["application/json"]?.schema;
}

describe("OpenAPI assistant generate/content endpoint (Story 44-03)", () => {
  it("declares the path in ROUTE_PATTERNS and matches the OpenAPI path verbatim", () => {
    expect(pathKey).toBe("/v1/assistant/generate/content");
    expect(operation, `POST ${pathKey}`).toBeDefined();
    expect(operation?.tags).toEqual(["Assistant"]);
  });

  it("keeps the route guest-reachable (no security requirement, OptionalAuthGuard)", () => {
    expect(operation?.security).toBeUndefined();
  });

  it("references the request schema and the 200 success envelope", () => {
    expect(operation?.requestBody?.content?.["application/json"]?.schema?.$ref).toBe(
      "#/components/schemas/GenerateContentRequest",
    );
    expect(responseSchema("200")?.$ref).toBe("#/components/schemas/GenerateContentEnvelope");
  });

  it("uses the error envelope for every refusal status the controller maps", () => {
    for (const status of ["400", "409", "422", "429", "500", "503"]) {
      expect(responseSchema(status)?.$ref, `error ${status}`).toBe(
        "#/components/schemas/ErrorEnvelope",
      );
    }
  });
});

describe("OpenAPI assistant generate/content schemas", () => {
  const schemas = spec.components?.schemas ?? {};

  it("closes the request to kind made_for_you with a 1-to-10 target count and an optional focus", () => {
    const request = schemas.GenerateContentRequest;
    expect(request?.additionalProperties).toBe(false);
    expect(request?.required).toEqual(["kind", "targetCount"]);
    expect(request?.properties?.kind?.enum).toEqual(["made_for_you"]);
    expect(request?.properties?.targetCount?.type).toBe("integer");
    expect(request?.properties?.targetCount?.minimum).toBe(1);
    expect(request?.properties?.targetCount?.maximum).toBe(10);
    expect(request?.properties?.focus?.enum).toEqual(["vocab", "grammar"]);
    expect(request?.required).not.toContain("focus");
  });

  it("documents the success envelope as { success: true, data: GenerateContentResponse }", () => {
    const envelope = schemas.GenerateContentEnvelope;
    expect(envelope?.required).toEqual(["success", "data"]);
    expect(envelope?.properties?.success?.enum).toEqual([true]);
    expect(envelope?.properties?.data?.$ref).toBe("#/components/schemas/GenerateContentResponse");
  });

  it("documents the response with the GeneratedContent set and quota fields", () => {
    const response = schemas.GenerateContentResponse;
    expect(response?.required).toEqual(["content", "quotaRemaining", "resetAt"]);
    expect(response?.properties?.content?.$ref).toBe("#/components/schemas/GeneratedContent");
    expect(response?.properties?.quotaRemaining?.nullable).toBe(true);
    expect(response?.properties?.resetAt?.format).toBe("date-time");
  });

  it("documents a sanitized set whose items are word or grammar GeneratedItem values", () => {
    const content = schemas.GeneratedContent;
    expect(content?.required).toEqual(["contentId", "items", "sanitized"]);
    expect(content?.properties?.sanitized?.enum).toEqual([true]);
    expect(content?.properties?.items?.items?.$ref).toBe("#/components/schemas/GeneratedItem");

    const item = schemas.GeneratedItem;
    expect(item?.required).toEqual(["kind", "contentId", "text"]);
    expect(item?.properties?.kind?.enum).toEqual(["word", "grammar"]);
  });
});

describe("OpenAPI header counts after the assistant route", () => {
  it("counts the new path and lists the assistant module", () => {
    const description = spec.info?.description ?? "";
    expect(description).toContain("84 route paths");
    expect(description).toContain("25 backend modules");
    expect(description).toContain("assistant");
  });
});
