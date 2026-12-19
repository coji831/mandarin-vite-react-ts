/**
 * Epic 34 / Story 34-1 — AI quota contract constants.
 * Asserts the cost route key, the two quota error messages (exact values),
 * the existing error-key order, and `.d.ts` parity with the runtime exports.
 */
import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { ERROR_MESSAGES, ROUTE_PATTERNS } from "../index.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DTS_SOURCE = fs.readFileSync(path.resolve(__dirname, "../index.d.ts"), "utf-8");

describe("AI quota contracts — shared-constants (Story 34-1)", () => {
  it("declares ROUTE_PATTERNS.aiCost as /v1/ai/cost without the /api prefix", () => {
    expect(ROUTE_PATTERNS.aiCost).toBe("/v1/ai/cost");
  });

  it("adds QUOTA_EXHAUSTED and AI_CACHE_ONLY beside the existing error keys without reordering", () => {
    expect(ERROR_MESSAGES.QUOTA_EXHAUSTED).toBe("Daily AI quota reached");
    expect(ERROR_MESSAGES.AI_CACHE_ONLY).toBe("Guest AI generation is paused for today");

    const keys = Object.keys(ERROR_MESSAGES);
    expect(keys.slice(9, 11)).toEqual(["QUOTA_EXHAUSTED", "AI_CACHE_ONLY"]);
    expect(keys.slice(0, 9)).toEqual([
      "UNAUTHORIZED",
      "NOT_FOUND",
      "VALIDATION_ERROR",
      "SERVER_ERROR",
      "TTS_ERROR",
      "CONVERSATION_ERROR",
      "TONE_GATE_REQUIRED",
      "SPEECH_API_LATENCY_EXCEEDED",
      "SCORER_UNAVAILABLE",
    ]);
  });

  it("index.d.ts declares aiCost and both quota error keys (declaration parity)", () => {
    const routeStart = DTS_SOURCE.indexOf("export declare const ROUTE_PATTERNS");
    const routeBlock = DTS_SOURCE.slice(routeStart, DTS_SOURCE.indexOf("};", routeStart));
    expect(routeBlock).toContain("readonly aiCost: string;");

    const errorStart = DTS_SOURCE.indexOf("export declare const ERROR_MESSAGES");
    const errorBlock = DTS_SOURCE.slice(errorStart, DTS_SOURCE.indexOf("};", errorStart));
    expect(errorBlock).toContain("readonly QUOTA_EXHAUSTED: string;");
    expect(errorBlock).toContain("readonly AI_CACHE_ONLY: string;");
  });
});
