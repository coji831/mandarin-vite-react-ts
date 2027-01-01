/**
 * @file apps/backend/tests/integration/flag-off-orphan.test.ts
 * @description Epic 48 / Story 48-4 AC3 (proven in Story 48-7): turning a gated release flag OFF returns the
 * prior behaviour with no orphaned rows. For each gated flag the suite:
 *   1. snapshots the personal rows the surface can write, for the seeded learner;
 *   2. turns the flag OFF through the admin toggle route (`PUT /api/v1/admin/flags/:flagKey`);
 *   3. walks every gated route of the surface and asserts 404 with the release-flag code;
 *   4. asserts the row counts are unchanged, so the off path wrote nothing;
 *   5. turns the flag back ON and runs the same surface once as a positive control (2xx and one row), so
 *      the 404 in step 3 is proven to come from the flag and not from the learner's state.
 * `afterAll` restores every flag row to its prior state and removes the fixtures, even when a step fails.
 *
 * The learner is a real `User` row. Its tone-gate pass and track are set through the real router decision
 * and a fixture `PhaseGate` row (the gate pass route itself is walked in learner-chain-e2e.test.ts).
 * The speaking routes are no longer gated (Epic 56 / Story 56-1): one case proves they answer while
 * `guardrail_nudges_enabled` is OFF.
 * Gemini is mocked at the module boundary. No skip path: an unreachable database fails the file.
 */

import "reflect-metadata";
import crypto from "node:crypto";
import { describe, it, expect, beforeAll, afterAll, vi } from "vitest";
import request from "supertest";
import type { INestApplication } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { SPEAKING_TARGET_FLOOR_MINUTES } from "@mandarin/shared-constants";

// ── Gemini mock (hoisted: the Nest SharedModule constructs GeminiService) ──

const { MockGeminiService, MockGeminiClient } = vi.hoisted(() => {
  const mockGemini = {
    healthCheck: vi.fn(async () => true),
    generateContent: vi.fn(async () => ({
      text: JSON.stringify({ text: "mock-feedback-explanation" }),
      finishReason: "STOP",
      usage: { inputTokens: 0, outputTokens: 0, totalTokens: 0 },
      model: "models/gemini-3.1-flash-lite",
    })),
  };
  class MockGeminiService {
    constructor(_client?: unknown) {}
    healthCheck = mockGemini.healthCheck;
    generateText = vi.fn(async () => "mock-feedback-explanation");
    generateContent = mockGemini.generateContent;
  }
  class MockGeminiClient {
    generateContent = mockGemini.generateContent;
    generateText = vi.fn(async () => "mock-feedback-explanation");
    healthCheck = mockGemini.healthCheck;
  }
  return { MockGeminiService, MockGeminiClient };
});

vi.mock("../../src/shared/infrastructure/external/GeminiService.js", () => ({
  GeminiService: MockGeminiService,
  DEFAULT_FALLBACK: "We couldn't generate a response right now. Please try again later.",
}));
vi.mock("../../src/shared/infrastructure/external/GeminiClient.js", async () => {
  const actual = await vi.importActual<
    typeof import("../../src/shared/infrastructure/external/GeminiClient.js")
  >("../../src/shared/infrastructure/external/GeminiClient.js");
  return { ...actual, GeminiClient: MockGeminiClient };
});

process.env.PORT = "0";

const { AppModule } = await import("../../src/nest/app.module.js");
const { configureNestShellApp } = await import("../../src/nest/configure-app.js");
const { JwtService } = await import("../../src/shared/infrastructure/security/JwtService.js");
const { RELEASE_FLAG_OFF_ERROR } = await import("../../src/modules/release-flags/index.js");
const { prisma } = await import("../../src/shared/infrastructure/database/client.js");
const { checkDatabase, disconnectDatabase } = await import("./helpers/db.js");

const db = await checkDatabase();
if (!db.available) {
  throw new Error("Failed to reach the integration test database for the Story 48-7 orphan suite");
}

const WRITING_FLAG = "writing_surface_enabled";
const GUARDRAIL_FLAG = "guardrail_nudges_enabled";
const BRIDGE_FLAG = "bridge_enabled";
const PIVOT_FLAG = "month4_pivot_enabled";
const FLAG_KEYS = [WRITING_FLAG, GUARDRAIL_FLAG, BRIDGE_FLAG, PIVOT_FLAG] as const;

const runId = crypto.randomBytes(4).toString("hex");
const learnerId = crypto.randomUUID();
const api = (path: string): string => `/api${path}`;

let app: INestApplication;
let learnerToken: string;
let adminToken: string;
let handwritingCharacterId: string;
const priorFlags = new Map<
  string,
  { isEnabled: boolean; rolloutCohort: string[]; updatedByAdminId: string | null } | null
>();

async function toggleFlag(flagKey: string, isEnabled: boolean): Promise<void> {
  const res = await request(app.getHttpServer())
    .put(api(`/v1/admin/flags/${flagKey}`))
    .set("Authorization", `Bearer ${adminToken}`)
    .send({ isEnabled, rolloutCohort: [] });
  expect(res.status).toBe(200);
}

function expectFlagOff(res: request.Response): void {
  expect(res.status).toBe(404);
  expect(res.body).toMatchObject({
    code: RELEASE_FLAG_OFF_ERROR.code,
    message: RELEASE_FLAG_OFF_ERROR.message,
  });
}

/** Personal rows the learner's surfaces can write. Counted per learner, so no other data is read. */
async function learnerRowCounts() {
  return {
    srsCardState: await prisma.srsCardState.count({ where: { userId: learnerId } }),
    handwritingCards: await prisma.srsCardState.count({
      where: { userId: learnerId, skillDimension: "handwriting" },
    }),
    speakingLog: await prisma.speakingLog.count({ where: { userId: learnerId } }),
    speakingTarget: await prisma.speakingTarget.count({ where: { userId: learnerId } }),
    pathTransitionEvent: await prisma.pathTransitionEvent.count({ where: { user_id: learnerId } }),
    bridgeQueueItem: await prisma.bridgeQueueItem.count({ where: { user_id: learnerId } }),
    pivotAcknowledged: await prisma.phaseGate.count({
      where: { userId: learnerId, pivotPreviewAcknowledgedAt: { not: null } },
    }),
  };
}

describe("flag OFF returns the prior behaviour with no orphaned rows (Epic 48 / Story 48-4 AC3, DB)", () => {
  beforeAll(async () => {
    for (const flagKey of FLAG_KEYS) {
      priorFlags.set(
        flagKey,
        await prisma.featureFlag.findUnique({
          where: { flagKey },
          select: { isEnabled: true, rolloutCohort: true, updatedByAdminId: true },
        }),
      );
    }

    await prisma.user.create({
      data: {
        id: learnerId,
        email: `flag-orphan-${runId}@example.test`,
        passwordHash: "not-a-login-orphan-fixture",
        displayName: "Orphan",
      },
    });
    await prisma.phaseGate.create({ data: { userId: learnerId, toneGatePassed: true } });
    const character = await prisma.character.findFirstOrThrow({
      where: { hskLevel: 1, isHskHandwritingSubset: true },
      select: { id: true },
    });
    handwritingCharacterId = character.id;

    app = await NestFactory.create(AppModule, {
      logger: false,
      bufferLogs: false,
      bodyParser: false,
    });
    configureNestShellApp(app);
    await app.init();

    const jwt = app.get(JwtService, { strict: false });
    learnerToken = jwt.generateAccessToken(learnerId, "LEARNER");
    adminToken = jwt.generateAccessToken(crypto.randomUUID(), "ADMIN");

    for (const flagKey of FLAG_KEYS) await toggleFlag(flagKey, true);
  });

  afterAll(async () => {
    for (const [flagKey, prior] of priorFlags) {
      if (prior) {
        await prisma.featureFlag.upsert({
          where: { flagKey },
          update: prior,
          create: { flagKey, ...prior },
        });
      } else {
        await prisma.featureFlag.deleteMany({ where: { flagKey } });
      }
    }
    await app?.close();
    await prisma.pathTransitionEvent.deleteMany({ where: { user_id: learnerId } });
    await prisma.bridgeQueueItem.deleteMany({ where: { user_id: learnerId } });
    await prisma.srsCardState.deleteMany({ where: { userId: learnerId } });
    await prisma.speakingLog.deleteMany({ where: { userId: learnerId } });
    await prisma.speakingTarget.deleteMany({ where: { userId: learnerId } });
    await prisma.learnerTrackHistory.deleteMany({ where: { userId: learnerId } });
    await prisma.phaseGate.deleteMany({ where: { userId: learnerId } });
    await prisma.user.deleteMany({ where: { id: learnerId } });
    await disconnectDatabase();
  });

  it("writing surface: OFF refuses the handwriting rate with no card written; ON writes one", async () => {
    await toggleFlag(WRITING_FLAG, false);
    const before = await learnerRowCounts();

    const off = await request(app.getHttpServer())
      .post(api("/v1/study/handwriting/rate"))
      .set("Authorization", `Bearer ${learnerToken}`)
      .send({
        itemType: "character",
        itemId: handwritingCharacterId,
        mode: "guided_trace",
        self_grade: "got_it",
      });
    expectFlagOff(off);
    expect(await learnerRowCounts()).toEqual(before);

    await toggleFlag(WRITING_FLAG, true);
    const on = await request(app.getHttpServer())
      .post(api("/v1/study/handwriting/rate"))
      .set("Authorization", `Bearer ${learnerToken}`)
      .send({
        itemType: "character",
        itemId: handwritingCharacterId,
        mode: "guided_trace",
        self_grade: "got_it",
      });
    expect(on.status).toBe(200);
    expect((await learnerRowCounts()).handwritingCards).toBe(before.handwritingCards + 1);
  });

  it("speaking routes: status, log and target answer with the guardrail flag OFF", async () => {
    await toggleFlag(GUARDRAIL_FLAG, false);
    const before = await learnerRowCounts();

    const status = await request(app.getHttpServer())
      .get(api("/v1/speaking/status"))
      .set("Authorization", `Bearer ${learnerToken}`);
    expect(status.status).toBe(200);
    expect(status.body.targetMinutes).toBe(SPEAKING_TARGET_FLOOR_MINUTES);

    const log = await request(app.getHttpServer())
      .post(api("/v1/speaking/log"))
      .set("Authorization", `Bearer ${learnerToken}`)
      .send({
        clientLogId: `orphan-${runId}-speaking`,
        sessionType: "prompt",
        durationMinutes: 5,
        completedAt: new Date().toISOString(),
      });
    expect(log.status).toBe(200);
    expect((await learnerRowCounts()).speakingLog).toBe(before.speakingLog + 1);

    const putTarget = (targetMinutes: number) =>
      request(app.getHttpServer())
        .put(api("/v1/speaking/target"))
        .set("Authorization", `Bearer ${learnerToken}`)
        .send({ targetMinutes });
    expect((await putTarget(SPEAKING_TARGET_FLOOR_MINUTES - 1)).status).toBe(400);
    expect((await putTarget(SPEAKING_TARGET_FLOOR_MINUTES)).status).toBe(200);
    expect((await learnerRowCounts()).speakingTarget).toBe(1);
  });

  it("bridge surface: OFF refuses confirm, carryover, queue and completion (learner and guest) with no transition written; ON writes one", async () => {
    await toggleFlag(BRIDGE_FLAG, true);
    const routerRes = await request(app.getHttpServer())
      .post(api("/v1/goal-router/decisions"))
      .set("Authorization", `Bearer ${learnerToken}`)
      .send({ objective: "everyday", horizon: "open", handwriting: "avoid" });
    expect(routerRes.status).toBe(200);
    expect(routerRes.body.track).toBe("fast_casual");

    await toggleFlag(BRIDGE_FLAG, false);
    const before = await learnerRowCounts();

    expectFlagOff(
      await request(app.getHttpServer())
        .post(api("/v1/bridge/confirm"))
        .set("Authorization", `Bearer ${learnerToken}`)
        .set("Idempotency-Key", `orphan-${runId}-off`),
    );
    expectFlagOff(
      await request(app.getHttpServer())
        .get(api("/v1/bridge/carryover"))
        .set("Authorization", `Bearer ${learnerToken}`),
    );
    expectFlagOff(
      await request(app.getHttpServer())
        .get(api("/v1/bridge/queue"))
        .set("Authorization", `Bearer ${learnerToken}`),
    );
    expectFlagOff(await request(app.getHttpServer()).get(api("/v1/bridge/queue")));
    expectFlagOff(
      await request(app.getHttpServer())
        .post(api(`/v1/bridge/items/${crypto.randomUUID()}/complete`))
        .set("Authorization", `Bearer ${learnerToken}`),
    );
    expect(await learnerRowCounts()).toEqual(before);

    await toggleFlag(BRIDGE_FLAG, true);
    const on = await request(app.getHttpServer())
      .post(api("/v1/bridge/confirm"))
      .set("Authorization", `Bearer ${learnerToken}`)
      .set("Idempotency-Key", `orphan-${runId}-on`);
    expect(on.status).toBe(200);
    expect((await learnerRowCounts()).pathTransitionEvent).toBe(before.pathTransitionEvent + 1);
  });

  it("pivot surface: OFF answers the status (learner and guest) with the empty pre-pivot body and refuses the acknowledgment with no row written; ON serves both", async () => {
    await toggleFlag(PIVOT_FLAG, false);
    const before = await learnerRowCounts();

    // Flag-off is an expected state for the status read: 200 with the pre-pivot body (Epic 48 contract change).
    const offLearner = await request(app.getHttpServer())
      .get(api("/v1/progression/pivot-status"))
      .set("Authorization", `Bearer ${learnerToken}`);
    expect(offLearner.status).toBe(200);
    expect(offLearner.body).toMatchObject({ pivoted: false, eligible: false, track: null });
    const offGuest = await request(app.getHttpServer()).get(api("/v1/progression/pivot-status"));
    expect(offGuest.status).toBe(200);
    expect(offGuest.body).toMatchObject({ pivoted: false, eligible: false, track: null });
    expectFlagOff(
      await request(app.getHttpServer())
        .post(api("/v1/progression/pivot-preview/acknowledge"))
        .set("Authorization", `Bearer ${learnerToken}`),
    );
    expect(await learnerRowCounts()).toEqual(before);

    await toggleFlag(PIVOT_FLAG, true);
    const on = await request(app.getHttpServer())
      .get(api("/v1/progression/pivot-status"))
      .set("Authorization", `Bearer ${learnerToken}`);
    expect(on.status).toBe(200);
    const acknowledged = await request(app.getHttpServer())
      .post(api("/v1/progression/pivot-preview/acknowledge"))
      .set("Authorization", `Bearer ${learnerToken}`);
    expect(acknowledged.status).toBe(204);
    expect((await learnerRowCounts()).pivotAcknowledged).toBe(before.pivotAcknowledged + 1);
  });
});
