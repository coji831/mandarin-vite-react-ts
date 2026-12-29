/**
 * @file apps/backend/src/modules/preferences/nest/__tests__/first-run-preference.http.test.ts
 * @description Epic 52 / Story 52-2: hermetic HTTP tests for `GET` and `PUT /v1/preferences/first-run`. The real service
 *   runs over a fake store, a fake track reader and a fake goal router; JWT verification is mocked. Covers the guest
 *   401, the admin 403 on write only, the skip that sets the standard track, and the skip that never replaces a track.
 */
import { describe, it, expect, vi, beforeEach, beforeAll, afterAll } from "vitest";
import { Test } from "@nestjs/testing";
import type { INestApplication } from "@nestjs/common";
import request from "supertest";
import { FirstRunPreferenceNestController } from "../first-run-preference-nest.controller.js";
import { FirstRunPreferenceService } from "../../services/FirstRunPreferenceService.js";
import { AppExceptionFilter } from "../../../../nest/exception.filter.js";
import { RequireAuthGuard } from "../../../../nest/guards/require-auth.guard.js";
import { DenyAdminStudyWriteGuard } from "../../../../nest/guards/deny-admin-study-write.guard.js";
import { JwtService } from "../../../../shared/infrastructure/security/JwtService.js";
import { SKIP_TRACK_ANSWERS } from "../../types/first-run-preference.js";

vi.mock("../../../../shared/utils/logger.js", () => ({
  createLogger: vi.fn(() => ({ info: vi.fn(), warn: vi.fn(), error: vi.fn() })),
}));

describe("/v1/preferences/first-run HTTP contract (hermetic)", () => {
  let app: INestApplication;
  const verifyAccessToken = vi.fn();
  const find = vi.fn();
  const setSkip = vi.fn();
  const getTrack = vi.fn();
  const decideForUser = vi.fn();

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [FirstRunPreferenceNestController],
      providers: [
        {
          provide: FirstRunPreferenceService,
          useFactory: () =>
            new FirstRunPreferenceService(
              { find, setSkip } as never,
              { getTrack } as never,
              { decideForUser } as never,
            ),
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
    find.mockResolvedValue({ startSkippedAt: null, toneCheckSkippedAt: null });
    setSkip.mockResolvedValue(undefined);
    getTrack.mockResolvedValue(null);
    decideForUser.mockResolvedValue({ track: "standard_hsk" });
    verifyAccessToken.mockReturnValue({ userId: "user-1", role: "LEARNER" });
  });

  function expectErrorEnvelope(res: request.Response, status: number, code: string): void {
    expect(res.status).toBe(status);
    expect(res.body).toEqual(expect.objectContaining({ code, requestId: expect.any(String) }));
    expect(Object.keys(res.body).sort()).toEqual(["code", "message", "requestId"]);
  }

  it("GET returns the plain skipped-step state for a signed-in learner", async () => {
    find.mockResolvedValue({ startSkippedAt: new Date(), toneCheckSkippedAt: null });

    const res = await request(app.getHttpServer())
      .get("/v1/preferences/first-run")
      .set("Authorization", "Bearer valid-token");

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ startSkipped: true, toneCheckSkipped: false });
  });

  it("GET for a guest is 401 AUTH_REQUIRED", async () => {
    const res = await request(app.getHttpServer()).get("/v1/preferences/first-run");
    expectErrorEnvelope(res, 401, "AUTH_REQUIRED");
    expect(find).not.toHaveBeenCalled();
  });

  it("PUT start skip on an account with no track sets the standard HSK track and records the skip", async () => {
    const res = await request(app.getHttpServer())
      .put("/v1/preferences/first-run")
      .set("Authorization", "Bearer valid-token")
      .send({ step: "start", skipped: true });

    expect(res.status).toBe(200);
    expect(decideForUser).toHaveBeenCalledWith("user-1", SKIP_TRACK_ANSWERS);
    expect(setSkip).toHaveBeenCalledWith("user-1", "start", expect.any(Date));
  });

  it("PUT start skip never replaces a track the account already has", async () => {
    getTrack.mockResolvedValue("fast_casual");

    const res = await request(app.getHttpServer())
      .put("/v1/preferences/first-run")
      .set("Authorization", "Bearer valid-token")
      .send({ step: "start", skipped: true });

    expect(res.status).toBe(200);
    expect(decideForUser).not.toHaveBeenCalled();
    expect(setSkip).toHaveBeenCalledWith("user-1", "start", expect.any(Date));
  });

  it("PUT tone-check skip records the skip and does not touch the track", async () => {
    const res = await request(app.getHttpServer())
      .put("/v1/preferences/first-run")
      .set("Authorization", "Bearer valid-token")
      .send({ step: "toneCheck", skipped: true });

    expect(res.status).toBe(200);
    expect(decideForUser).not.toHaveBeenCalled();
    expect(setSkip).toHaveBeenCalledWith("user-1", "toneCheck", expect.any(Date));
  });

  it("PUT clears one step with skipped false and writes null", async () => {
    const res = await request(app.getHttpServer())
      .put("/v1/preferences/first-run")
      .set("Authorization", "Bearer valid-token")
      .send({ step: "toneCheck", skipped: false });

    expect(res.status).toBe(200);
    expect(setSkip).toHaveBeenCalledWith("user-1", "toneCheck", null);
  });

  it("PUT for an admin token is 403 FORBIDDEN and writes nothing", async () => {
    verifyAccessToken.mockReturnValue({ userId: "admin-1", role: "ADMIN" });

    const res = await request(app.getHttpServer())
      .put("/v1/preferences/first-run")
      .set("Authorization", "Bearer admin-token")
      .send({ step: "start", skipped: true });

    expectErrorEnvelope(res, 403, "FORBIDDEN");
    expect(decideForUser).not.toHaveBeenCalled();
    expect(setSkip).not.toHaveBeenCalled();
  });

  it("GET for an admin token is still allowed (refusal is on write only)", async () => {
    verifyAccessToken.mockReturnValue({ userId: "admin-1", role: "ADMIN" });

    const res = await request(app.getHttpServer())
      .get("/v1/preferences/first-run")
      .set("Authorization", "Bearer admin-token");

    expect(res.status).toBe(200);
  });

  it("PUT with an invalid body is 400 VALIDATION_ERROR and writes nothing", async () => {
    const res = await request(app.getHttpServer())
      .put("/v1/preferences/first-run")
      .set("Authorization", "Bearer valid-token")
      .send({ step: "start" });

    expectErrorEnvelope(res, 400, "VALIDATION_ERROR");
    expect(setSkip).not.toHaveBeenCalled();
    expect(decideForUser).not.toHaveBeenCalled();
  });

  it("PUT when the track write fails is 500 and no skip flag is written", async () => {
    decideForUser.mockRejectedValue(new Error("db down"));

    const res = await request(app.getHttpServer())
      .put("/v1/preferences/first-run")
      .set("Authorization", "Bearer valid-token")
      .send({ step: "start", skipped: true });

    expectErrorEnvelope(res, 500, "INTERNAL_ERROR");
    expect(setSkip).not.toHaveBeenCalled();
  });
});
