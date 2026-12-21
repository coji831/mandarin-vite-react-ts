/**
 * @file apps/backend/src/modules/exam-prep/nest/__tests__/exam-summary.test.ts
 * @description Story 46-8: a guest gets the deterministic summary with no model call, a user the quota-checked LLM
 *   summary, an exhausted user the deterministic summary plus the reset time; input fails fast.
 */
import { describe, it, expect, vi, beforeAll, afterAll, beforeEach } from "vitest";
import { Test } from "@nestjs/testing";
import type { INestApplication } from "@nestjs/common";
import request from "supertest";
import { ROUTE_PATTERNS } from "@mandarin/shared-constants";
import type { AIQuotaState, IAIQuota } from "@mandarin/shared-types";
import type { IAIGateway } from "../../../ai/index.js";
import { ExamPrepNestController } from "../exam-prep-nest.controller.js";
import { ExamMockService } from "../../services/ExamMockService.js";
import { ExamAttemptService } from "../../services/ExamAttemptService.js";
import { ExamSummaryService } from "../../services/ExamSummaryService.js";
import { DefaultSyllabusSource } from "../../services/DefaultSyllabusSource.js";
import { makePool } from "../../services/__tests__/test-pool.js";
import { JwtService } from "../../../../shared/infrastructure/security/JwtService.js";
import { AppExceptionFilter } from "../../../../nest/exception.filter.js";

vi.mock("../../../../shared/utils/logger.js", () => ({
  createLogger: vi.fn(() => ({ info: vi.fn(), warn: vi.fn(), error: vi.fn() })),
}));

const OPEN: AIQuotaState = {
  feature: "exam_prep_summary",
  used: { calls: null, inputTokens: 0, outputTokens: null },
  limits: { calls: null, inputTokens: 100, outputTokens: null },
  breaker: { active: false, until: null },
};
const FULL: AIQuotaState = { ...OPEN, used: { ...OPEN.used, inputTokens: 100 } };

let quotaState: AIQuotaState = OPEN;
const generate = vi.fn();
const consume = vi.fn();
let app: INestApplication;

beforeAll(async () => {
  const mocks = new ExamMockService(
    { findAuthoredWords: async () => makePool(40) },
    new DefaultSyllabusSource(),
    () => 9,
  );
  const summaries = new ExamSummaryService({
    gateway: { generate } as unknown as IAIGateway,
    quota: { state: async () => quotaState, consume } as IAIQuota,
    clock: () => new Date("2026-12-22T10:00:00.000Z"),
  });
  const moduleRef = await Test.createTestingModule({
    controllers: [ExamPrepNestController],
    providers: [
      {
        provide: JwtService,
        useValue: {
          verifyAccessToken: (token: string) => ({ userId: token, email: `${token}@example.com` }),
        },
      },
      { provide: ExamAttemptService, useValue: {} },
      { provide: ExamMockService, useValue: mocks },
      { provide: ExamSummaryService, useValue: summaries },
    ],
  }).compile();
  app = moduleRef.createNestApplication();
  app.useGlobalFilters(new AppExceptionFilter());
  await app.init();
});

afterAll(async () => {
  await app.close();
});

beforeEach(() => {
  quotaState = OPEN;
  generate.mockReset();
  consume.mockReset();
  generate.mockResolvedValue({
    ok: true,
    data: { summary: "You answered 0 of 20 correctly; start with the basics." },
  });
  consume.mockResolvedValue({ allowed: true, reason: "ok", resetAt: "2026-12-23T00:00:00.000Z" });
});

const SUMMARIES = ROUTE_PATTERNS.examPrepSummaries;
const body = { level: 1, part: "reading", seed: 4, answers: [] };

describe("POST /v1/exam-prep/summaries (Story 46-8)", () => {
  it("gives a guest the deterministic summary and makes no model call", async () => {
    const res = await request(app.getHttpServer()).post(SUMMARIES).send(body).expect(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toMatchObject({
      source: "deterministic",
      quotaExhausted: false,
      resetAt: null,
    });
    expect(res.body.data.text).toContain("HSK 1 reading");
    expect(generate).not.toHaveBeenCalled();
    expect(consume).not.toHaveBeenCalled();
  });

  it("gives a signed-in user the Guardian-validated model summary under the quota", async () => {
    const res = await request(app.getHttpServer())
      .post(SUMMARIES)
      .set("Authorization", "Bearer user-1")
      .send(body)
      .expect(200);
    expect(res.body.data).toMatchObject({ source: "llm", quotaExhausted: false });
    expect(generate).toHaveBeenCalledOnce();
    expect(consume).toHaveBeenCalledOnce();
  });

  it("returns the deterministic summary plus the reset time when the quota is exhausted", async () => {
    quotaState = FULL;
    const res = await request(app.getHttpServer())
      .post(SUMMARIES)
      .set("Authorization", "Bearer user-1")
      .send(body)
      .expect(200);
    expect(res.body.data).toMatchObject({
      source: "deterministic",
      quotaExhausted: true,
      resetAt: "2026-12-23T00:00:00.000Z",
    });
    expect(generate).not.toHaveBeenCalled();
  });

  it.each([
    ["a missing level", { ...body, level: undefined }],
    ["an unknown part", { ...body, part: "writing" }],
    ["a missing seed", { ...body, seed: undefined }],
    ["malformed answers", { ...body, answers: [{ itemId: "x" }] }],
  ])("fails fast with 400 for %s", async (_label, payload) => {
    const res = await request(app.getHttpServer()).post(SUMMARIES).send(payload).expect(400);
    expect(res.body.code).toBe("VALIDATION_ERROR");
    expect(res.body.message).toBe("Failed to summarize exam result");
  });
});
