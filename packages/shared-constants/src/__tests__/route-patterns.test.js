/**
 * Route constants — Epic 33 observability surfaces (Story 33-1) and Epic 35
 * loop routes (Story 35-1). The new routes are declared here first (seam
 * contract); `health` stays the legacy alias (OI-10) and must never be removed
 * or repointed.
 */
import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { ROUTE_PATTERNS } from "../index.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DTS_SOURCE = fs.readFileSync(path.resolve(__dirname, "../index.d.ts"), "utf-8");

describe("ROUTE_PATTERNS — Epic 33 observability routes (Story 33-1)", () => {
  it("declares live, ready, metrics and clientErrors without the /api prefix", () => {
    expect(ROUTE_PATTERNS.live).toBe("/v1/live");
    expect(ROUTE_PATTERNS.ready).toBe("/v1/ready");
    expect(ROUTE_PATTERNS.metrics).toBe("/v1/metrics");
    expect(ROUTE_PATTERNS.clientErrors).toBe("/v1/client-errors");
  });

  it("keeps the legacy health alias unchanged (OI-10)", () => {
    expect(ROUTE_PATTERNS.health).toBe("/v1/health");
  });
});

describe("ROUTE_PATTERNS — Epic 35 loop routes (Story 35-1)", () => {
  it("declares studyQueue and goalRouterPreview without the /api prefix", () => {
    expect(ROUTE_PATTERNS.studyQueue).toBe("/v1/study/queue");
    expect(ROUTE_PATTERNS.goalRouterPreview).toBe("/v1/goal-router/preview");
  });

  it("index.d.ts declares both loop route keys (declaration parity)", () => {
    const routeStart = DTS_SOURCE.indexOf("export declare const ROUTE_PATTERNS");
    const routeBlock = DTS_SOURCE.slice(routeStart, DTS_SOURCE.indexOf("};", routeStart));
    expect(routeBlock).toContain("readonly studyQueue: string;");
    expect(routeBlock).toContain("readonly goalRouterPreview: string;");
  });
});

describe("ROUTE_PATTERNS — Epic 40 typing verify route (Story 40-3)", () => {
  it("declares studyTypingVerify without the /api prefix", () => {
    expect(ROUTE_PATTERNS.studyTypingVerify).toBe("/v1/study/typing/verify");
  });

  it("index.d.ts declares the route key (declaration parity)", () => {
    const routeStart = DTS_SOURCE.indexOf("export declare const ROUTE_PATTERNS");
    const routeBlock = DTS_SOURCE.slice(routeStart, DTS_SOURCE.indexOf("};", routeStart));
    expect(routeBlock).toContain("readonly studyTypingVerify: string;");
  });
});

describe("ROUTE_PATTERNS — Epic 40 pivot status route (Story 40-5)", () => {
  it("declares progressionPivotStatus without the /api prefix", () => {
    expect(ROUTE_PATTERNS.progressionPivotStatus).toBe("/v1/progression/pivot-status");
  });

  it("index.d.ts declares the route key (declaration parity)", () => {
    const routeStart = DTS_SOURCE.indexOf("export declare const ROUTE_PATTERNS");
    const routeBlock = DTS_SOURCE.slice(routeStart, DTS_SOURCE.indexOf("};", routeStart));
    expect(routeBlock).toContain("readonly progressionPivotStatus: string;");
  });
});

describe("ROUTE_PATTERNS — Epic 40 reveal-tap route (Story 40-4)", () => {
  it("declares readersWordReveal without the /api prefix", () => {
    expect(ROUTE_PATTERNS.readersWordReveal("w_00001")).toBe("/v1/readers/words/w_00001/reveal");
  });

  it("index.d.ts declares the route key (declaration parity)", () => {
    const routeStart = DTS_SOURCE.indexOf("export declare const ROUTE_PATTERNS");
    const routeBlock = DTS_SOURCE.slice(routeStart, DTS_SOURCE.indexOf("};", routeStart));
    expect(routeBlock).toContain("readonly readersWordReveal: (wordId: string) => string;");
  });
});

describe("Handwriting rate seam contracts (Story 36-1)", () => {
  it("declares studyHandwritingRate without the /api prefix", () => {
    expect(ROUTE_PATTERNS.studyHandwritingRate).toBe("/v1/study/handwriting/rate");
  });

  it("index.d.ts declares the route key (declaration parity)", () => {
    const routeStart = DTS_SOURCE.indexOf("export declare const ROUTE_PATTERNS");
    const routeBlock = DTS_SOURCE.slice(routeStart, DTS_SOURCE.indexOf("};", routeStart));
    expect(routeBlock).toContain("readonly studyHandwritingRate: string;");
  });

  it("pins the error codes and their HTTP status", async () => {
    const { ERROR_MESSAGES, HANDWRITING_ERROR_STATUS } = await import("../index.js");
    expect(ERROR_MESSAGES.HANDWRITING_SUPPRESSED).toMatch(/^Failed to /);
    expect(ERROR_MESSAGES.INVALID_SYLLABUS_OR_SUBSET).toMatch(/^Failed to /);
    expect(HANDWRITING_ERROR_STATUS).toEqual({
      HANDWRITING_SUPPRESSED: 403,
      INVALID_SYLLABUS_OR_SUBSET: 422,
    });
    expect(DTS_SOURCE).toContain("readonly HANDWRITING_SUPPRESSED: 403;");
    expect(DTS_SOURCE).toContain("readonly INVALID_SYLLABUS_OR_SUBSET: 422;");
  });

  it("registers the bridge error codes as 409 with a Failed-to message (Epic 41)", async () => {
    const { ERROR_MESSAGES, BRIDGE_ERROR_STATUS } = await import("../index.js");
    expect(ERROR_MESSAGES.BRIDGE_NOT_FAST_CASUAL).toMatch(/^Failed to /);
    expect(ERROR_MESSAGES.BRIDGE_TIER_LOCKED).toMatch(/^Failed to /);
    expect(BRIDGE_ERROR_STATUS).toEqual({
      BRIDGE_NOT_FAST_CASUAL: 409,
      BRIDGE_TIER_LOCKED: 409,
    });
    expect(DTS_SOURCE).toContain("readonly BRIDGE_TIER_LOCKED: string;");
    expect(DTS_SOURCE).toContain("readonly BRIDGE_NOT_FAST_CASUAL: 409;");
  });
});

describe("ROUTE_PATTERNS — Epic 37 speaking guardrail routes (Story 37-1)", () => {
  it("declares status, log and target and leaves speakingAttempts unchanged", () => {
    expect(ROUTE_PATTERNS.speakingStatus).toBe("/v1/speaking/status");
    expect(ROUTE_PATTERNS.speakingLog).toBe("/v1/speaking/log");
    expect(ROUTE_PATTERNS.speakingTarget).toBe("/v1/speaking/target");
    expect(ROUTE_PATTERNS.speakingWords).toBe("/v1/speaking/words");
    expect(ROUTE_PATTERNS.speakingAttempts).toBe("/v1/speaking/attempts");
    expect(DTS_SOURCE).toContain("readonly speakingStatus: string;");
    expect(DTS_SOURCE).toContain("readonly speakingLog: string;");
    expect(DTS_SOURCE).toContain("readonly speakingTarget: string;");
    expect(DTS_SOURCE).toContain("readonly speakingWords: string;");
  });
});

describe("ROUTE_PATTERNS — Epic 46 mock exam routes (Story 46-4)", () => {
  it("declares examPrepMockStart and examPrepMockSubmit without the /api prefix", () => {
    expect(ROUTE_PATTERNS.examPrepMockStart).toBe("/v1/exam-prep/mocks/start");
    expect(ROUTE_PATTERNS.examPrepMockSubmit).toBe("/v1/exam-prep/mocks/submit");
    expect(ROUTE_PATTERNS.examPrepAttempts).toBe("/v1/exam-prep/attempts");
    expect(ROUTE_PATTERNS.examPrepPredictions).toBe("/v1/exam-prep/predictions");
    expect(ROUTE_PATTERNS.examPrepSummaries).toBe("/v1/exam-prep/summaries");
  });

  it("index.d.ts declares both route keys (declaration parity)", () => {
    const routeStart = DTS_SOURCE.indexOf("export declare const ROUTE_PATTERNS");
    const routeBlock = DTS_SOURCE.slice(routeStart, DTS_SOURCE.indexOf("};", routeStart));
    expect(routeBlock).toContain("readonly examPrepMockStart: string;");
    expect(routeBlock).toContain("readonly examPrepMockSubmit: string;");
    expect(routeBlock).toContain("readonly examPrepAttempts: string;");
    expect(routeBlock).toContain("readonly examPrepPredictions: string;");
    expect(routeBlock).toContain("readonly examPrepSummaries: string;");
  });
});

describe("ROUTE_PATTERNS — Epic 46 nudge preference route (Story 46-1)", () => {
  it("declares assistantNudgePreference without the /api prefix", () => {
    expect(ROUTE_PATTERNS.assistantNudgePreference).toBe("/v1/assistant/nudge-preference");
  });

  it("index.d.ts declares the route key (declaration parity)", () => {
    expect(DTS_SOURCE).toContain("readonly assistantNudgePreference: string;");
  });
});

describe("ROUTE_PATTERNS — Epic 47 KPI route (Story 47-9)", () => {
  it("declares adminTelemetryKpis without the /api prefix", () => {
    expect(ROUTE_PATTERNS.adminTelemetryKpis).toBe("/v1/admin/telemetry/kpis");
  });

  it("index.d.ts declares the route key (declaration parity)", () => {
    expect(DTS_SOURCE).toContain("readonly adminTelemetryKpis: string;");
  });
});

describe("ROUTE_PATTERNS — admin route constants (Epic 48 declaration parity)", () => {
  it("declares the admin curriculum, carryover and flag routes without the /api prefix", () => {
    expect(ROUTE_PATTERNS.adminCurriculumWordHskLevel).toBe(
      "/v1/admin/curriculum/words/:wordId/hsk-level",
    );
    expect(ROUTE_PATTERNS.adminCurriculumCharacterHskLevel).toBe(
      "/v1/admin/curriculum/characters/:characterId/hsk-level",
    );
    expect(ROUTE_PATTERNS.adminCarryoverWeight).toBe("/v1/admin/carryover/weight");
  });

  it("index.d.ts declares the three admin route keys (declaration parity)", () => {
    const routeStart = DTS_SOURCE.indexOf("export declare const ROUTE_PATTERNS");
    const routeBlock = DTS_SOURCE.slice(routeStart, DTS_SOURCE.indexOf("};", routeStart));
    expect(routeBlock).toContain("readonly adminCurriculumWordHskLevel: string;");
    expect(routeBlock).toContain("readonly adminCurriculumCharacterHskLevel: string;");
    expect(routeBlock).toContain("readonly adminCarryoverWeight: string;");
  });
});
