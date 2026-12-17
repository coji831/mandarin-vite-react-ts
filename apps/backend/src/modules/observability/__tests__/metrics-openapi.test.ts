/**
 * OpenAPI contract test for `GET /v1/metrics` (Epic 33 / Story 33-4): the
 * path matches `ROUTE_PATTERNS.metrics`, declares the metrics bearer auth,
 * documents 200/401/404, and the response schema mirrors the registry
 * snapshot (the `alerts` block is added in Story 33-5).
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
  responses?: Record<
    string,
    { content?: Record<string, { schema?: { $ref?: string; nullable?: boolean } }> }
  >;
}

interface OpenApiSchema {
  properties?: Record<string, OpenApiSchema>;
  required?: string[];
  nullable?: boolean;
}

const spec = yaml.load(raw) as {
  paths?: Record<string, { get?: OpenApiOperation }>;
  components?: { schemas?: Record<string, OpenApiSchema> };
};

describe("OpenAPI GET /v1/metrics (Story 33-4)", () => {
  const pathKey = ROUTE_PATTERNS.metrics;
  const operation = spec.paths?.[pathKey]?.get;

  function responseSchema(status: string) {
    return operation?.responses?.[status]?.content?.["application/json"]?.schema;
  }

  it("matches ROUTE_PATTERNS.metrics and requires the metrics bearer auth", () => {
    expect(pathKey).toBe("/v1/metrics");
    expect(operation).toBeDefined();
    expect(operation?.security).toEqual([{ metricsAuth: [] }]);
    expect(operation?.description).toContain("METRICS_TOKEN");
  });

  it("documents 200 (MetricsResponse), 401 and 404 (ErrorEnvelope)", () => {
    expect(responseSchema("200")?.$ref).toBe("#/components/schemas/MetricsResponse");
    expect(responseSchema("401")?.$ref).toBe("#/components/schemas/ErrorEnvelope");
    expect(responseSchema("404")?.$ref).toBe("#/components/schemas/ErrorEnvelope");
  });

  it("mirrors the snapshot shape and omits the 33-5 alerts block", () => {
    const schema = spec.components?.schemas?.MetricsResponse;
    expect(schema).toBeDefined();
    expect(schema?.required).toEqual([
      "timestamp",
      "uptimeSeconds",
      "requests",
      "latencyMs",
      "cache",
    ]);
    expect(Object.keys(schema?.properties ?? {})).not.toContain("alerts");
    expect(schema?.properties?.cache?.properties?.redis?.properties?.hitRate?.nullable).toBe(true);
  });
});
