/**
 * @file apps/backend/src/modules/activity/__tests__/activity-sink-non-blocking.http.test.ts
 * @description Epic 48 / Story 48-5 (AC3, ADR-06): every telemetry write except `review_rating` is
 *   non-blocking. A probe route on a real Nest app calls the real `ActivityService.record`, and the
 *   sink behind it (the `ActivityEvent` repository) is a hostile fake:
 *   - a sink that rejects: the request still returns 200 inside the budget, and the failure is logged;
 *   - a sink that never settles: the request still returns 200 inside the budget.
 *
 *   The probe awaits whatever `record` returns, the way a careless caller might. If `record` ever hands
 *   back the write promise, the probe waits on the never-settling sink, the request times out, and the
 *   test fails. That is the guard for "the sink is awaited".
 */
import { describe, it, expect, beforeAll, afterAll, beforeEach, afterEach, vi } from "vitest";
import type { MockInstance } from "vitest";
import { performance } from "node:perf_hooks";
import { Controller, HttpCode, Inject, Post } from "@nestjs/common";
import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import request from "supertest";
import type { ActivityEventInput } from "@mandarin/shared-types";
import { ActivityService } from "../services/ActivityService.js";
import type { ActivityEventRepository } from "../repositories/ActivityEventRepository.js";

/** Local in-process budget for one request that carries a telemetry write (ADR-06, AC3). */
const REQUEST_BUDGET_MS = 200;
/** Hard ceiling for supertest, so a blocked request fails fast instead of hanging the run. */
const HANG_CEILING_MS = 2000;

const SINK_FAILURE = "forced telemetry sink failure";

/** The sink the service writes to. Its behaviour is switched per test; it is never a real database. */
const sink = {
  insert: vi.fn<(userId: string, event: ActivityEventInput) => Promise<unknown>>(),
};

@Controller("v1/activity-sink-probe")
class ActivitySinkProbeController {
  constructor(@Inject(ActivityService) private readonly activity: ActivityService) {}

  @Post("account-registered")
  @HttpCode(200)
  async register(): Promise<{ ok: true }> {
    // Awaited on purpose: see the file header. `record` is `void`; an awaited write would show here.
    await this.activity.record("probe-user", { type: "account_registered", payload: {} });
    return { ok: true };
  }
}

describe("telemetry writes never block a request (Epic 48 / Story 48-5, AC3, ADR-06)", () => {
  let app: INestApplication;
  let activity: ActivityService;
  let stderrSpy: MockInstance;

  const post = () =>
    request(app.getHttpServer()).post("/v1/activity-sink-probe/account-registered").timeout({
      response: HANG_CEILING_MS,
      deadline: HANG_CEILING_MS,
    });

  /** Time one request end to end, in milliseconds. */
  async function timed(): Promise<{ status: number; elapsedMs: number }> {
    const started = performance.now();
    const res = await post();
    return { status: res.status, elapsedMs: performance.now() - started };
  }

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [ActivitySinkProbeController],
      providers: [
        {
          provide: ActivityService,
          useFactory: () => new ActivityService(sink as unknown as ActivityEventRepository),
        },
      ],
    }).compile();

    app = moduleRef.createNestApplication({ logger: false });
    await app.init();
    activity = app.get(ActivityService);

    // Warm-up: the first request pays for the HTTP server and the route, not for the write path.
    sink.insert.mockResolvedValue({});
    await post();
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(() => {
    sink.insert.mockReset();
    stderrSpy = vi.spyOn(process.stderr, "write").mockImplementation(() => true);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("control: a healthy sink returns 200 inside the budget", async () => {
    sink.insert.mockResolvedValue({});

    const { status, elapsedMs } = await timed();

    expect(status).toBe(200);
    expect(elapsedMs).toBeLessThan(REQUEST_BUDGET_MS);
    await activity.drain();
    expect(sink.insert).toHaveBeenCalledTimes(1);
  });

  it("a sink that throws does not fail or slow the request, and the failure is logged", async () => {
    sink.insert.mockRejectedValue(new Error(SINK_FAILURE));

    const { status, elapsedMs } = await timed();

    expect(status).toBe(200);
    expect(elapsedMs).toBeLessThan(REQUEST_BUDGET_MS);

    // The write rejection is swallowed by the service and logged; drain resolves without rethrowing.
    await expect(activity.drain()).resolves.toBeUndefined();
    expect(sink.insert).toHaveBeenCalledTimes(1);
    const logged = stderrSpy.mock.calls.map((call) => String(call[0])).join("");
    expect(logged).toContain("Failed to persist activity event");
  });

  it("a sink that never settles does not hold the request past the budget", async () => {
    sink.insert.mockImplementation(() => new Promise<never>(() => {}));

    const { status, elapsedMs } = await timed();

    expect(status).toBe(200);
    expect(elapsedMs).toBeLessThan(REQUEST_BUDGET_MS);
    expect(sink.insert).toHaveBeenCalledTimes(1);
  });

  it("a burst of requests against a never-settling sink each completes inside the budget", async () => {
    sink.insert.mockImplementation(() => new Promise<never>(() => {}));

    for (let i = 0; i < 10; i += 1) {
      const { status, elapsedMs } = await timed();
      expect(status).toBe(200);
      expect(elapsedMs).toBeLessThan(REQUEST_BUDGET_MS);
    }
    expect(sink.insert).toHaveBeenCalledTimes(10);
  });
});
