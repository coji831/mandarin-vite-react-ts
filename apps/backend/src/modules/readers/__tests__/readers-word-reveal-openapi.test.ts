/**
 * @file apps/backend/src/modules/readers/__tests__/readers-word-reveal-openapi.test.ts
 * @description OpenAPI contract test for the Pinyin reveal tap (Epic 40 / Story 40-4):
 * `POST /v1/readers/words/{wordId}/reveal` matches `ROUTE_PATTERNS.readersWordReveal`,
 * requires auth, accepts only the `surface` body field, returns an empty 204, and
 * references the error envelope for 400 and 401.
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

const OPENAPI_PATH_KEY = "/v1/readers/words/{wordId}/reveal";

describe("OpenAPI reader reveal tap (Epic 40 / Story 40-4)", () => {
  it("matches ROUTE_PATTERNS.readersWordReveal to the documented path template", () => {
    expect(ROUTE_PATTERNS.readersWordReveal("w_00001")).toBe("/v1/readers/words/w_00001/reveal");
    expect(spec.paths?.[OPENAPI_PATH_KEY]?.post, `POST ${OPENAPI_PATH_KEY}`).toBeDefined();
  });

  it("requires auth (bearer security on the operation)", () => {
    expect(spec.paths?.[OPENAPI_PATH_KEY]?.post?.security).toEqual([{ bearerAuth: [] }]);
  });

  it("accepts only the surface body field", () => {
    const schema =
      spec.paths?.[OPENAPI_PATH_KEY]?.post?.requestBody?.content?.["application/json"]?.schema;

    expect(schema?.additionalProperties).toBe(false);
    expect(schema?.required).toEqual(["surface"]);
    expect(Object.keys(schema?.properties ?? {})).toEqual(["surface"]);
  });

  it("documents no query parameter and only the wordId path parameter", () => {
    const parameterNames = (spec.paths?.[OPENAPI_PATH_KEY]?.post?.parameters ?? []).map(
      (parameter: { name: string; in: string }) => `${parameter.in}:${parameter.name}`,
    );
    expect(parameterNames).toEqual(["path:wordId"]);
  });

  it("returns an empty 204 on success", () => {
    const responses = spec.paths?.[OPENAPI_PATH_KEY]?.post?.responses ?? {};
    expect(responses["204"]).toBeDefined();
    expect(responses["204"]?.content).toBeUndefined();
  });

  it("references the error envelope for 400 and 401", () => {
    const responses = spec.paths?.[OPENAPI_PATH_KEY]?.post?.responses ?? {};
    for (const status of ["400", "401"]) {
      expect(
        responses[status]?.content?.["application/json"]?.schema?.$ref,
        `error ${status}`,
      ).toBe("#/components/schemas/ErrorEnvelope");
    }
  });
});
