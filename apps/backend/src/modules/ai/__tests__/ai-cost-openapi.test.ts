/**
 * @file apps/backend/src/modules/ai/__tests__/ai-cost-openapi.test.ts
 * @description OpenAPI contract test for `GET /api/v1/ai/cost` (Epic 34 /
 *   Story 34-10): the path key equals `ROUTE_PATTERNS.aiCost`, the operation
 *   uses the metrics bearer auth, documents 200/401/404, and the
 *   `AICostSnapshot` / `AICostBySurface` / `AICostAlert` schemas mirror the
 *   controller response shape.
 */
import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import yaml from "js-yaml";
import { ROUTE_PATTERNS } from "@mandarin/shared-constants";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OPENAPI_PATH = path.resolve(__dirname, "../../../shared/docs/openapi.yaml");
const spec = yaml.load(fs.readFileSync(OPENAPI_PATH, "utf-8")) as {
  paths?: Record<string, { get?: Record<string, unknown> }>;
  components?: {
    schemas?: Record<
      string,
      { required?: string[]; properties?: Record<string, { nullable?: boolean }> }
    >;
  };
};

const operation = spec.paths?.[ROUTE_PATTERNS.aiCost]?.get as
  | {
      security?: Array<Record<string, unknown[]>>;
      description?: string;
      parameters?: Array<{ name?: string; in?: string; schema?: Record<string, unknown> }>;
      responses?: Record<string, { content?: Record<string, { schema?: { $ref?: string } }> }>;
    }
  | undefined;

function responseSchema(status: string) {
  return operation?.responses?.[status]?.content?.["application/json"]?.schema;
}

describe("OpenAPI GET /api/v1/ai/cost (Story 34-10)", () => {
  it("matches ROUTE_PATTERNS.aiCost and requires the metrics bearer auth", () => {
    expect(ROUTE_PATTERNS.aiCost).toBe("/v1/ai/cost");
    expect(operation).toBeDefined();
    expect(operation?.security).toEqual([{ metricsAuth: [] }]);
    expect(operation?.description).toContain("METRICS_TOKEN");
    expect(operation?.description).toContain("METRICS_UNAUTHORIZED");
  });

  it("documents the days query (default 30, clamp 1–180) and 200/401/404 responses", () => {
    const days = operation?.parameters?.find((param) => param.name === "days");
    expect(days?.in).toBe("query");
    expect(days?.schema).toMatchObject({ type: "integer", minimum: 1, maximum: 180, default: 30 });
    expect(responseSchema("200")?.$ref).toBe("#/components/schemas/AICostSnapshot");
    expect(responseSchema("401")?.$ref).toBe("#/components/schemas/ErrorEnvelope");
    expect(responseSchema("404")?.$ref).toBe("#/components/schemas/ErrorEnvelope");
  });

  it("mirrors the AICostSnapshot shape", () => {
    const snapshot = spec.components?.schemas?.AICostSnapshot;
    expect(snapshot).toBeDefined();
    expect(snapshot?.required).toEqual([
      "generatedAt",
      "today",
      "window",
      "bySurface",
      "totals",
      "alerts",
      "outcomes",
    ]);
    expect(Object.keys(snapshot?.properties ?? {}).sort()).toEqual([
      "alerts",
      "bySurface",
      "generatedAt",
      "outcomes",
      "today",
      "totals",
      "window",
    ]);

    const bySurface = spec.components?.schemas?.AICostBySurface;
    expect(bySurface?.required).toEqual([
      "surface",
      "calls",
      "inputTokens",
      "outputTokens",
      "costMicros",
      "costUsd",
      "fallbackRate",
      "schemaValidRate",
      "avgLatencyMs",
    ]);

    const alert = spec.components?.schemas?.AICostAlert;
    expect(alert?.required).toEqual(["id", "severity", "state", "valueUsd", "thresholdUsd", "at"]);

    const outcomes = snapshot?.properties?.outcomes as
      { required?: string[]; properties?: Record<string, { nullable?: boolean }> } | undefined;
    expect(outcomes?.required).toEqual([
      "sample",
      "schemaValidRate",
      "retrievalHitRate",
      "redirectShare",
    ]);
    expect(outcomes?.properties?.retrievalHitRate?.nullable).toBe(true);
    expect(outcomes?.properties?.redirectShare?.nullable).toBe(true);
  });
});
