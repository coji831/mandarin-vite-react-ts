/**
 * @file apps/backend/src/modules/assistant/__tests__/assistant-daily-plan-openapi.test.ts
 * @description OpenAPI contract test for `GET /v1/assistant/daily-plan` (Epic 44 / Story 44-04). It proves the path
 *   matches `ROUTE_PATTERNS.assistantDailyPlan` verbatim, the 200 body is the `{ success, data }` envelope with a
 *   nullable `summaryText`, the 500 body uses the error envelope, and the cost-by-surface enum carries the new
 *   `daily_plan_summary` feature (the additive Epic 34 contract touch).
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
}

interface OpenApiResponse {
  content?: Record<string, { schema?: OpenApiSchema }>;
}

interface OpenApiOperation {
  tags?: string[];
  responses?: Record<string, OpenApiResponse>;
}

interface OpenApiSpec {
  components?: { schemas?: Record<string, OpenApiSchema> };
  paths?: Record<string, { get?: OpenApiOperation }>;
}

const spec = yaml.load(raw) as OpenApiSpec;
const pathKey = ROUTE_PATTERNS.assistantDailyPlan;
const operation = spec.paths?.[pathKey]?.get;

function responseSchema(status: string): OpenApiSchema | undefined {
  return operation?.responses?.[status]?.content?.["application/json"]?.schema;
}

describe("OpenAPI daily plan route (Story 44-04)", () => {
  it("documents the route at the ROUTE_PATTERNS path with a GET operation tagged Assistant", () => {
    expect(pathKey).toBe("/v1/assistant/daily-plan");
    expect(operation).toBeDefined();
    expect(operation?.tags).toContain("Assistant");
  });

  it("returns the { success, data } envelope on 200", () => {
    expect(responseSchema("200")).toEqual({
      $ref: "#/components/schemas/ContentDailyPlanEnvelope",
    });
    const envelope = spec.components?.schemas?.ContentDailyPlanEnvelope;
    expect(envelope?.required).toEqual(["success", "data"]);
    expect(envelope?.properties?.data).toEqual({
      $ref: "#/components/schemas/ContentDailyPlanSummary",
    });
  });

  it("keeps summaryText and nudge nullable and the task kinds closed", () => {
    const summary = spec.components?.schemas?.ContentDailyPlanSummary;
    expect(summary?.required).toEqual(["utcDay", "tasks", "summaryText", "nudge"]);
    expect(summary?.properties?.summaryText?.nullable).toBe(true);
    expect(summary?.properties?.nudge?.nullable).toBe(true);

    const task = spec.components?.schemas?.ContentDailyPlanTask;
    expect(task?.properties?.kind?.enum).toEqual(["review_due", "new_words", "made_for_you"]);
    expect(task?.properties?.count?.nullable).toBe(true);
  });

  it("uses the error envelope on the 500 response", () => {
    expect(responseSchema("500")).toEqual({ $ref: "#/components/schemas/ErrorEnvelope" });
  });

  it("lists daily_plan_summary in the cost-by-surface enum", () => {
    const surface = spec.components?.schemas?.AICostBySurface?.properties?.surface;
    expect(surface?.enum).toContain("daily_plan_summary");
  });
});
