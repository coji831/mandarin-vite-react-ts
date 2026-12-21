/**
 * @file apps/backend/src/modules/exam-prep/nest/__tests__/exam-prep-nest.controller.test.ts
 * @description Hermetic HTTP tests for `ExamPrepNestController` (Epic 46 / Story 46-4): the
 *   `{ success, data }` envelope, fail-fast 400s, the 404 empty state, guest access and
 *   determinism over HTTP.
 */
import { describe, it, expect, vi, beforeAll, afterAll } from "vitest";
import { Test } from "@nestjs/testing";
import type { INestApplication } from "@nestjs/common";
import request from "supertest";
import { ROUTE_PATTERNS } from "@mandarin/shared-constants";
import { ExamPrepNestController } from "../exam-prep-nest.controller.js";
import { ExamMockService } from "../../services/ExamMockService.js";
import { DefaultSyllabusSource } from "../../services/DefaultSyllabusSource.js";
import { makePool } from "../../services/__tests__/test-pool.js";
import { ExamAttemptService } from "../../services/ExamAttemptService.js";
import { ExamSummaryService } from "../../services/ExamSummaryService.js";
import { JwtService } from "../../../../shared/infrastructure/security/JwtService.js";
import { AppExceptionFilter } from "../../../../nest/exception.filter.js";

vi.mock("../../../../shared/utils/logger.js", () => ({
  createLogger: vi.fn(() => ({ info: vi.fn(), warn: vi.fn(), error: vi.fn() })),
}));

const findAuthoredWords = vi.fn(async (level: number) => (level === 1 ? makePool(40) : []));
let app: INestApplication;

beforeAll(async () => {
  const moduleRef = await Test.createTestingModule({
    controllers: [ExamPrepNestController],
    providers: [
      { provide: JwtService, useValue: { verifyAccessToken: vi.fn() } },
      {
        provide: ExamAttemptService,
        useValue: new ExamAttemptService({ create: vi.fn(), listByUser: vi.fn() }),
      },
      { provide: ExamSummaryService, useValue: {} },
      {
        provide: ExamMockService,
        useFactory: () =>
          new ExamMockService({ findAuthoredWords }, new DefaultSyllabusSource(), () => 77),
      },
    ],
  }).compile();
  app = moduleRef.createNestApplication();
  app.useGlobalFilters(new AppExceptionFilter());
  await app.init();
});

afterAll(async () => {
  await app.close();
});

const START = ROUTE_PATTERNS.examPrepMockStart;
const SUBMIT = ROUTE_PATTERNS.examPrepMockSubmit;

describe("POST /v1/exam-prep/mocks/start (Story 46-4)", () => {
  it("serves a guest a { success, data } mock with no answer key", async () => {
    const res = await request(app.getHttpServer())
      .post(START)
      .send({ level: 1, part: "reading" })
      .expect(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toMatchObject({ level: 1, part: "reading", seed: 77 });
    expect(res.body.data.items).toHaveLength(20);
    expect(JSON.stringify(res.body)).not.toContain("correctOptionId");
  });

  it("is deterministic for a supplied seed", async () => {
    const send = () =>
      request(app.getHttpServer()).post(START).send({ level: 1, part: "listening", seed: 5 });
    const [a, b] = [await send(), await send()];
    expect(b.body).toEqual(a.body);
  });

  it("answers 404 for a part with no authored items", async () => {
    const res = await request(app.getHttpServer())
      .post(START)
      .send({ level: 3, part: "reading" })
      .expect(404);
    expect(res.body).toMatchObject({ code: "NOT_FOUND", message: "Failed to start mock exam" });
    expect(res.body.requestId).toBeDefined();
  });

  it.each([
    [{ level: 9, part: "reading" }],
    [{ level: "1", part: "reading" }],
    [{ level: 1, part: "speaking" }],
    [{ level: 1, part: "reading", seed: -1 }],
    [{ level: 1, part: "reading", seed: 1.5 }],
    [{ level: 1 }],
  ])("rejects invalid input %j with 400", async (body) => {
    const res = await request(app.getHttpServer()).post(START).send(body).expect(400);
    expect(res.body).toMatchObject({
      code: "VALIDATION_ERROR",
      message: "Failed to start mock exam",
    });
  });
});

describe("POST /v1/exam-prep/mocks/submit (Story 46-4)", () => {
  it("scores the answers for the re-assembled mock", async () => {
    const start = await request(app.getHttpServer())
      .post(START)
      .send({ level: 1, part: "reading", seed: 3 });
    const items = start.body.data.items as Array<{ itemId: string }>;
    const res = await request(app.getHttpServer())
      .post(SUBMIT)
      .send({ level: 1, part: "reading", seed: 3, answers: [] })
      .expect(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toMatchObject({
      total: items.length,
      correct: 0,
      scaledScore: 0,
      mockId: start.body.data.mockId,
    });
    const keyed = res.body.data.results[0] as { itemId: string; correctOptionId: string };
    const perfect = await request(app.getHttpServer())
      .post(SUBMIT)
      .send({
        level: 1,
        part: "reading",
        seed: 3,
        answers: res.body.data.results.map((r: typeof keyed) => ({
          itemId: r.itemId,
          optionId: r.correctOptionId,
        })),
      })
      .expect(200);
    expect(perfect.body.data.scaledScore).toBe(100);
  });

  it.each([
    [{ level: 1, part: "reading", answers: [] }],
    [{ level: 1, part: "reading", seed: 3, answers: "x" }],
    [{ level: 1, part: "reading", seed: 3, answers: [{ itemId: "w_1" }] }],
    [{ level: 1, part: "reading", seed: 3, answers: [{ itemId: "nope", optionId: "a" }] }],
  ])("rejects invalid input %j with 400", async (body) => {
    const res = await request(app.getHttpServer()).post(SUBMIT).send(body).expect(400);
    expect(res.body).toMatchObject({
      code: "VALIDATION_ERROR",
      message: "Failed to submit mock exam",
    });
  });

  it("answers 404 for an empty part", async () => {
    await request(app.getHttpServer())
      .post(SUBMIT)
      .send({ level: 4, part: "listening", seed: 1, answers: [] })
      .expect(404);
  });

  it("answers 500 INTERNAL_ERROR when the item source fails", async () => {
    findAuthoredWords.mockRejectedValueOnce(new Error("db down"));
    const res = await request(app.getHttpServer())
      .post(SUBMIT)
      .send({ level: 1, part: "reading", seed: 1, answers: [] })
      .expect(500);
    expect(res.body).toMatchObject({
      code: "INTERNAL_ERROR",
      message: "Failed to submit mock exam",
    });
  });
});
