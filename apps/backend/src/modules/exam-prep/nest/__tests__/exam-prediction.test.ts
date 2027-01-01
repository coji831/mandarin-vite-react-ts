/**
 * @file apps/backend/src/modules/exam-prep/nest/__tests__/exam-prediction.test.ts
 * @description Story 46-6: a guest's prediction comes from the session-local attempts in the
 *   request, a user's from the stored attempts (body attempts ignored); input fails fast.
 */
import { describe, it, expect, vi, beforeAll, afterAll } from "vitest";
import { Test } from "@nestjs/testing";
import type { INestApplication } from "@nestjs/common";
import request from "supertest";
import { ROUTE_PATTERNS } from "@mandarin/shared-constants";
import { ExamPrepNestController } from "../exam-prep-nest.controller.js";
import { ExamMockService } from "../../services/ExamMockService.js";
import { ExamAttemptService } from "../../services/ExamAttemptService.js";
import { ExamSummaryService } from "../../services/ExamSummaryService.js";
import { JwtService } from "../../../../shared/infrastructure/security/JwtService.js";
import { AppExceptionFilter } from "../../../../nest/exception.filter.js";
import type { ExamAttemptStore, ExamAttemptView } from "../../types/index.js";

vi.mock("../../../../shared/utils/logger.js", () => ({
  createLogger: vi.fn(() => ({ info: vi.fn(), warn: vi.fn(), error: vi.fn() })),
}));

const stored: ExamAttemptView[] = [
  {
    id: "a1",
    level: 1,
    part: "reading",
    score: 18,
    total: 20,
    scaledScore: 90,
    completedAt: "2026-12-20T00:00:00.000Z",
    sittingId: null,
    misses: null,
  },
  {
    id: "a2",
    level: 2,
    part: "reading",
    score: 2,
    total: 20,
    scaledScore: 10,
    completedAt: "2026-12-21T00:00:00.000Z",
    sittingId: null,
    misses: null,
  },
];
const store: ExamAttemptStore = {
  create: async () => undefined,
  listByUser: async (userId) => (userId === "user-1" ? stored : []),
  listBySitting: async () => [],
};

let app: INestApplication;

beforeAll(async () => {
  const moduleRef = await Test.createTestingModule({
    controllers: [ExamPrepNestController],
    providers: [
      {
        provide: JwtService,
        useValue: {
          verifyAccessToken: (token: string) => ({ userId: token, email: `${token}@example.com` }),
        },
      },
      { provide: ExamAttemptService, useValue: new ExamAttemptService(store) },
      { provide: ExamSummaryService, useValue: {} },
      { provide: ExamMockService, useValue: {} },
    ],
  }).compile();
  app = moduleRef.createNestApplication();
  app.useGlobalFilters(new AppExceptionFilter());
  await app.init();
});

afterAll(async () => {
  await app.close();
});

const PREDICT = ROUTE_PATTERNS.examPrepPredictions;
const guestAttempt = {
  part: "listening",
  score: 12,
  total: 20,
  completedAt: "2026-12-22T00:00:00.000Z",
};

describe("POST /v1/exam-prep/predictions (Story 46-6)", () => {
  it("predicts a guest from the session-local attempts in the request", async () => {
    const res = await request(app.getHttpServer())
      .post(PREDICT)
      .send({ level: 1, attempts: [guestAttempt] })
      .expect(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.parts).toEqual([
      {
        part: "listening",
        status: "predicted",
        predictedScore: 60,
        band: "pass",
        basedOn: { score: 12, total: 20, completedAt: guestAttempt.completedAt },
      },
      { part: "reading", status: "none" },
    ]);
  });

  it("returns none for a guest with no attempts", async () => {
    const res = await request(app.getHttpServer()).post(PREDICT).send({ level: 1 }).expect(200);
    expect(res.body.data.parts.map((p: { status: string }) => p.status)).toEqual(["none", "none"]);
  });

  it("predicts a user from stored attempts at the level and ignores body attempts", async () => {
    const res = await request(app.getHttpServer())
      .post(PREDICT)
      .set("Authorization", "Bearer user-1")
      .send({ level: 1, attempts: [guestAttempt] })
      .expect(200);
    expect(res.body.data.parts).toEqual([
      { part: "listening", status: "none" },
      {
        part: "reading",
        status: "predicted",
        predictedScore: 90,
        band: "pass",
        basedOn: { score: 18, total: 20, completedAt: "2026-12-20T00:00:00.000Z" },
      },
    ]);
  });

  it.each([
    ["a missing body level", {}],
    ["an unknown level", { level: 9 }],
    ["non-array attempts", { level: 1, attempts: "x" }],
    ["an unknown part", { level: 1, attempts: [{ ...guestAttempt, part: "writing" }] }],
    ["a non-numeric score", { level: 1, attempts: [{ ...guestAttempt, score: "12" }] }],
  ])("fails fast with 400 for %s", async (_label, payload) => {
    const res = await request(app.getHttpServer()).post(PREDICT).send(payload).expect(400);
    expect(res.body.code).toBe("VALIDATION_ERROR");
    expect(res.body.message).toBe("Failed to predict exam score");
  });
});
