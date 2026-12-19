/**
 * @file apps/backend/src/modules/readers/__tests__/readers-word-save-openapi.test.ts
 * @description OpenAPI contract test for the reader one-tap save (Epic 39 / Story 39-3
 * save path): `POST /v1/readers/words/{wordId}/save` matches `ROUTE_PATTERNS.readersWordSave`,
 * requires auth, takes no request body, documents the server-derived dimension only in the
 * response, and references the error envelope for 400, 401, 404 and 500.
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

const OPENAPI_PATH_KEY = "/v1/readers/words/{wordId}/save";

describe("OpenAPI reader word save (Epic 39 / Story 39-3 save path)", () => {
  it("matches ROUTE_PATTERNS.readersWordSave to the documented path template", () => {
    expect(ROUTE_PATTERNS.readersWordSave("w_00001")).toBe("/v1/readers/words/w_00001/save");
    expect(spec.paths?.[OPENAPI_PATH_KEY]?.post, `POST ${OPENAPI_PATH_KEY}`).toBeDefined();
  });

  it("requires auth (bearer security on the operation)", () => {
    expect(spec.paths?.[OPENAPI_PATH_KEY]?.post?.security).toEqual([{ bearerAuth: [] }]);
  });

  it("documents no request body and no query parameter", () => {
    const operation = spec.paths?.[OPENAPI_PATH_KEY]?.post;
    expect(operation?.requestBody).toBeUndefined();
    const parameterNames = (operation?.parameters ?? []).map(
      (parameter: { name: string; in: string }) => `${parameter.in}:${parameter.name}`,
    );
    expect(parameterNames).toEqual(["path:wordId"]);
  });

  it("returns the queued word with the server-derived dimension only", () => {
    const data =
      spec.paths?.[OPENAPI_PATH_KEY]?.post?.responses?.["200"]?.content?.["application/json"]
        ?.schema?.properties?.data;

    expect(data?.required).toEqual(["wordId", "saveDimension"]);
    expect(data?.properties?.saveDimension?.enum).toEqual(["digital_recognition", "audio_spoken"]);
  });

  it("references the error envelope for 400, 401, 404 and 500", () => {
    const responses = spec.paths?.[OPENAPI_PATH_KEY]?.post?.responses ?? {};
    for (const status of ["400", "401", "404", "500"]) {
      expect(
        responses[status]?.content?.["application/json"]?.schema?.$ref,
        `error ${status}`,
      ).toBe("#/components/schemas/ErrorEnvelope");
    }
  });
});
