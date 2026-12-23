/**
 * @file apps/backend/src/modules/release-flags/__tests__/release-flag-router.test.ts
 * @description Epic 48 / Story 48-4 (AC2, AC9): HTTP tests for flag evaluation at the router. A probe
 *   controller carries `@RequireReleaseFlag` and runs behind a stand-in auth guard that attaches
 *   `req.user` the way the real guards do. Covers: OFF and ON responses, cohort membership, rollback
 *   (disable), guests, a failing read (fail closed), and that client-supplied flag or user values
 *   never unlock a surface.
 */
import { describe, it, expect, vi, beforeAll, afterAll, beforeEach } from "vitest";
import { Test } from "@nestjs/testing";
import {
  Controller,
  Get,
  Injectable,
  UseGuards,
  type CanActivate,
  type ExecutionContext,
  type INestApplication,
} from "@nestjs/common";
import request from "supertest";

vi.mock("../../../shared/utils/logger.js", () => ({
  createLogger: vi.fn(() => ({ info: vi.fn(), warn: vi.fn(), error: vi.fn(), debug: vi.fn() })),
}));

import { AppExceptionFilter } from "../../../nest/exception.filter.js";
import { ReleaseFlagEvaluator } from "../services/release-flag.evaluator.js";
import type { ReleaseFlagRepository } from "../repositories/release-flag.repository.js";
import { ReleaseFlagGuard } from "../nest/release-flag.guard.js";
import { RequireReleaseFlag } from "../nest/release-flag.decorator.js";
import type { ReleaseFlagRow } from "../types/release-flags.js";

/** The user the stand-in auth guard attaches; null means a guest request. */
let currentUserId: string | null = null;
const rows = new Map<string, ReleaseFlagRow>();
const findByKey = vi.fn(async (key: string) => rows.get(key) ?? null);

/** Stand-in for the verified-token guards: attaches `req.user` from the test's current user only. */
@Injectable()
class StandInAuthGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest<{ user?: { userId: string } }>();
    if (currentUserId) {
      req.user = { userId: currentUserId };
    }
    return true;
  }
}

@Controller("v1/release-flag-probe")
class ReleaseFlagProbeController {
  @Get("pivot")
  @UseGuards(StandInAuthGuard, ReleaseFlagGuard)
  @RequireReleaseFlag("month4_pivot_enabled")
  pivot() {
    return { surface: "pivot" };
  }

  /** `writing_surface_enabled` is guest policy `off`: a guest is refused whatever the row says. */
  @Get("writing")
  @UseGuards(StandInAuthGuard, ReleaseFlagGuard)
  @RequireReleaseFlag("writing_surface_enabled")
  writing() {
    return { surface: "writing" };
  }
}

describe("release flags at the router (Epic 48 / Story 48-4, AC2 + AC9)", () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [ReleaseFlagProbeController],
      providers: [
        StandInAuthGuard,
        ReleaseFlagGuard,
        {
          provide: ReleaseFlagEvaluator,
          useFactory: () =>
            new ReleaseFlagEvaluator({ findByKey } as unknown as ReleaseFlagRepository),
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
    rows.clear();
    currentUserId = "user-1";
    findByKey.mockClear();
  });

  const probe = (query: string = "") =>
    request(app.getHttpServer()).get(`/v1/release-flag-probe/pivot${query}`);

  it("refuses with 404 when the flag has no row", async () => {
    const res = await probe();
    expect(res.status).toBe(404);
    expect(res.body).toMatchObject({ code: "NOT_FOUND" });
  });

  it("allows the request when the flag is on for every signed-in learner", async () => {
    rows.set("month4_pivot_enabled", {
      flagKey: "month4_pivot_enabled",
      isEnabled: true,
      rolloutCohort: [],
    });
    const res = await probe();
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ surface: "pivot" });
  });

  it("allows only cohort members when the flag names a cohort", async () => {
    rows.set("month4_pivot_enabled", {
      flagKey: "month4_pivot_enabled",
      isEnabled: true,
      rolloutCohort: ["user-2"],
    });
    expect((await probe()).status).toBe(404);
    currentUserId = "user-2";
    expect((await probe()).status).toBe(200);
  });

  it("returns the prior behaviour (404) as soon as the flag is turned off, with no deploy", async () => {
    rows.set("month4_pivot_enabled", {
      flagKey: "month4_pivot_enabled",
      isEnabled: true,
      rolloutCohort: [],
    });
    expect((await probe()).status).toBe(200);
    rows.set("month4_pivot_enabled", {
      flagKey: "month4_pivot_enabled",
      isEnabled: false,
      rolloutCohort: [],
    });
    expect((await probe()).status).toBe(404);
  });

  it("refuses a guest even when the flag is on for every signed-in learner", async () => {
    rows.set("writing_surface_enabled", {
      flagKey: "writing_surface_enabled",
      isEnabled: true,
      rolloutCohort: [],
    });
    currentUserId = null;
    expect((await request(app.getHttpServer()).get("/v1/release-flag-probe/writing")).status).toBe(
      404,
    );
  });

  it("serves a guest on a follow key (pivot) the row value: 200 when ON for everyone", async () => {
    rows.set("month4_pivot_enabled", {
      flagKey: "month4_pivot_enabled",
      isEnabled: true,
      rolloutCohort: [],
    });
    currentUserId = null;
    expect((await probe()).status).toBe(200);
  });

  it("refuses a guest on a follow key (pivot) when the row is OFF", async () => {
    rows.set("month4_pivot_enabled", {
      flagKey: "month4_pivot_enabled",
      isEnabled: false,
      rolloutCohort: [],
    });
    currentUserId = null;
    expect((await probe()).status).toBe(404);
  });

  it("fails closed with 404 when the flag read throws", async () => {
    findByKey.mockRejectedValueOnce(new Error("connection reset"));
    rows.set("month4_pivot_enabled", {
      flagKey: "month4_pivot_enabled",
      isEnabled: true,
      rolloutCohort: [],
    });
    expect((await probe()).status).toBe(404);
  });

  it("does not unlock a surface from a client-supplied flag header, query or user id", async () => {
    expect(findByKey).not.toHaveBeenCalled();
    const res = await request(app.getHttpServer())
      .get("/v1/release-flag-probe/pivot?month4_pivot_enabled=true&userId=user-2")
      .set("x-release-flags", JSON.stringify({ month4_pivot_enabled: true }))
      .set("x-user-id", "user-2");
    expect(res.status).toBe(404);
    expect(findByKey).toHaveBeenCalledWith("month4_pivot_enabled");
  });

  it("keeps a server-side OFF even when the client claims the flag is on and sends a cohort user id", async () => {
    rows.set("month4_pivot_enabled", {
      flagKey: "month4_pivot_enabled",
      isEnabled: false,
      rolloutCohort: ["user-1"],
    });
    const res = await request(app.getHttpServer())
      .get("/v1/release-flag-probe/pivot")
      .set("x-release-flags", JSON.stringify({ month4_pivot_enabled: true }));
    expect(res.status).toBe(404);
  });
});
