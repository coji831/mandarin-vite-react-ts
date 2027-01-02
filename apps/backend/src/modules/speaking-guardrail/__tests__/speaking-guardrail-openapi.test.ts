/**
 * @file apps/backend/src/modules/speaking-guardrail/__tests__/speaking-guardrail-openapi.test.ts
 * @description OpenAPI contract test (Epic 37 / Story 37-2): the three guardrail
 * paths exist, match `ROUTE_PATTERNS`, require bearer auth, and Epic 31's
 * `/v1/speaking/attempts` is still declared.
 */
import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import yaml from "js-yaml";
import { ROUTE_PATTERNS, SPEAKING_TARGET_FLOOR_MINUTES } from "@mandarin/shared-constants";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const doc = yaml.load(
  fs.readFileSync(path.resolve(__dirname, "../../../shared/docs/openapi.yaml"), "utf-8"),
) as { paths: Record<string, Record<string, { security?: unknown[] }>> };

describe("speaking guardrail openapi (Epic 37 / Story 37-2)", () => {
  it.each([
    [ROUTE_PATTERNS.speakingStatus, "get"],
    [ROUTE_PATTERNS.speakingLog, "post"],
    [ROUTE_PATTERNS.speakingTarget, "put"],
    [ROUTE_PATTERNS.speakingWords, "post"],
  ])("declares %s %s with bearer auth", (route, method) => {
    const op = doc.paths[route]?.[method];
    expect(op).toBeDefined();
    expect(op.security).toEqual([{ bearerAuth: [] }]);
  });

  it("declares a 60-minute minimum for the target", () => {
    const put = doc.paths[ROUTE_PATTERNS.speakingTarget].put as unknown as {
      requestBody: {
        content: Record<string, { schema: { properties: { targetMinutes: { minimum: number } } } }>;
      };
    };
    expect(
      put.requestBody.content["application/json"].schema.properties.targetMinutes.minimum,
    ).toBe(SPEAKING_TARGET_FLOOR_MINUTES);
  });

  it("keeps the Epic 31 attempts path", () => {
    expect(doc.paths[ROUTE_PATTERNS.speakingAttempts]?.post).toBeDefined();
  });
});
