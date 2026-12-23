/**
 * @file apps/backend/tests/integration/learner-chain-e2e.test.ts
 * @description Epic 48 / Story 48-7 AC1 and AC2: the learner chain walked end to end through the real Nest
 * app against the test database. One seeded learner (a real `User` row, every release flag ON) walks:
 *   router -> tone gate -> standard loop -> writing -> fast casual loop -> reader -> pivot -> bridge.
 * Each step asserts its HTTP status and, where the step writes, one persisted effect read back from the
 * database. A step that is unreachable (404, 401, 403 with the wrong code, or a missing effect) fails the
 * suite: there is no skip path.
 *
 * AC2 (guest path): a guest walks the router preview, the review and the reader. Every guest route that
 * needs an account is refused with 401; the guest reads succeed; no personal row (SRS card, reading session,
 * track history) is written by the guest walk.
 *
 * External services are stubbed, not called: Gemini is mocked at the module boundary, and the tone scorer is
 * overridden through `TONE_SCORER`. The production scorer is `NotConfiguredToneScorer` (M1: no vendor wired),
 * so a real tone-gate pass cannot run without this stub; the stub returns a fixed passing verdict.
 *
 * Fixtures this file creates (learner, passage, flag rows) are removed or restored in `afterAll`, even when a
 * step fails. Connection string and host values are never printed.
 */

import "reflect-metadata";
import crypto from "node:crypto";
import { describe, it, expect, beforeAll, afterAll, vi } from "vitest";
import request from "supertest";
import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import type { ToneScoreVerdict } from "@mandarin/shared-types";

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
const { mountExpressErrorBridge } = await import("../../src/nest/exception.filter.js");
const { JwtService } = await import("../../src/shared/infrastructure/security/JwtService.js");
const { TONE_SCORER } = await import("../../src/modules/speech-scoring/constants.js");
const { prisma } = await import("../../src/shared/infrastructure/database/client.js");
const { checkDatabase, disconnectDatabase } = await import("./helpers/db.js");
import type { ToneScoringInput } from "../../src/modules/speech-scoring/types/index.js";

const db = await checkDatabase();
if (!db.available) {
  throw new Error("Failed to reach the integration test database for the Story 48-7 chain suite");
}

const FLAG_KEYS = [
  "writing_surface_enabled",
  "guardrail_nudges_enabled",
  "bridge_enabled",
  "month4_pivot_enabled",
] as const;
const PASSAGE_TITLE_PREFIX = "Story 48-7 chain fixture";
const CHAIN_SENTENCES = ["我是学生。", "他是老师。", "我们去学校。"];

/** Stub scorer: every syllable passes, so the final drill of the gate clears the threshold. */
const scorerCalls = vi.fn(async (_input: ToneScoringInput): Promise<ToneScoreVerdict> => ({
  syllables: [
    { index: 0, tone: 1, verdict: "pass", label: "chain fixture" },
    { index: 1, tone: 2, verdict: "pass", label: "chain fixture" },
  ],
  summary: "chain fixture pass",
}));
const passingScorer = { score: (input: ToneScoringInput) => scorerCalls(input) };

const runId = crypto.randomBytes(4).toString("hex");
const learnerEmail = `chain-learner-${runId}@example.test`;

let app: INestApplication;
let learnerId: string;
let learnerToken: string;
let adminToken: string;
let passageId: string;
let handwritingCharacterId: string;
let reviewCharacterId: string;
let drills: { id: string }[] = [];
let firstBridgeItemId: string;
const priorFlags = new Map<
  string,
  { isEnabled: boolean; rolloutCohort: string[]; updatedByAdminId: string | null } | null
>();

const api = (path: string): string => `/api${path}`;

async function setFlagOn(flagKey: string, isEnabled: boolean): Promise<void> {
  const res = await request(app.getHttpServer())
    .put(api(`/v1/admin/flags/${flagKey}`))
    .set("Authorization", `Bearer ${adminToken}`)
    .send({ isEnabled, rolloutCohort: [] });
  expect(res.status).toBe(200);
}

/** One drill of the tone gate, posted as the multipart shape the scorer route accepts. */
async function postGateDrill(drillIndex: number, drillId: string, totalDrills: number) {
  return request(app.getHttpServer())
    .post(api("/v1/tone-gate/attempts"))
    .set("Authorization", `Bearer ${learnerToken}`)
    .set("Idempotency-Key", `chain-${runId}-drill-${drillIndex}`)
    .field("drillId", drillId)
    .field("drillIndex", String(drillIndex))
    .field("totalDrills", String(totalDrills))
    .field("durationMs", "1200")
    .field(
      "f0",
      JSON.stringify([
        { tMs: 0, hz: 200 },
        { tMs: 100, hz: 210 },
      ]),
    )
    .attach("audio", Buffer.from("chain-fixture-take"), {
      filename: "take.webm",
      contentType: "audio/webm",
    });
}

describe("learner chain through the real app against the test database (Epic 48 / Story 48-7, DB)", () => {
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

    const learner = await prisma.user.create({
      data: {
        email: learnerEmail,
        passwordHash: "not-a-login-chain-fixture",
        displayName: "Chain",
      },
    });
    learnerId = learner.id;

    const handwritingCharacter = await prisma.character.findFirstOrThrow({
      where: { hskLevel: 1, isHskHandwritingSubset: true },
      select: { id: true },
    });
    handwritingCharacterId = handwritingCharacter.id;
    const reviewCharacter = await prisma.character.findFirstOrThrow({
      where: { hskLevel: 1 },
      select: { id: true },
    });
    reviewCharacterId = reviewCharacter.id;

    const passage = await prisma.passage.create({
      data: {
        hskLevel: 1,
        passageIndex: 950_000 + Math.floor(Math.random() * 40_000),
        title: `${PASSAGE_TITLE_PREFIX} ${runId}`,
        content: {
          sentences: CHAIN_SENTENCES.map((text, index) => ({ index, text })),
          metadata: { fixture: "story-48-7" },
        },
        wordCount: CHAIN_SENTENCES.length,
        knownWordRatio: 1,
        targetHskLevel: 1,
      },
    });
    passageId = passage.id;

    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(TONE_SCORER)
      .useValue(passingScorer)
      .compile();
    app = moduleRef.createNestApplication({ logger: false, bodyParser: false });
    configureNestShellApp(app);
    mountExpressErrorBridge(app);
    await app.init();

    const jwt = moduleRef.get(JwtService, { strict: false });
    learnerToken = jwt.generateAccessToken(learnerId, "LEARNER");
    adminToken = jwt.generateAccessToken(crypto.randomUUID(), "ADMIN");

    for (const flagKey of FLAG_KEYS) await setFlagOn(flagKey, true);
  });

  afterAll(async () => {
    await app?.close();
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
    if (learnerId) {
      await prisma.pathTransitionEvent.deleteMany({ where: { user_id: learnerId } });
      await prisma.bridgeQueueItem.deleteMany({ where: { user_id: learnerId } });
      await prisma.readingSession.deleteMany({ where: { userId: learnerId } });
      await prisma.srsCardState.deleteMany({ where: { userId: learnerId } });
      await prisma.reviewLog.deleteMany({ where: { userId: learnerId } });
      await prisma.learnerTrackHistory.deleteMany({ where: { userId: learnerId } });
      await prisma.toneGateAttempt.deleteMany({ where: { ownerKey: { contains: learnerId } } });
      await prisma.phaseGate.deleteMany({ where: { userId: learnerId } });
      await prisma.user.deleteMany({ where: { id: learnerId } });
    }
    await prisma.passage.deleteMany({ where: { title: { startsWith: PASSAGE_TITLE_PREFIX } } });
    await disconnectDatabase();
  });

  it("step 1 router: the public preview answers 200, and a decision sets the standard loop track", async () => {
    const preview = await request(app.getHttpServer()).get(api("/v1/goal-router/preview"));
    expect(preview.status).toBe(200);

    const decision = await request(app.getHttpServer())
      .post(api("/v1/goal-router/decisions"))
      .set("Authorization", `Bearer ${learnerToken}`)
      .send({ objective: "certification", horizon: "open", handwriting: "want" });
    expect(decision.status).toBe(200);
    expect(decision.body.track).toBe("standard_hsk");

    const history = await prisma.learnerTrackHistory.findMany({
      where: { userId: learnerId },
      select: { track: true },
    });
    expect(history.map((row) => row.track)).toContain("standard_hsk");
  });

  it("step 2 tone gate: the gated queue is refused until the gate is passed, then passes through the attempts route", async () => {
    const drillsRes = await request(app.getHttpServer()).get(api("/v1/tone-gate/drills"));
    expect(drillsRes.status).toBe(200);
    drills = drillsRes.body as { id: string }[];
    expect(drills.length).toBeGreaterThan(0);

    const before = await request(app.getHttpServer())
      .get(api("/v1/study/queue"))
      .set("Authorization", `Bearer ${learnerToken}`);
    expect(before.status).toBe(403);
    expect(before.body.code).toBe("TONE_GATE_REQUIRED");

    const totalDrills = drills.length;
    let last: request.Response | undefined;
    for (let index = 0; index < totalDrills; index += 1) {
      last = await postGateDrill(index, drills[index]!.id, totalDrills);
      expect(last.status).toBe(200);
    }
    expect(last?.body.status).toBe("passed");
    expect(scorerCalls).toHaveBeenCalledTimes(totalDrills);

    const gate = await prisma.phaseGate.findUnique({
      where: { userId: learnerId },
      select: { toneGatePassed: true },
    });
    expect(gate?.toneGatePassed).toBe(true);

    const status = await request(app.getHttpServer())
      .get(api("/v1/tone-gate/status"))
      .set("Authorization", `Bearer ${learnerToken}`);
    expect(status.status).toBe(200);
    expect(status.body).toEqual({ passed: true });
  });

  it("step 3 standard loop: the banded queue answers 200 and a review rating persists a card state", async () => {
    const queue = await request(app.getHttpServer())
      .get(api("/v1/study/queue"))
      .set("Authorization", `Bearer ${learnerToken}`);
    expect(queue.status).toBe(200);

    const items = await request(app.getHttpServer())
      .get(api("/v1/review/items"))
      .set("Authorization", `Bearer ${learnerToken}`);
    expect(items.status).toBe(200);

    const rated = await request(app.getHttpServer())
      .post(api("/v1/review/result"))
      .set("Authorization", `Bearer ${learnerToken}`)
      .send({ itemType: "character", itemId: reviewCharacterId, rating: "good" });
    expect(rated.status).toBe(200);

    const cards = await prisma.srsCardState.count({ where: { userId: learnerId } });
    expect(cards).toBeGreaterThan(0);
  });

  it("step 4 writing: the handwriting rate is reachable on the standard track and persists a handwriting card", async () => {
    const res = await request(app.getHttpServer())
      .post(api("/v1/study/handwriting/rate"))
      .set("Authorization", `Bearer ${learnerToken}`)
      .send({
        itemType: "character",
        itemId: handwritingCharacterId,
        mode: "guided_trace",
        self_grade: "got_it",
      });
    expect(res.status).toBe(200);

    const handwriting = await prisma.srsCardState.count({
      where: { userId: learnerId, skillDimension: "handwriting" },
    });
    expect(handwriting).toBeGreaterThan(0);
  });

  it("step 5 fast casual loop: a second track serves the queue and a review, and writing is suppressed there", async () => {
    const decision = await request(app.getHttpServer())
      .post(api("/v1/goal-router/decisions"))
      .set("Authorization", `Bearer ${learnerToken}`)
      .send({ objective: "everyday", horizon: "open", handwriting: "avoid" });
    expect(decision.status).toBe(200);
    expect(decision.body.track).toBe("fast_casual");
    expect(decision.body.previousTrack).toBe("standard_hsk");

    const queue = await request(app.getHttpServer())
      .get(api("/v1/study/queue"))
      .set("Authorization", `Bearer ${learnerToken}`);
    expect(queue.status).toBe(200);

    const rated = await request(app.getHttpServer())
      .post(api("/v1/review/result"))
      .set("Authorization", `Bearer ${learnerToken}`)
      .send({ itemType: "character", itemId: reviewCharacterId, rating: "good" });
    expect(rated.status).toBe(200);

    const suppressed = await request(app.getHttpServer())
      .post(api("/v1/study/handwriting/rate"))
      .set("Authorization", `Bearer ${learnerToken}`)
      .send({
        itemType: "character",
        itemId: handwritingCharacterId,
        mode: "guided_trace",
        self_grade: "got_it",
      });
    expect(suppressed.status).toBe(403);
    expect(suppressed.body.code).toBe("HANDWRITING_SUPPRESSED");

    const history = await prisma.learnerTrackHistory.count({
      where: { userId: learnerId, track: "fast_casual" },
    });
    expect(history).toBeGreaterThan(0);
  });

  it("step 6 reader: the passage list and detail answer 200, and a session progresses and completes", async () => {
    const list = await request(app.getHttpServer())
      .get(api("/v1/readers/passages"))
      .query({ hskLevel: 1 })
      .set("Authorization", `Bearer ${learnerToken}`);
    expect(list.status).toBe(200);
    expect(Array.isArray(list.body.data)).toBe(true);

    const detail = await request(app.getHttpServer())
      .get(api(`/v1/readers/passages/${passageId}`))
      .set("Authorization", `Bearer ${learnerToken}`);
    expect(detail.status).toBe(200);

    const progressed = await request(app.getHttpServer())
      .put(api(`/v1/readers/sessions/${passageId}`))
      .set("Authorization", `Bearer ${learnerToken}`)
      .send({ currentSentence: 1 });
    expect(progressed.status).toBe(200);
    expect(progressed.body.data.currentSentence).toBe(1);

    const completed = await request(app.getHttpServer())
      .post(api(`/v1/readers/sessions/${passageId}/complete`))
      .set("Authorization", `Bearer ${learnerToken}`);
    expect(completed.status).toBe(200);

    const session = await prisma.readingSession.findUnique({
      where: { userId_passageId: { userId: learnerId, passageId } },
      select: { currentSentence: true, completed: true },
    });
    expect(session).toEqual({ currentSentence: 1, completed: true });
  });

  it("step 7 pivot: the pivot status answers 200 and the preview acknowledgment persists", async () => {
    const status = await request(app.getHttpServer())
      .get(api("/v1/progression/pivot-status"))
      .set("Authorization", `Bearer ${learnerToken}`);
    expect(status.status).toBe(200);

    const acknowledged = await request(app.getHttpServer())
      .post(api("/v1/progression/pivot-preview/acknowledge"))
      .set("Authorization", `Bearer ${learnerToken}`);
    expect(acknowledged.status).toBe(204);

    const gate = await prisma.phaseGate.findUnique({
      where: { userId: learnerId },
      select: { pivotPreviewAcknowledgedAt: true },
    });
    expect(gate?.pivotPreviewAcknowledgedAt).not.toBeNull();
  });

  it("step 8 bridge: confirm from fast casual writes one transition, then carryover, queue and item completion answer 200", async () => {
    const confirmed = await request(app.getHttpServer())
      .post(api("/v1/bridge/confirm"))
      .set("Authorization", `Bearer ${learnerToken}`)
      .set("Idempotency-Key", `chain-${runId}-bridge`);
    expect(confirmed.status).toBe(200);
    expect(confirmed.body.transition).toMatchObject({
      fromTrack: "fast_casual",
      toTrack: "standard_hsk",
    });
    const transitionId = confirmed.body.transition.transitionId as string;

    const transitionRow = await prisma.pathTransitionEvent.findUnique({
      where: { transition_id: transitionId },
      select: { from_track: true, to_track: true, user_id: true },
    });
    expect(transitionRow).toEqual({
      from_track: "fast_casual",
      to_track: "standard_hsk",
      user_id: learnerId,
    });

    const carryover = await request(app.getHttpServer())
      .get(api("/v1/bridge/carryover"))
      .set("Authorization", `Bearer ${learnerToken}`);
    expect(carryover.status).toBe(200);
    expect(carryover.body).toHaveProperty("carryover");

    const queue = await request(app.getHttpServer())
      .get(api("/v1/bridge/queue"))
      .set("Authorization", `Bearer ${learnerToken}`);
    expect(queue.status).toBe(200);
    const items = (queue.body.queue?.items ?? []) as { bridgeItemId: string; tier: string }[];
    expect(items.length).toBeGreaterThan(0);
    const tierOne = items.find((item) => item.tier === "tier_1_recognition");
    expect(tierOne).toBeDefined();
    firstBridgeItemId = tierOne!.bridgeItemId;

    const completed = await request(app.getHttpServer())
      .post(api(`/v1/bridge/items/${firstBridgeItemId}/complete`))
      .set("Authorization", `Bearer ${learnerToken}`);
    expect(completed.status).toBe(200);

    const item = await prisma.bridgeQueueItem.findUnique({
      where: { bridge_item_id: firstBridgeItemId },
      select: { unlock_status: true },
    });
    expect(item?.unlock_status).toBe("completed");
  });

  it("AC2 guest path: the router preview and reader are open to a guest, the account-only routes refuse, and the guest walk writes no personal row", async () => {
    const countPersonalRows = async () => ({
      srsCardState: await prisma.srsCardState.count(),
      readingSession: await prisma.readingSession.count(),
      learnerTrackHistory: await prisma.learnerTrackHistory.count(),
      pathTransitionEvent: await prisma.pathTransitionEvent.count(),
    });
    const before = await countPersonalRows();

    const preview = await request(app.getHttpServer()).get(api("/v1/goal-router/preview"));
    expect(preview.status).toBe(200);

    const guestDecision = await request(app.getHttpServer())
      .post(api("/v1/goal-router/decisions"))
      .send({ objective: "everyday", horizon: "open", handwriting: "avoid" });
    expect(guestDecision.status).toBe(401);

    const guestItems = await request(app.getHttpServer()).get(api("/v1/review/items"));
    expect(guestItems.status).toBe(401);
    const guestRating = await request(app.getHttpServer())
      .post(api("/v1/review/result"))
      .send({ itemType: "character", itemId: reviewCharacterId, rating: "good" });
    expect(guestRating.status).toBe(401);

    const guestList = await request(app.getHttpServer())
      .get(api("/v1/readers/passages"))
      .query({ hskLevel: 1 });
    expect(guestList.status).toBe(200);
    const guestDetail = await request(app.getHttpServer()).get(
      api(`/v1/readers/passages/${passageId}`),
    );
    expect(guestDetail.status).toBe(200);
    const guestSession = await request(app.getHttpServer())
      .put(api(`/v1/readers/sessions/${passageId}`))
      .send({ currentSentence: 2 });
    expect(guestSession.status).toBe(401);

    const after = await countPersonalRows();
    expect(after).toEqual(before);
  });
});
