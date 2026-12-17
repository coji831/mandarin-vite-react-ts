/**
 * OpenAPI contract test for `POST /v1/client-errors` (Epic 33 / Story 33-8):
 * the path matches `ROUTE_PATTERNS.clientErrors`, the operation is public (no
 * security requirement), documents 202/400/429 with the shared schemas, and
 * the request schema is strict (unknown keys rejected) with the story's length
 * caps, closed source enum and `X-Request-Id`-format optional requestId.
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

interface OpenApiOperation {
  security?: Array<Record<string, unknown[]>>;
  description?: string;
  requestBody?: {
    required?: boolean;
    content?: Record<string, { schema?: { $ref?: string } }>;
  };
  responses?: Record<string, { content?: Record<string, { schema?: { $ref?: string } }> }>;
}

interface OpenApiSchema {
  type?: string;
  additionalProperties?: boolean;
  properties?: Record<string, OpenApiSchema>;
  required?: string[];
  enum?: string[];
  minLength?: number;
  maxLength?: number;
  pattern?: string;
}

const spec = yaml.load(raw) as {
  paths?: Record<string, { post?: OpenApiOperation }>;
  components?: { schemas?: Record<string, OpenApiSchema> };
};

describe("OpenAPI POST /v1/client-errors (Story 33-8)", () => {
  const pathKey = ROUTE_PATTERNS.clientErrors;
  const operation = spec.paths?.[pathKey]?.post;

  function responseSchema(status: string) {
    return operation?.responses?.[status]?.content?.["application/json"]?.schema;
  }

  it("matches ROUTE_PATTERNS.clientErrors and is public (no auth)", () => {
    expect(pathKey).toBe("/v1/client-errors");
    expect(operation).toBeDefined();
    expect(operation?.security).toBeUndefined();
    expect(operation?.description).toContain("Public");
    expect(operation?.description).toContain("30/min per IP");
    expect(operation?.description).toContain("client_error");
  });

  it("documents 202 (ClientErrorResponse), 400 (ErrorEnvelope) and 429 (RateLimitError)", () => {
    expect(operation?.requestBody?.required).toBe(true);
    expect(operation?.requestBody?.content?.["application/json"]?.schema?.$ref).toBe(
      "#/components/schemas/ClientErrorRequest",
    );
    expect(responseSchema("202")?.$ref).toBe("#/components/schemas/ClientErrorResponse");
    expect(responseSchema("400")?.$ref).toBe("#/components/schemas/ErrorEnvelope");
    expect(responseSchema("429")?.$ref).toBe("#/components/schemas/RateLimitError");
  });

  it("mirrors the limiter's measured 429 body ({ error, code }, no requestId)", () => {
    const schema = spec.components?.schemas?.RateLimitError;
    expect(schema).toBeDefined();
    expect(schema?.type).toBe("object");
    expect(schema?.additionalProperties).toBe(false);
    expect(schema?.required).toEqual(["error", "code"]);
    expect(Object.keys(schema?.properties ?? {}).sort()).toEqual(["code", "error"]);
    expect(schema?.properties?.error?.type).toBe("string");
    expect(schema?.properties?.code?.type).toBe("string");
  });

  it("mirrors the strict request schema (caps, source enum, optional requestId)", () => {
    const schema = spec.components?.schemas?.ClientErrorRequest;
    expect(schema).toBeDefined();
    expect(schema?.type).toBe("object");
    expect(schema?.additionalProperties).toBe(false);
    expect(schema?.required).toEqual(["name", "message", "route", "source"]);

    const properties = schema?.properties ?? {};
    expect(properties.name?.type).toBe("string");
    expect(properties.name?.maxLength).toBe(100);
    expect(properties.message?.type).toBe("string");
    expect(properties.message?.maxLength).toBe(200);
    expect(properties.route?.type).toBe("string");
    expect(properties.route?.maxLength).toBe(120);
    expect(properties.source?.enum).toEqual(["error", "unhandledrejection", "react-boundary"]);
    expect(properties.requestId?.type).toBe("string");
    expect(properties.requestId?.pattern).toBe("^[A-Za-z0-9._-]{8,64}$");
  });

  it("mirrors the 202 response shape", () => {
    const schema = spec.components?.schemas?.ClientErrorResponse;
    expect(schema).toBeDefined();
    expect(schema?.required).toEqual(["accepted", "requestId"]);
    expect(schema?.properties?.accepted?.type).toBe("boolean");
    expect(schema?.properties?.requestId?.type).toBe("string");
  });
});
