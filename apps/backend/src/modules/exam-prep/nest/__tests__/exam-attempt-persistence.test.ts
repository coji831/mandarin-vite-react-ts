/**
 * @file apps/backend/src/modules/exam-prep/nest/__tests__/exam-attempt-persistence.test.ts
 * @description Story 46-5: a registered submit persists one attempt, a guest submit writes nothing,
 *   a failed write still returns the score with a retryable flag, and the history route is
 *   authenticated (guest 401). Real guards, a fake `JwtService`, an in-memory store.
 */
import { describe, it, expect, vi, beforeAll, afterAll, beforeEach } from "vitest";
import { Test } from "@nestjs/testing";
import type { INestApplication } from "@nestjs/common";
import request from "supertest";
import { ROUTE_PATTERNS } from "@mandarin/shared-constants";
import { ExamPrepNestController } from "../exam-prep-nest.controller.js";
import { ExamMockService } from "../../services/ExamMockService.js";
import { ExamAttemptService } from "../../services/ExamAttemptService.js";
import { ExamSummaryService } from "../../services/ExamSummaryService.js";
import { DefaultSyllabusSource } from "../../services/DefaultSyllabusSource.js";
import { makePool } from "../../services/__tests__/test-pool.js";
import { JwtService } from "../../../../shared/infrastructure/security/JwtService.js";
import { AppExceptionFilter } from "../../../../nest/exception.filter.js";
import type { ExamAttemptStore, ExamAttemptView, NewExamAttempt } from "../../types/index.js";

vi.mock("../../../../shared/utils/logger.js", () => ({
  createLogger: vi.fn(() => ({ info: vi.fn(), warn: vi.fn(), error: vi.fn() })),
}));

class MemoryStore implements ExamAttemptStore {
  rows: NewExamAttempt[] = [];
  failNext = false;
  async create(attempt: NewExamAttempt): Promise<void> {
    if (this.failNext) throw new Error("db down");
    this.rows.push(attempt);
  }
  async listByUser(userId: string, limit: number): Promise<ExamAttemptView[]> {
    return this.rows
      .filter((row) => row.userId === userId)
      .slice(0, limit)
      .map((row, index) => ({
        id: `a${index}`,
        level: row.level,
        part: row.part,
        score: row.score,
        total: row.total,
        scaledScore: Math.round((row.score / row.total) * 100),
        completedAt: "2026-12-22T00:00:00.000Z",
      }));
  }
}

const store = new MemoryStore();
let app: INestApplication;

beforeAll(async () => {
  const moduleRef = await Test.createTestingModule({
    controllers: [ExamPrepNestController],
    providers: [
      {
        provide: JwtService,
        useValue: {
          verifyAccessToken: (token: string) => {
            if (token === "bad") throw new Error("invalid");
            return { userId: token, email: `${token}@example.com` };
          },
        },
      },
      { provide: ExamAttemptService, useValue: new ExamAttemptService(store) },
      { provide: ExamSummaryService, useValue: {} },
      {
        provide: ExamMockService,
        useFactory: () =>
          new ExamMockService(
            { findAuthoredWords: async () => makePool(40) },
            new DefaultSyllabusSource(),
            () => 9,
          ),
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

beforeEach(() => {
  store.rows = [];
  store.failNext = false;
});

const SUBMIT = ROUTE_PATTERNS.examPrepMockSubmit;
const ATTEMPTS = ROUTE_PATTERNS.examPrepAttempts;
const body = { level: 1, seed: 4, answers: [] };

describe("POST /v1/exam-prep/mocks/submit persistence (Story 46-5)", () => {
  it("persists one attempt per part for an authenticated user and returns the whole mock's score", async () => {
    const res = await request(app.getHttpServer())
      .post(SUBMIT)
      .set("Authorization", "Bearer user-1")
      .send(body)
      .expect(200);
    expect(res.body.data.persistence).toEqual({ saved: true, retryable: false });
    expect(res.body.data.total).toBe(40);
    expect(store.rows).toEqual([
      { userId: "user-1", level: 1, part: "listening", score: 0, total: 20 },
      { userId: "user-1", level: 1, part: "reading", score: 0, total: 20 },
    ]);
  });

  it("returns the score for a guest and writes nothing", async () => {
    const res = await request(app.getHttpServer()).post(SUBMIT).send(body).expect(200);
    expect(res.body.data.persistence).toEqual({ saved: false, retryable: false });
    expect(res.body.data.scaledScore).toBe(0);
    expect(store.rows).toHaveLength(0);
  });

  it("treats a bad token as a guest: score returned, nothing written", async () => {
    const res = await request(app.getHttpServer())
      .post(SUBMIT)
      .set("Authorization", "Bearer bad")
      .send(body)
      .expect(200);
    expect(res.body.data.persistence.saved).toBe(false);
    expect(store.rows).toHaveLength(0);
  });

  it("returns the score with a retryable flag when the write fails (no 500)", async () => {
    store.failNext = true;
    const res = await request(app.getHttpServer())
      .post(SUBMIT)
      .set("Authorization", "Bearer user-1")
      .send(body)
      .expect(200);
    expect(res.body.data.persistence).toEqual({ saved: false, retryable: true });
    expect(res.body.data.total).toBe(40);
  });

  it("does not persist an invalid submit", async () => {
    await request(app.getHttpServer())
      .post(SUBMIT)
      .set("Authorization", "Bearer user-1")
      .send({ level: 9 })
      .expect(400);
    expect(store.rows).toHaveLength(0);
  });
});

describe("GET /v1/exam-prep/attempts (Story 46-5)", () => {
  it("answers a guest with 401", async () => {
    const res = await request(app.getHttpServer()).get(ATTEMPTS).expect(401);
    expect(res.body.code).toBe("AUTH_REQUIRED");
  });

  it("returns only the caller's attempts in the { success, data } envelope", async () => {
    await request(app.getHttpServer())
      .post(SUBMIT)
      .set("Authorization", "Bearer user-1")
      .send(body);
    await request(app.getHttpServer())
      .post(SUBMIT)
      .set("Authorization", "Bearer user-2")
      .send(body);
    const res = await request(app.getHttpServer())
      .get(ATTEMPTS)
      .set("Authorization", "Bearer user-1")
      .expect(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toHaveLength(2);
    expect(res.body.data).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ level: 1, part: "listening", score: 0, total: 20 }),
        expect.objectContaining({ level: 1, part: "reading", score: 0, total: 20 }),
      ]),
    );
  });
});
