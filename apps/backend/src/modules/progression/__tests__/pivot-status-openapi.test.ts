/**
 * @file apps/backend/src/modules/progression/__tests__/pivot-status-openapi.test.ts
 * @description OpenAPI contract test for `GET /v1/progression/pivot-status` (Epic 40 /
 *   Story 40-5): `ROUTE_PATTERNS.progressionPivotStatus` matches the documented path, the
 *   200 body lists the status fields, `readiness` is documented as diagnostic with a
 *   nullable ratio, and the 500 envelope is documented.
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
  paths: Record<string, any>;
};

describe("OpenAPI — GET /v1/progression/pivot-status (Epic 40 / Story 40-5)", () => {
  const operation = spec.paths[ROUTE_PATTERNS.progressionPivotStatus]?.get;

  it("documents the route under the ROUTE_PATTERNS path", () => {
    expect(ROUTE_PATTERNS.progressionPivotStatus).toBe("/v1/progression/pivot-status");
    expect(operation).toBeDefined();
  });

  it("the 200 body lists pivoted, track, masteredSpoken, threshold and readiness", () => {
    const schema = operation.responses["200"].content["application/json"].schema;
    expect(schema.required).toEqual(
      expect.arrayContaining(["pivoted", "track", "masteredSpoken", "threshold", "readiness"]),
    );
    expect(schema.properties.track.enum).toEqual(["fast_casual", "standard_hsk"]);
    expect(schema.properties.readiness.required).toEqual(["dependencyRatio", "homophoneClusters"]);
    expect(schema.properties.readiness.properties.dependencyRatio.nullable).toBe(true);
  });

  it("documents eligible and acknowledged alongside pivoted (Story 40-6)", () => {
    const schema = operation.responses["200"].content["application/json"].schema;
    expect(schema.required).toEqual(expect.arrayContaining(["eligible", "acknowledged"]));
    expect(schema.properties.pivoted.type).toBe("boolean");
    expect(schema.properties.eligible.type).toBe("boolean");
    expect(schema.properties.acknowledged.type).toBe("boolean");
  });

  it("documents the 500 LOAD_FAILED envelope", () => {
    expect(operation.responses["500"].description).toContain("LOAD_FAILED");
  });
});

describe("OpenAPI — POST /v1/progression/pivot-preview/acknowledge (Epic 40 / Story 40-6)", () => {
  const operation = spec.paths[ROUTE_PATTERNS.progressionPivotPreviewAcknowledge]?.post;

  it("documents the route under the ROUTE_PATTERNS path with bearer auth", () => {
    expect(ROUTE_PATTERNS.progressionPivotPreviewAcknowledge).toBe(
      "/v1/progression/pivot-preview/acknowledge",
    );
    expect(operation).toBeDefined();
    expect(operation.security).toEqual([{ bearerAuth: [] }]);
  });

  it("answers 204 with no body, 401 for a guest and 500 on write failure", () => {
    expect(operation.responses["204"]).toBeDefined();
    expect(operation.responses["204"].content).toBeUndefined();
    expect(operation.responses["401"]).toBeDefined();
    expect(operation.responses["500"].description).toContain("UPDATE_FAILED");
  });
});
