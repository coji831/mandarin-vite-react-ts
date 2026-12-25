/**
 * @file apps/backend/src/modules/readers/nest/__tests__/readers-word-reveal.http.test.ts
 * @description HTTP contract for the Pinyin reveal tap (Epic 40 / Story 40-4),
 * `POST /v1/readers/words/:wordId/reveal`. The real controller, the real
 * `RequireAuthGuard` and the real `AppExceptionFilter` run; `ActivityService` is a
 * fake that records calls, so the test pins the boundary: a guest gets 401, a bad
 * body, query or wordId gets 400 and never reaches the writer, a valid tap answers
 * 204 after exactly one `pinyin_reveal_logged` write, and a failing writer still
 * answers 204 (best-effort).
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

/** Test-local structural shape: the one repository method the record path calls on insert. */
type ActivityInsertStore = { insert: (userId: string, event: unknown) => Promise<unknown> };
const { RequireAuthGuard } = await import("../../../../nest/guards/require-auth.guard.js");
const { AppExceptionFilter } = await import("../../../../nest/exception.filter.js");
const { JwtService } = await import("../../../../shared/infrastructure/security/JwtService.js");

const jwtService = new JwtService();
const record = vi.fn();
const assertWordExists = vi.fn();

describe("POST /v1/readers/words/:wordId/reveal (Epic 40 / Story 40-4)", () => {
  let app: INestApplication;
  let server: Server;
  let authHeader: string;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [ReadersNestController],
      providers: [
        { provide: ReadersService, useValue: { assertWordExists } },
        { provide: ActivityService, useValue: { record } },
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
    assertWordExists.mockResolvedValue(undefined);
  });

  const revealPath = ROUTE_PATTERNS.readersWordReveal("w_00001");

  it("a guest (no token) is rejected with 401 before the controller runs", async () => {
    const res = await request(server).post(revealPath).send({ surface: "reader" });

    expect(res.status).toBe(401);
    expect(record).not.toHaveBeenCalled();
  });

  it("a signed-in learner's tap answers 204 and writes one pinyin_reveal_logged event", async () => {
    const res = await request(server)
      .post(revealPath)
      .set("Authorization", authHeader)
      .send({ surface: "reader" });

    expect(res.status).toBe(204);
    expect(record).toHaveBeenCalledTimes(1);
    expect(record).toHaveBeenCalledWith("user-1", {
      type: "pinyin_reveal_logged",
      payload: { surface: "reader", itemId: "w_00001" },
    });
  });

  it.each([
    ["no body", undefined],
    ["an extra body field", { surface: "reader", itemId: "w_other" }],
    ["a missing surface", { itemId: "w_00001" }],
    ["a blank surface", { surface: "  " }],
  ])("rejects %s with 400 VALIDATION_ERROR and never writes", async (_label, body) => {
    const req = request(server).post(revealPath).set("Authorization", authHeader);
    const res = await (body === undefined ? req : req.send(body));

    expect(res.status).toBe(400);
    expect(res.body.code).toBe("VALIDATION_ERROR");
    expect(res.body.message).toBe("Failed to record reveal");
    expect(record).not.toHaveBeenCalled();
  });

  it("rejects a query string with 400 and never writes", async () => {
    const res = await request(server)
      .post(`${revealPath}?itemId=w_other`)
      .set("Authorization", authHeader)
      .send({ surface: "reader" });

    expect(res.status).toBe(400);
    expect(res.body.code).toBe("VALIDATION_ERROR");
    expect(record).not.toHaveBeenCalled();
  });

  it("rejects a malformed wordId with 400 before the writer is called", async () => {
    const res = await request(server)
      .post("/v1/readers/words/w.1/reveal")
      .set("Authorization", authHeader)
      .send({ surface: "reader" });

    expect(res.status).toBe(400);
    expect(res.body.code).toBe("VALIDATION_ERROR");
    expect(record).not.toHaveBeenCalled();
  });

  it("an unknown word id answers 404 NOT_FOUND and writes nothing", async () => {
    const { WordNotFoundError } = await import("../../types/readers-errors.js");
    assertWordExists.mockRejectedValue(new WordNotFoundError("w_99999"));

    const res = await request(server)
      .post(ROUTE_PATTERNS.readersWordReveal("w_99999"))
      .set("Authorization", authHeader)
      .send({ surface: "reader" });

    expect(res.status).toBe(404);
    expect(res.body.code).toBe("NOT_FOUND");
    expect(record).not.toHaveBeenCalled();
  });

  it("a failing event writer does not break the reveal: the learner still gets 204", async () => {
    // Real ActivityService over a repository whose insert rejects: record() absorbs
    // the persistence failure, so the HTTP reveal still answers 204.
    const insert = vi.fn().mockRejectedValue(new Error("activity writer unavailable"));
    const insertOnlyStore: ActivityInsertStore = { insert };
    const realActivity = new ActivityService(
      insertOnlyStore as unknown as ConstructorParameters<typeof ActivityService>[0],
    );
    const moduleRef = await Test.createTestingModule({
      controllers: [ReadersNestController],
      providers: [
        { provide: ReadersService, useValue: { assertWordExists } },
        { provide: ActivityService, useValue: realActivity },
        { provide: JwtService, useValue: jwtService },
        RequireAuthGuard,
      ],
    }).compile();
    const failingApp = moduleRef.createNestApplication();
    failingApp.useGlobalFilters(new AppExceptionFilter());
    await failingApp.init();

    try {
      const res = await request(failingApp.getHttpServer() as Server)
        .post(revealPath)
        .set("Authorization", authHeader)
        .send({ surface: "reader" });

      expect(res.status).toBe(204);
      await realActivity.drain();
      expect(insert).toHaveBeenCalledTimes(1);
    } finally {
      await failingApp.close();
    }
  });
});
