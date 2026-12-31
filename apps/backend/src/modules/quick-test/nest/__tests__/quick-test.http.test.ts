/**
 * @file apps/backend/src/modules/quick-test/nest/__tests__/quick-test.http.test.ts
 * @description Epic 55 / Story 55-6: hermetic HTTP tests for `GET /v1/quick-test/questions`, `POST .../submit` and
 *   `POST .../undo`. The real service runs over a fake store; JWT verification is mocked. Covers the public question
 *   read with no answer key, the guest 401 on write, the admin 403 on write, the 400 body rules, and the 404 undo.
 */
import { describe, it, expect, vi, beforeEach, beforeAll, afterAll } from "vitest";
import { Test } from "@nestjs/testing";
import type { INestApplication } from "@nestjs/common";
import request from "supertest";
import { QuickTestNestController } from "../quick-test-nest.controller.js";
import { QuickTestService } from "../../services/QuickTestService.js";
import { AppExceptionFilter } from "../../../../nest/exception.filter.js";
import { RequireAuthGuard } from "../../../../nest/guards/require-auth.guard.js";
import { DenyAdminStudyWriteGuard } from "../../../../nest/guards/deny-admin-study-write.guard.js";
import { JwtService } from "../../../../shared/infrastructure/security/JwtService.js";
import type { QuickTestStore } from "../../types/quick-test.js";

vi.mock("../../../../shared/utils/logger.js", () => ({
  createLogger: vi.fn(() => ({ info: vi.fn(), warn: vi.fn(), error: vi.fn() })),
}));

const QUESTIONS = [
  {
    id: "qt-01",
    position: 1,
    wordId: "w-1",
    chinese: "八",
    pinyin: "ba1",
    options: [
      { id: "a", meaning: "to fly" },
      { id: "b", meaning: "eight" },
    ],
    correctOptionId: "b",
  },
  {
    id: "qt-02",
    position: 2,
    wordId: "w-2",
    chinese: "冷",
    pinyin: "leng3",
    options: [
      { id: "a", meaning: "cold" },
      { id: "b", meaning: "thirsty" },
    ],
    correctOptionId: "a",
  },
];

describe("/v1/quick-test HTTP contract (hermetic)", () => {
  let app: INestApplication;
  const verifyAccessToken = vi.fn();
  const listQuestions = vi.fn();
  const recordSubmit = vi.fn();
  const findLatestSubmit = vi.fn();
  const undoSubmit = vi.fn();

  beforeAll(async () => {
    const store: QuickTestStore = {
      listQuestions,
      recordSubmit,
      findLatestSubmit,
      undoSubmit,
    } as never;
    const moduleRef = await Test.createTestingModule({
      controllers: [QuickTestNestController],
      providers: [
        { provide: QuickTestService, useFactory: () => new QuickTestService(store) },
        { provide: JwtService, useValue: { verifyAccessToken } },
        RequireAuthGuard,
        DenyAdminStudyWriteGuard,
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
    vi.clearAllMocks();
    listQuestions.mockResolvedValue(QUESTIONS);
    recordSubmit.mockResolvedValue({
      id: "sub-1",
      marks: [{ wordId: "w-1", created: true }],
      undone: false,
    });
    findLatestSubmit.mockResolvedValue(null);
    undoSubmit.mockResolvedValue(undefined);
    verifyAccessToken.mockReturnValue({ userId: "user-1", role: "LEARNER" });
  });

  function expectErrorEnvelope(res: request.Response, status: number, code: string): void {
    expect(res.status).toBe(status);
    expect(res.body).toEqual(expect.objectContaining({ code, requestId: expect.any(String) }));
    expect(Object.keys(res.body).sort()).toEqual(["code", "message", "requestId"]);
  }

  it("GET returns the questions to a guest without the answer key", async () => {
    const res = await request(app.getHttpServer()).get("/v1/quick-test/questions");

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.questions).toHaveLength(2);
    expect(JSON.stringify(res.body)).not.toContain("correctOptionId");
  });

  it("POST submit returns the marked words for a signed-in learner", async () => {
    const res = await request(app.getHttpServer())
      .post("/v1/quick-test/submit")
      .set("Authorization", "Bearer valid-token")
      .send({
        answers: [
          { questionId: "qt-01", optionId: "b" },
          { questionId: "qt-02", optionId: "b" },
        ],
      });

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      success: true,
      data: { submitId: "sub-1", total: 2, markedWordIds: ["w-1"] },
    });
  });

  it("POST submit is refused for a guest with 401 and writes nothing", async () => {
    const res = await request(app.getHttpServer())
      .post("/v1/quick-test/submit")
      .send({ answers: [{ questionId: "qt-01", optionId: "b" }] });

    expectErrorEnvelope(res, 401, "AUTH_REQUIRED");
    expect(recordSubmit).not.toHaveBeenCalled();
  });

  it("POST undo is refused for an admin with 403 and writes nothing", async () => {
    verifyAccessToken.mockReturnValue({ userId: "admin-1", role: "ADMIN" });
    const res = await request(app.getHttpServer())
      .post("/v1/quick-test/undo")
      .set("Authorization", "Bearer admin-token");

    expect(res.status).toBe(403);
    expect(undoSubmit).not.toHaveBeenCalled();
  });

  it("POST submit rejects a body that is not exactly { answers: [...] } with 400", async () => {
    const bad = [
      {},
      { answers: [] },
      { answers: "x" },
      { answers: [{ questionId: "qt-01" }] },
      { answers: [{ questionId: "", optionId: "a" }] },
      { answers: [{ questionId: "qt-01", optionId: "a" }], extra: true },
    ];
    for (const body of bad) {
      const res = await request(app.getHttpServer())
        .post("/v1/quick-test/submit")
        .set("Authorization", "Bearer valid-token")
        .send(body);
      expectErrorEnvelope(res, 400, "VALIDATION_ERROR");
    }
    expect(recordSubmit).not.toHaveBeenCalled();
  });

  it("POST submit maps a set that does not match the authored questions to 400", async () => {
    const res = await request(app.getHttpServer())
      .post("/v1/quick-test/submit")
      .set("Authorization", "Bearer valid-token")
      .send({ answers: [{ questionId: "qt-01", optionId: "b" }] });

    expectErrorEnvelope(res, 400, "VALIDATION_ERROR");
    expect(recordSubmit).not.toHaveBeenCalled();
  });

  it("POST undo returns 404 NOT_FOUND when there is no submit to undo", async () => {
    const res = await request(app.getHttpServer())
      .post("/v1/quick-test/undo")
      .set("Authorization", "Bearer valid-token");

    expectErrorEnvelope(res, 404, "NOT_FOUND");
    expect(res.body.message).toBe("Failed to undo quick test: no submit to undo");
  });

  it("POST undo reverses the last submit", async () => {
    findLatestSubmit.mockResolvedValue({
      id: "sub-1",
      marks: [{ wordId: "w-1", created: true }],
      undone: false,
    });
    const res = await request(app.getHttpServer())
      .post("/v1/quick-test/undo")
      .set("Authorization", "Bearer valid-token");

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      success: true,
      data: { submitId: "sub-1", unmarkedWordIds: ["w-1"] },
    });
    expect(undoSubmit).toHaveBeenCalledTimes(1);
  });
});
