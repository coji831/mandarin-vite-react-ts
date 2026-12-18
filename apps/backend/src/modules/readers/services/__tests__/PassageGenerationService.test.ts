/**
 * @file apps/backend/src/modules/readers/services/__tests__/PassageGenerationService.test.ts
 * @description Unit tests for `PassageGenerationService` (Epic 34 / Story 34-6):
 *   prompt resolution + IAIGateway task/context assertions, success, ok:false
 *   → PassageGenerationError (controller 502 GENERATION_ERROR) and the
 *   empty-sentences guard.
 */
import { describe, it, expect, vi } from "vitest";

vi.mock("../../../../shared/utils/logger.js", () => ({
  createLogger: vi.fn(() => ({
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
    debug: vi.fn(),
  })),
}));

vi.mock("../../../../shared/observability/request-context.js", () => ({
  currentRequestId: vi.fn(() => "req-123"),
}));

import { PassageGenerationService } from "../PassageGenerationService.js";
import { PassageGenerationError } from "../../types/readers-errors.js";
import type { AIGenerateRequest, AIGenerateResult, IAIGateway } from "../../../ai/index.js";

const SENTENCES = [
  { index: 0, text: "我喜欢学习中文。" },
  { index: 1, text: "今天天气很好。" },
];

function okResult(overrides: Partial<AIGenerateResult<unknown>> = {}): AIGenerateResult<unknown> {
  return {
    ok: true,
    data: { sentences: SENTENCES },
    fallbackText: null,
    fallback: false,
    provider: "gemini",
    model: "models/gemini-3.1-pro",
    usage: { inputTokens: 100, outputTokens: 50 },
    latencyMs: 12,
    schemaValid: true,
    attempts: 1,
    log: { id: "log-1", createdAt: "2026-12-18T00:00:00.000Z" },
    ...overrides,
  };
}

function makeGateway(result: AIGenerateResult<unknown>) {
  const generate = vi.fn(async (_request: AIGenerateRequest<unknown>) => result);
  const gateway = { generate } as unknown as IAIGateway;
  return { gateway, generate };
}

describe("PassageGenerationService (Story 34-6)", () => {
  it("calls the gateway with the passage_generation prompt and passage context", async () => {
    const { gateway, generate } = makeGateway(okResult());
    const service = new PassageGenerationService(gateway);

    const result = await service.generatePassage({
      topic: "我的爱好",
      hskLevel: 2,
      userId: "user-1",
    });

    expect(result).toEqual({ sentences: SENTENCES });
    expect(generate).toHaveBeenCalledTimes(1);

    const request = generate.mock.calls[0][0];
    expect(request.task).toBe("passage_generation");
    expect(request.prompt).toMatchObject({
      id: "passage_generation",
      version: "v1",
      task: "passage_generation",
      schemaName: "passage_generation.v1",
      fallbackText: undefined,
    });
    expect(request.prompt.text).toContain("Topic: 我的爱好");
    expect(request.prompt.text).toContain("Target HSK Level: 2");
    expect(request.context).toEqual({
      surface: "passage",
      userId: "user-1",
      requestId: "req-123",
    });
  });

  it("throws PassageGenerationError when the gateway returns ok:false (controller 502)", async () => {
    const { gateway } = makeGateway(
      okResult({
        ok: false,
        data: null,
        fallbackText: null,
        fallback: true,
        provider: "deterministic",
        schemaValid: false,
        errorCode: "all_providers_failed",
      }),
    );
    const service = new PassageGenerationService(gateway);

    const error = await service
      .generatePassage({ topic: "我的爱好", hskLevel: 1, userId: "user-1" })
      .catch((err: unknown) => err);

    expect(error).toBeInstanceOf(PassageGenerationError);
    expect((error as Error).message).toBe("Failed to generate passage: all_providers_failed");
  });

  it("throws PassageGenerationError when the gateway returns no data", async () => {
    const { gateway } = makeGateway(okResult({ data: null }));
    const service = new PassageGenerationService(gateway);

    await expect(
      service.generatePassage({ topic: "我的爱好", hskLevel: 1, userId: "user-1" }),
    ).rejects.toBeInstanceOf(PassageGenerationError);
  });

  it("throws PassageGenerationError for a response with no sentences", async () => {
    const { gateway } = makeGateway(okResult({ data: { sentences: [] } }));
    const service = new PassageGenerationService(gateway);

    const error = await service
      .generatePassage({ topic: "我的爱好", hskLevel: 1, userId: "user-1" })
      .catch((err: unknown) => err);

    expect(error).toBeInstanceOf(PassageGenerationError);
    expect((error as Error).message).toBe("Generated passage has no sentences");
  });
});
