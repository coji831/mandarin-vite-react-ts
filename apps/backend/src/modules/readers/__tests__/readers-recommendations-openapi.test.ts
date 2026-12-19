/**
 * @file apps/backend/src/modules/readers/__tests__/readers-recommendations-openapi.test.ts
 * @description OpenAPI contract test for the reader recommendations (Epic 39 / Story
 * 39-6): `GET /v1/readers/recommendations` matches `ROUTE_PATTERNS.readersRecommendations`,
 * is optional-auth (no security requirement), caps the data at three items of
 * `{ passageId, reason }`, and references the error envelope for 400 and 500.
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
  paths?: Record<string, Record<string, any>>;
};

const OPENAPI_PATH_KEY = "/v1/readers/recommendations";

describe("OpenAPI reader recommendations (Epic 39 / Story 39-6)", () => {
  it("matches ROUTE_PATTERNS.readersRecommendations to the documented path", () => {
    expect(ROUTE_PATTERNS.readersRecommendations).toBe(OPENAPI_PATH_KEY);
    expect(spec.paths?.[OPENAPI_PATH_KEY]?.get, `GET ${OPENAPI_PATH_KEY}`).toBeDefined();
  });

  it("is optional-auth: no security requirement on the operation", () => {
    expect(spec.paths?.[OPENAPI_PATH_KEY]?.get?.security).toBeUndefined();
  });

  it("documents data as at most three items of { passageId, reason }", () => {
    const data =
      spec.paths?.[OPENAPI_PATH_KEY]?.get?.responses?.["200"]?.content?.["application/json"]?.schema
        ?.properties?.data;

    expect(data?.type).toBe("array");
    expect(data?.maxItems).toBe(3);
    expect(data?.items?.required).toEqual(["passageId", "reason"]);
    expect(Object.keys(data?.items?.properties ?? {}).sort()).toEqual(["passageId", "reason"]);
  });

  it("references the error envelope for 400 and 500", () => {
    const responses = spec.paths?.[OPENAPI_PATH_KEY]?.get?.responses ?? {};
    for (const status of ["400", "500"]) {
      expect(
        responses[status]?.content?.["application/json"]?.schema?.$ref,
        `error ${status}`,
      ).toBe("#/components/schemas/ErrorEnvelope");
    }
  });
});
