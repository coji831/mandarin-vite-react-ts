/**
 * @file apps/backend/src/modules/assistant/__tests__/assistant-daily-steps-openapi.test.ts
 * @description OpenAPI contract test for `GET /v1/assistant/daily-steps` (Epic 51 / Story 51-2). It proves the path
 *   matches `ROUTE_PATTERNS.assistantDailyStepList` verbatim, the 200 body is the `{ success, data }` envelope of the
 *   step list, the step kinds are closed, and the 500 body uses the error envelope.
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
  enum?: unknown[];
  properties?: Record<string, OpenApiSchema>;
  required?: string[];
}

interface OpenApiSpec {
  components?: { schemas?: Record<string, OpenApiSchema> };
  paths?: Record<
    string,
    {
      get?: {
        tags?: string[];
        parameters?: Array<{ name: string }>;
        responses?: Record<string, { content?: Record<string, { schema?: OpenApiSchema }> }>;
      };
    }
  >;
}

const spec = yaml.load(raw) as OpenApiSpec;
const pathKey = ROUTE_PATTERNS.assistantDailyStepList;
const operation = spec.paths?.[pathKey]?.get;

function responseSchema(status: string): OpenApiSchema | undefined {
  return operation?.responses?.[status]?.content?.["application/json"]?.schema;
}

describe("OpenAPI daily step list route (Story 51-2)", () => {
  it("documents the route at the ROUTE_PATTERNS path with a GET operation tagged Assistant", () => {
    expect(pathKey).toBe("/v1/assistant/daily-steps");
    expect(operation?.tags).toContain("Assistant");
  });

  it("returns the { success, data } step list envelope on 200", () => {
    expect(responseSchema("200")).toEqual({
      $ref: "#/components/schemas/DailyStepListEnvelope",
    });
    const envelope = spec.components?.schemas?.DailyStepListEnvelope;
    expect(envelope?.required).toEqual(["success", "data"]);
    expect(envelope?.properties?.data).toEqual({ $ref: "#/components/schemas/DailyStepList" });
    const list = spec.components?.schemas?.DailyStepList;
    expect(list?.required).toEqual([
      "steps",
      "totalEstimateMinutes",
      "newWordsLeft",
      "dueTomorrow",
      "daysSinceLastActivity",
    ]);
  });

  it("closes the step kinds to review_due, new_words and read (Story 54-6)", () => {
    const step = spec.components?.schemas?.DailyStep;
    expect(step?.required).toEqual(["kind", "count", "estimateMinutes"]);
    expect(step?.properties?.kind?.enum).toEqual(["review_due", "new_words", "read"]);
  });

  it("takes the optional tzOffsetMinutes query and answers 400 for a bad one (Story 54-6)", () => {
    const params = operation?.parameters ?? [];
    expect(params.map((p) => p.name)).toEqual(["tzOffsetMinutes"]);
    expect(responseSchema("400")).toEqual({ $ref: "#/components/schemas/ErrorEnvelope" });
  });

  it("uses the error envelope on the 500 response", () => {
    expect(responseSchema("500")).toEqual({ $ref: "#/components/schemas/ErrorEnvelope" });
  });
});
