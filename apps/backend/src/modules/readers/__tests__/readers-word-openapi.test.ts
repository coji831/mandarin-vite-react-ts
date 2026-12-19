/**
 * @file apps/backend/src/modules/readers/__tests__/readers-word-openapi.test.ts
 * @description OpenAPI contract test for the reader word lookup (Epic 39 / Story
 * 39-3): `GET /v1/readers/words/{glyph}` matches `ROUTE_PATTERNS.readersWordByGlyph`,
 * is optional-auth (no security requirement), documents the response fields, and
 * references the error envelope for 400, 404 and 500.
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

const OPENAPI_PATH_KEY = "/v1/readers/words/{glyph}";

describe("OpenAPI reader word lookup (Epic 39 / Story 39-3)", () => {
  it("matches ROUTE_PATTERNS.readersWordByGlyph to the documented path template", () => {
    expect(ROUTE_PATTERNS.readersWordByGlyph("你好")).toBe("/v1/readers/words/你好");
    expect(spec.paths?.[OPENAPI_PATH_KEY]?.get, `GET ${OPENAPI_PATH_KEY}`).toBeDefined();
  });

  it("documents the glyph path parameter with the Hanzi length bound", () => {
    const parameter = spec.paths?.[OPENAPI_PATH_KEY]?.get?.parameters?.[0];
    expect(parameter?.name).toBe("glyph");
    expect(parameter?.in).toBe("path");
    expect(parameter?.required).toBe(true);
    expect(parameter?.schema?.maxLength).toBe(10);
  });

  it("is optional-auth: no security requirement on the operation", () => {
    expect(spec.paths?.[OPENAPI_PATH_KEY]?.get?.security).toBeUndefined();
  });

  it("documents the response fields, with saveDimension as the server-derived enum", () => {
    const data =
      spec.paths?.[OPENAPI_PATH_KEY]?.get?.responses?.["200"]?.content?.["application/json"]?.schema
        ?.properties?.data;

    expect(data?.required).toEqual([
      "glyph",
      "wordId",
      "pinyin",
      "toneNumbers",
      "gloss",
      "saveDimension",
    ]);
    expect(data?.properties?.saveDimension?.nullable).toBe(true);
    expect(data?.properties?.saveDimension?.enum).toEqual([
      "digital_recognition",
      "audio_spoken",
      null,
    ]);
    expect(data?.properties?.toneNumbers?.items?.maximum).toBe(5);
  });

  it("references the error envelope for 400, 404 and 500", () => {
    const responses = spec.paths?.[OPENAPI_PATH_KEY]?.get?.responses ?? {};
    for (const status of ["400", "404", "500"]) {
      expect(
        responses[status]?.content?.["application/json"]?.schema?.$ref,
        `error ${status}`,
      ).toBe("#/components/schemas/ErrorEnvelope");
    }
  });
});
