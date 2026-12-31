/**
 * @file apps/backend/src/modules/hsk-goal/nest/__tests__/hsk-goal.http.test.ts
 * @description Epic 55 / Story 55-2: hermetic HTTP tests for `GET` and `PUT /v1/hsk/goal`. The real service runs over a
 *   fake store; JWT verification is mocked. Covers the guest 401, the admin 403 on write only, the level 1 or 2 rule
 *   (400 for 0, 3, a string, an extra field) and the null read for a learner with no goal.
 */
import { describe, it, expect, vi, beforeEach, beforeAll, afterAll } from "vitest";
import { Test } from "@nestjs/testing";
import type { INestApplication } from "@nestjs/common";
import request from "supertest";
import { HskGoalNestController } from "../hsk-goal-nest.controller.js";
import { HskGoalService } from "../../services/HskGoalService.js";
import { AppExceptionFilter } from "../../../../nest/exception.filter.js";
import { RequireAuthGuard } from "../../../../nest/guards/require-auth.guard.js";
import { DenyAdminStudyWriteGuard } from "../../../../nest/guards/deny-admin-study-write.guard.js";
import { JwtService } from "../../../../shared/infrastructure/security/JwtService.js";

vi.mock("../../../../shared/utils/logger.js", () => ({
  createLogger: vi.fn(() => ({ info: vi.fn(), warn: vi.fn(), error: vi.fn() })),
}));

describe("/v1/hsk/goal HTTP contract (hermetic)", () => {
  let app: INestApplication;
  const verifyAccessToken = vi.fn();
  const find = vi.fn();
  const save = vi.fn();

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [HskGoalNestController],
      providers: [
        {
          provide: HskGoalService,
          useFactory: () => new HskGoalService({ find, save } as never),
        },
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
    find.mockResolvedValue(null);
    save.mockResolvedValue(undefined);
    verifyAccessToken.mockReturnValue({ userId: "user-1", role: "LEARNER" });
  });

  function expectErrorEnvelope(res: request.Response, status: number, code: string): void {
    expect(res.status).toBe(status);
    expect(res.body).toEqual(expect.objectContaining({ code, requestId: expect.any(String) }));
    expect(Object.keys(res.body).sort()).toEqual(["code", "message", "requestId"]);
  }

  it("GET returns a null level for a learner with no goal", async () => {
    const res = await request(app.getHttpServer())
      .get("/v1/hsk/goal")
      .set("Authorization", "Bearer valid-token");

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ success: true, data: { level: null } });
    expect(find).toHaveBeenCalledWith("user-1");
  });

  it("GET returns the stored level", async () => {
    find.mockResolvedValue(2);

    const res = await request(app.getHttpServer())
      .get("/v1/hsk/goal")
      .set("Authorization", "Bearer valid-token");

    expect(res.body).toEqual({ success: true, data: { level: 2 } });
  });

  it("GET refuses a guest with 401 before the handler runs", async () => {
    const res = await request(app.getHttpServer()).get("/v1/hsk/goal");

    expectErrorEnvelope(res, 401, "AUTH_REQUIRED");
    expect(find).not.toHaveBeenCalled();
  });

  it("PUT saves level 1 or 2 and returns it", async () => {
    const res = await request(app.getHttpServer())
      .put("/v1/hsk/goal")
      .set("Authorization", "Bearer valid-token")
      .send({ level: 1 });

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ success: true, data: { level: 1 } });
    expect(save).toHaveBeenCalledWith("user-1", 1);
  });

  it.each([
    [{ level: 0 }],
    [{ level: 3 }],
    [{ level: 6 }],
    [{ level: "2" }],
    [{}],
    [{ level: 1, extra: true }],
  ])("PUT refuses %j with 400 VALIDATION_ERROR and saves nothing", async (body) => {
    const res = await request(app.getHttpServer())
      .put("/v1/hsk/goal")
      .set("Authorization", "Bearer valid-token")
      .send(body);

    expectErrorEnvelope(res, 400, "VALIDATION_ERROR");
    expect(save).not.toHaveBeenCalled();
  });

  it("PUT refuses a guest with 401 before the handler runs", async () => {
    const res = await request(app.getHttpServer()).put("/v1/hsk/goal").send({ level: 1 });

    expectErrorEnvelope(res, 401, "AUTH_REQUIRED");
    expect(save).not.toHaveBeenCalled();
  });

  it("PUT refuses an admin token with 403 and saves nothing", async () => {
    verifyAccessToken.mockReturnValue({ userId: "admin-1", role: "ADMIN" });

    const res = await request(app.getHttpServer())
      .put("/v1/hsk/goal")
      .set("Authorization", "Bearer admin-token")
      .send({ level: 1 });

    expectErrorEnvelope(res, 403, "FORBIDDEN");
    expect(save).not.toHaveBeenCalled();
  });
});
