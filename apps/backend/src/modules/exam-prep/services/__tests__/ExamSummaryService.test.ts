/**
 * @file apps/backend/src/modules/exam-prep/services/__tests__/ExamSummaryService.test.ts
 * @description Story 46-8: the LLM summary runs for users under `IAIQuota`, is Guardian-validated, and every other path
 *   (guest, quota, model error, rejection) is the deterministic summary. Records the accepted check/charge race.
 */
import { describe, it, expect, vi } from "vitest";
import type {
  AIQuotaConsumeRequest,
  AIQuotaDecision,
  AIQuotaState,
  IAIQuota,
} from "@mandarin/shared-types";
import type { AIGenerateResult, IAIGateway } from "../../../ai/index.js";
import { ExamSummaryService } from "../ExamSummaryService.js";
import { deterministicSummary } from "../deterministic-summary.js";
import type { MockScore } from "../../types/index.js";

vi.mock("../../../../shared/utils/logger.js", () => ({
  createLogger: vi.fn(() => ({ info: vi.fn(), warn: vi.fn(), error: vi.fn() })),
}));

const NOW = new Date("2026-12-22T10:00:00.000Z");
const RESET_AT = "2026-12-23T00:00:00.000Z";

const score: MockScore = {
  mockId: "m1",
  level: 2,
  seed: 7,
  total: 40,
  correct: 27,
  unanswered: 0,
  scaledScore: 68,
  parts: [
    { part: "listening", correct: 15, total: 20 },
    { part: "reading", correct: 12, total: 20 },
  ],
  results: [],
};

function stateOf(used: number | null, limit: number | null): AIQuotaState {
  return {
    feature: "exam_prep_summary",
    used: { calls: null, inputTokens: used, outputTokens: null },
    limits: { calls: null, inputTokens: limit, outputTokens: null },
    breaker: { active: false, until: null },
  };
}

function decision(allowed: boolean): AIQuotaDecision {
  return {
    allowed,
    reason: allowed ? "ok" : "user_budget_exhausted",
    feature: "exam_prep_summary",
    limit: null,
    remaining: null,
    resetAt: RESET_AT,
  };
}

function gatewayResult(
  over: Partial<AIGenerateResult<{ summary: string }>>,
): AIGenerateResult<{ summary: string }> {
  return {
    ok: true,
    data: { summary: "You scored 27 of 40 on HSK 2; revise the missed words." },
    fallbackText: null,
    fallback: false,
    provider: "test",
    model: "test",
    usage: { inputTokens: 1, outputTokens: 1 },
    latencyMs: 1,
    schemaValid: true,
    attempts: 1,
    log: {} as AIGenerateResult<{ summary: string }>["log"],
    ...over,
  };
}

function build(
  options: {
    state?: AIQuotaState;
    consume?: AIQuotaDecision;
    result?: Partial<AIGenerateResult<{ summary: string }>>;
    gatewayThrows?: boolean;
  } = {},
) {
  const generate = vi.fn(async (_request: Parameters<IAIGateway["generate"]>[0]) => {
    if (options.gatewayThrows) throw new Error("boom");
    return gatewayResult(options.result ?? {});
  });
  const state = vi.fn(async () => options.state ?? stateOf(0, 100));
  const consume = vi.fn(
    async (_request: AIQuotaConsumeRequest) => options.consume ?? decision(true),
  );
  const service = new ExamSummaryService({
    gateway: { generate } as unknown as IAIGateway,
    quota: { state, consume } as IAIQuota,
    clock: () => NOW,
  });
  return { service, generate, state, consume };
}

describe("ExamSummaryService (Story 46-8)", () => {
  it("gives a guest the deterministic summary with no quota and no model call", async () => {
    const { service, generate, state, consume } = build();
    const result = service.summarizeForGuest(score);
    expect(result).toEqual({
      text: deterministicSummary(score),
      source: "deterministic",
      quotaExhausted: false,
      resetAt: null,
    });
    expect(generate).not.toHaveBeenCalled();
    expect(state).not.toHaveBeenCalled();
    expect(consume).not.toHaveBeenCalled();
  });

  it("returns the Guardian-passed model text for a user and charges once after it", async () => {
    const { service, generate, consume } = build();
    const result = await service.summarizeForUser(score, "user-1");
    expect(result.source).toBe("llm");
    expect(result.text).toContain("27 of 40");
    expect(generate).toHaveBeenCalledOnce();
    expect(generate.mock.calls[0]?.[0]).toMatchObject({
      task: "exam_prep_summary",
      context: { surface: "exam_prep_summary", userId: "user-1", guestKey: null },
    });
    expect(consume).toHaveBeenCalledOnce();
    expect(consume.mock.calls[0]?.[0]).toMatchObject({
      feature: "exam_prep_summary",
      userId: "user-1",
    });
  });

  it("returns the deterministic summary plus the reset time when the quota has no headroom", async () => {
    const { service, generate, consume } = build({ state: stateOf(100, 100) });
    const result = await service.summarizeForUser(score, "user-1");
    expect(result).toEqual({
      text: deterministicSummary(score),
      source: "deterministic",
      quotaExhausted: true,
      resetAt: RESET_AT,
    });
    expect(generate).not.toHaveBeenCalled();
    expect(consume).not.toHaveBeenCalled();
  });

  it("discards the model text and reports the reset time when consume refuses after the call", async () => {
    const { service } = build({ consume: decision(false) });
    const result = await service.summarizeForUser(score, "user-1");
    expect(result.source).toBe("deterministic");
    expect(result.quotaExhausted).toBe(true);
    expect(result.resetAt).toBe(RESET_AT);
  });

  it.each([
    ["Chinese characters", "你好 you did well"],
    ["a number outside the score", "You scored 16 of 40, well done."],
    ["an identifier token", "See item w_00012 for review."],
    ["an empty text", "   "],
  ])("falls back to the deterministic summary and charges nothing for %s", async (_l, summary) => {
    const { service, consume } = build({ result: { data: { summary } } });
    const result = await service.summarizeForUser(score, "user-1");
    expect(result).toEqual({
      text: deterministicSummary(score),
      source: "deterministic",
      quotaExhausted: false,
      resetAt: null,
    });
    expect(consume).not.toHaveBeenCalled();
  });

  it("falls back and charges nothing when the model errors", async () => {
    const { service, consume } = build({ result: { ok: false, data: null } });
    expect((await service.summarizeForUser(score, "user-1")).source).toBe("deterministic");
    expect(consume).not.toHaveBeenCalled();
  });

  it("never throws: a gateway exception is the deterministic summary with no charge", async () => {
    const { service, consume } = build({ gatewayThrows: true });
    expect((await service.summarizeForUser(score, "user-1")).source).toBe("deterministic");
    expect(consume).not.toHaveBeenCalled();
  });

  it("accepted limitation: concurrent calls each pass the check before either charges", async () => {
    const { service, generate, state, consume } = build();
    const results = await Promise.all([
      service.summarizeForUser(score, "user-1"),
      service.summarizeForUser(score, "user-1"),
    ]);
    expect(results.map((r) => r.source)).toEqual(["llm", "llm"]);
    expect(state).toHaveBeenCalledTimes(2);
    expect(generate).toHaveBeenCalledTimes(2);
    expect(consume).toHaveBeenCalledTimes(2);
  });
});
