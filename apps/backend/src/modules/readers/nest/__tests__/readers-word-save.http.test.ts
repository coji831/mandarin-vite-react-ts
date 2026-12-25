/**
 * @file apps/backend/src/modules/readers/nest/__tests__/readers-word-save.http.test.ts
 * @description HTTP contract for the reader one-tap save (Epic 39 / Story 39-3 save path),
 * `POST /v1/readers/words/:wordId/save`. The real controller, the real `RequireAuthGuard`
 * and the real `AppExceptionFilter` run; the service is a fake, so the test pins the
 * boundary: a guest gets 401, a client-supplied dimension (body or query) gets 400, the
 * dimension is never read from the request, and every error uses the `code`/`message`
 * envelope with the "Failed to save word" message.
 */
import { describe, it, expect, beforeAll, afterAll, beforeEach, vi } from "vitest";
import type { Server } from "node:http";
import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import request from "supertest";
import { ROUTE_PATTERNS } from "@mandarin/shared-constants";

vi.mock("../../../../shared/utils/logger.js", () => ({
  createLogger: vi.fn(() => ({ info: vi.fn(), warn: vi.fn(), error: vi.fn() })),
}));

process.env.REDIS_URL = "";
process.env.DATABASE_URL = process.env.DATABASE_URL ?? "postgresql://localhost:5432/test";
process.env.JWT_ACCESS_SECRET = process.env.JWT_ACCESS_SECRET ?? "test-jwt-secret-for-unit-tests";
process.env.JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET ?? "test-jwt-refresh-secret";

const { ReadersNestController } = await import("../readers-nest.controller.js");
const { ReadersService } = await import("../../services/ReadersService.js");
const { ActivityService } = await import("../../../activity/index.js");
const { WordNotFoundError, ValidationError } = await import("../../types/readers-errors.js");
const { RequireAuthGuard } = await import("../../../../nest/guards/require-auth.guard.js");
const { AppExceptionFilter } = await import("../../../../nest/exception.filter.js");
const { JwtService } = await import("../../../../shared/infrastructure/security/JwtService.js");

const jwtService = new JwtService();
const saveWord = vi.fn();

describe("POST /v1/readers/words/:wordId/save (Epic 39 / Story 39-3)", () => {
  let app: INestApplication;
  let server: Server;
  let authHeader: string;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [ReadersNestController],
      providers: [
        { provide: ReadersService, useValue: { saveWord } },
        { provide: ActivityService, useValue: { record: vi.fn() } },
        { provide: JwtService, useValue: jwtService },
        RequireAuthGuard,
      ],
    }).compile();

    app = moduleRef.createNestApplication();
    app.useGlobalFilters(new AppExceptionFilter());
    await app.init();
    server = app.getHttpServer() as Server;
    authHeader = `Bearer ${jwtService.generateAccessToken("user-1")}`;
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(() => {
    vi.clearAllMocks();
    saveWord.mockResolvedValue({ wordId: "w_00001", saveDimension: "digital_recognition" });
  });

  const savePath = ROUTE_PATTERNS.readersWordSave("w_00001");

  it("a guest (no token) is rejected with 401 before the controller runs", async () => {
    const res = await request(server).post(savePath).send({});

    expect(res.status).toBe(401);
    expect(saveWord).not.toHaveBeenCalled();
  });

  it("a signed-in learner saves the word; the service is called with the caller id and the wordId only", async () => {
    const res = await request(server).post(savePath).set("Authorization", authHeader).send({});

    expect(res.status).toBe(200);
    expect(res.body.data).toEqual({ wordId: "w_00001", saveDimension: "digital_recognition" });
    expect(saveWord).toHaveBeenCalledWith("user-1", "w_00001");
  });

  it.each([
    ["a skillDimension body field", { skillDimension: "audio_spoken" }],
    ["a saveDimension body field", { saveDimension: "digital_recognition" }],
    ["any other body field", { itemType: "word" }],
  ])("rejects %s with 400 and never calls the service", async (_label, body) => {
    const res = await request(server).post(savePath).set("Authorization", authHeader).send(body);

    expect(res.status).toBe(400);
    expect(res.body.code).toBe("VALIDATION_ERROR");
    expect(res.body.message).toBe("Failed to save word");
    expect(saveWord).not.toHaveBeenCalled();
  });

  it("rejects a client-supplied dimension in the query string with 400", async () => {
    const res = await request(server)
      .post(`${savePath}?skillDimension=audio_spoken`)
      .set("Authorization", authHeader)
      .send({});

    expect(res.status).toBe(400);
    expect(res.body.code).toBe("VALIDATION_ERROR");
    expect(saveWord).not.toHaveBeenCalled();
  });

  it("rejects a malformed wordId with 400 before the service is called", async () => {
    const res = await request(server)
      .post("/v1/readers/words/w.1/save")
      .set("Authorization", authHeader)
      .send({});

    expect(res.status).toBe(400);
    expect(res.body.code).toBe("VALIDATION_ERROR");
    expect(saveWord).not.toHaveBeenCalled();
  });

  it("an unknown wordId gives 404 NOT_FOUND in the error format", async () => {
    saveWord.mockRejectedValue(new WordNotFoundError("w_missing"));

    const res = await request(server)
      .post(ROUTE_PATTERNS.readersWordSave("w_missing"))
      .set("Authorization", authHeader)
      .send({});

    expect(res.status).toBe(404);
    expect(res.body.code).toBe("NOT_FOUND");
    expect(res.body.message).toBe("Failed to save word");
  });

  it("a learner with no track chosen gets 400 VALIDATION_ERROR", async () => {
    saveWord.mockRejectedValue(new ValidationError("a learner track must be chosen"));

    const res = await request(server).post(savePath).set("Authorization", authHeader).send({});

    expect(res.status).toBe(400);
    expect(res.body.code).toBe("VALIDATION_ERROR");
    expect(res.body.message).toBe("Failed to save word");
  });

  it("an unexpected failure gives 500 INTERNAL_ERROR in the error format", async () => {
    saveWord.mockRejectedValue(new Error("database unavailable"));

    const res = await request(server).post(savePath).set("Authorization", authHeader).send({});

    expect(res.status).toBe(500);
    expect(res.body.code).toBe("INTERNAL_ERROR");
    expect(res.body.message).toBe("Failed to save word");
  });
});
