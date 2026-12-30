/**
 * @file apps/backend/tests/integration/nest/comprehension-gate.test.ts
 * @description P3→4 comprehension gate reachability (Epic 35 / Story 35-11,
 * AC8 backend half).
 *
 * End-to-end against the Nest app + real test database:
 *   1. register a user and give them level-1 character coverage (known-word
 *      ratio ≥ 0.9 on a level-1 fixture passage);
 *   2. create a phase-3 comprehension attempt linked to the fixture passage
 *      and fetch its questions via `GET /api/v1/quiz/questions?type=comprehension`;
 *   3. answer all 5 questions — the typed question is graded server-side
 *      (the client sends a deliberately bogus `correctPinyin`);
 *   4. complete the attempt (score ≥ 0.6) →
 *      `GET /api/v1/progression/phase-gate` reports `phase4Unlocked: true`
 *      and `GET /api/v1/progression/gates` reports `phase3To4Gate.passed: true`.
 *
 * DB-backed; all rows created by the test are removed in `afterAll`. A missing
 * `TEST_DATABASE_URL` fails the suite fast (`checkDatabase()` calls `getDatabaseUrl()`, which
 * throws); an unreachable DB skips it (`describe.skipIf`).
 */
import "reflect-metadata";
import type { Server } from "node:http";
import crypto from "node:crypto";
import { describe, it, expect, beforeAll, afterAll, vi } from "vitest";
import request from "supertest";
import type { INestApplication } from "@nestjs/common";

// ── Gemini mock (hoisted — the Nest SharedModule constructs GeminiService) ──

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

vi.mock("../../../src/shared/infrastructure/external/GeminiService.js", () => ({
  GeminiService: MockGeminiService,
  DEFAULT_FALLBACK: "We couldn't generate a response right now. Please try again later.",
}));
vi.mock("../../../src/shared/infrastructure/external/GeminiClient.js", async () => {
  const actual = await vi.importActual<
    typeof import("../../../src/shared/infrastructure/external/GeminiClient.js")
  >("../../../src/shared/infrastructure/external/GeminiClient.js");
  return { ...actual, GeminiClient: MockGeminiClient };
});

// Hermetic env before importing anything that boots the app.
process.env.PORT = "0";

const { NestFactory } = await import("@nestjs/core");
const { AppModule } = await import("../../../src/nest/app.module.js");
const { configureNestShellApp } = await import("../../../src/nest/configure-app.js");
const { mountExpressErrorBridge } = await import("../../../src/nest/exception.filter.js");
const { prisma } = await import("../../../src/shared/infrastructure/database/client.js");
const { checkDatabase, disconnectDatabase } = await import("../helpers/db.js");

const db = await checkDatabase();

/** TEST-NET-2 range (198.51.100.0/24) — documented, never routable. */
let ipCounter = 0;
function nextIp(): string {
  ipCounter += 1;
  return `198.51.100.${(ipCounter % 200) + 1}`;
}

const FIXTURE_TITLE_PREFIX = "Story 35-11 gate fixture";

/** Five HSK-1-only sentences, each yielding extractable elements for MC/typed. */
const FIXTURE_SENTENCES = [
  "我是学生。",
  "他是老师。",
  "我们去学校。",
  "她在家里。",
  "今天天气很好。",
];

interface ComprehensionQuestionResponse {
  id: string;
  type: string;
  question: string;
  sentence: string;
  correctAnswer: string;
  choices: string[];
  correctIndex: number;
  answerMode?: "choice" | "typed";
  acceptedAnswers?: string[];
}

describe.skipIf(!db.available)(
  "P3→4 comprehension gate reachability (integration, DB) — Story 35-11",
  () => {
    let nestApp: INestApplication | undefined;
    let nestServer: Server;
    let userId: string | undefined;
    let token: string | undefined;
    let fixturePassageId: string | undefined;

    beforeAll(async () => {
      // Remove any leftover fixture passage from an interrupted earlier run.
      await prisma.passage.deleteMany({
        where: { title: { startsWith: FIXTURE_TITLE_PREFIX } },
      });

      nestApp = await NestFactory.create(AppModule, {
        logger: false,
        bufferLogs: false,
        bodyParser: false,
      });
      configureNestShellApp(nestApp);
      mountExpressErrorBridge(nestApp);
      await nestApp.init();
      nestServer = nestApp.getHttpServer() as Server;

      const runId = crypto.randomBytes(4).toString("hex");
      const reg = await request(nestServer)
        .post("/api/v1/auth/register")
        .set("X-Forwarded-For", nextIp())
        .send({
          email: `comp-gate-${runId}@example.com`,
          password: "ValidPass123",
          displayName: "Comp Gate",
        });
      expect(reg.status).toBe(201);
      userId = reg.body.data.user.id as string;
      token = reg.body.data.accessToken as string;

      // Level-1 character coverage: every level-1 character at confidence 0.9
      // so (a) getUserKnownLevel → 1 and (b) known-word ratio on the fixture is
      // 1.0 (≥ 0.9 gate leg).
      const levelOneCharacters = await prisma.character.findMany({
        where: { hskLevel: 1 },
        select: { id: true },
      });
      expect(levelOneCharacters.length).toBeGreaterThan(0);
      await prisma.characterProgress.createMany({
        data: levelOneCharacters.map((character) => ({
          userId: userId!,
          characterId: character.id,
          confidence: 0.9,
        })),
      });

      // Fixture passage at level 1 with `lastAccessedAt: null`. `selectPassageForGate`
      // sorts never-accessed passages first and breaks that tie by `passageIndex` asc
      // (ReadersRepository.findPassages). A seeded level-1 passage with a null
      // `lastAccessedAt` therefore beats a fixture on a high index, so the fixture takes
      // the lowest level-1 index (below every seeded row, free under the
      // `(hskLevel, passageIndex)` unique key) and is selected whatever the seed's access state.
      const lowestLevelOne = await prisma.passage.aggregate({
        where: { hskLevel: 1 },
        _min: { passageIndex: true },
      });
      const fixture = await prisma.passage.create({
        data: {
          hskLevel: 1,
          passageIndex: (lowestLevelOne._min.passageIndex ?? 1) - 1,
          title: `${FIXTURE_TITLE_PREFIX} ${runId}`,
          content: {
            sentences: FIXTURE_SENTENCES.map((text, index) => ({ index, text })),
            metadata: { fixture: "story-35-11" },
          },
          wordCount: 5,
          knownWordRatio: 1,
          targetHskLevel: 1,
          generatedById: userId!,
        },
      });
      fixturePassageId = fixture.id;
    });

    afterAll(async () => {
      if (userId) {
        await prisma.quizAttemptAnswer.deleteMany({
          where: { attempt: { userId } },
        });
        await prisma.quizAttempt.deleteMany({ where: { userId } });
        await prisma.srsCardState.deleteMany({ where: { userId } });
        await prisma.foundationProgress.deleteMany({ where: { userId } });
        await prisma.radicalProgress.deleteMany({ where: { userId } });
        await prisma.phaseGate.deleteMany({ where: { userId } });
        await prisma.session.deleteMany({ where: { userId } });
        await prisma.characterProgress.deleteMany({ where: { userId } });
        await prisma.activityEvent.deleteMany({ where: { userId } }).catch(() => undefined);
        await prisma.passage.deleteMany({
          where: {
            OR: [
              ...(fixturePassageId ? [{ id: fixturePassageId }] : []),
              { title: { startsWith: FIXTURE_TITLE_PREFIX } },
            ],
          },
        });
        await prisma.user.deleteMany({ where: { id: userId } });
      }
      await nestApp?.close();
      await disconnectDatabase();
    });

    it("fails closed: a comprehension attempt without a passageId cannot be answered (400)", async () => {
      expect(token).toBeTruthy();
      const auth = `Bearer ${token}`;

      const createAttempt = await request(nestServer)
        .post("/api/v1/quiz/attempts")
        .set("X-Forwarded-For", nextIp())
        .set("Authorization", auth)
        .send({ quizType: "comprehension", phase: 3 });
      expect(createAttempt.status).toBe(201);
      expect(createAttempt.body.passageId).toBeNull();
      const attemptId = createAttempt.body.id as string;

      const answerRes = await request(nestServer)
        .post(`/api/v1/quiz/attempts/${attemptId}/answers`)
        .set("X-Forwarded-For", nextIp())
        .set("Authorization", auth)
        .send({
          questionIndex: 0,
          pinyinInput: "我",
          selectedTone: 0,
          correctPinyin: "我",
          correctTone: 0,
          category: "comprehension",
        });
      expect(answerRes.status).toBe(400);
      expect(answerRes.body).toMatchObject({
        code: "VALIDATION_ERROR",
        message: "Failed to validate quiz answer",
      });

      const stored = await prisma.quizAttemptAnswer.findMany({ where: { attemptId } });
      expect(stored).toEqual([]);
    });

    it("fails closed on an out-of-range comprehension questionIndex (400)", async () => {
      expect(token).toBeTruthy();
      expect(fixturePassageId).toBeTruthy();
      const auth = `Bearer ${token}`;

      const createAttempt = await request(nestServer)
        .post("/api/v1/quiz/attempts")
        .set("X-Forwarded-For", nextIp())
        .set("Authorization", auth)
        .send({ quizType: "comprehension", phase: 3, passageId: fixturePassageId });
      expect(createAttempt.status).toBe(201);
      const attemptId = createAttempt.body.id as string;

      const answerRes = await request(nestServer)
        .post(`/api/v1/quiz/attempts/${attemptId}/answers`)
        .set("X-Forwarded-For", nextIp())
        .set("Authorization", auth)
        .send({
          questionIndex: 99,
          pinyinInput: "我",
          selectedTone: 0,
          correctPinyin: "我",
          correctTone: 0,
          category: "comprehension",
        });
      expect(answerRes.status).toBe(400);
      expect(answerRes.body).toMatchObject({
        code: "VALIDATION_ERROR",
        message: "Failed to validate quiz answer",
      });

      const stored = await prisma.quizAttemptAnswer.findMany({ where: { attemptId } });
      expect(stored).toEqual([]);
    });

    it("scores a partial comprehension attempt against the 5-question quiz and cannot unlock Phase 4", async () => {
      expect(token).toBeTruthy();
      expect(fixturePassageId).toBeTruthy();
      const auth = `Bearer ${token}`;

      const createAttempt = await request(nestServer)
        .post("/api/v1/quiz/attempts")
        .set("X-Forwarded-For", nextIp())
        .set("Authorization", auth)
        .send({ quizType: "comprehension", phase: 3, passageId: fixturePassageId });
      expect(createAttempt.status).toBe(201);
      const attemptId = createAttempt.body.id as string;

      const questionsRes = await request(nestServer)
        .get(`/api/v1/quiz/questions?type=comprehension&count=5&passageId=${fixturePassageId}`)
        .set("X-Forwarded-For", nextIp())
        .set("Authorization", auth);
      expect(questionsRes.status).toBe(200);
      const question = (questionsRes.body as ComprehensionQuestionResponse[])[0];
      expect(question).toBeDefined();

      // One single correct answer (of 5) — a partial attempt must score 1/5,
      // not 1/1.
      const answerRes = await request(nestServer)
        .post(`/api/v1/quiz/attempts/${attemptId}/answers`)
        .set("X-Forwarded-For", nextIp())
        .set("Authorization", auth)
        .send({
          questionIndex: 0,
          pinyinInput: question.correctAnswer,
          selectedTone: 0,
          correctPinyin: question.correctAnswer,
          correctTone: 0,
          category: "comprehension",
        });
      expect(answerRes.status).toBe(200);
      expect(answerRes.body.correct).toBe(true);

      const completeRes = await request(nestServer)
        .put(`/api/v1/quiz/attempts/${attemptId}/complete`)
        .set("X-Forwarded-For", nextIp())
        .set("Authorization", auth)
        .send({});
      expect(completeRes.status).toBe(200);
      expect(completeRes.body).toMatchObject({
        totalScore: 1,
        maxScore: 5,
        passed: false,
        accuracy: 0.2,
      });

      const gatesRes = await request(nestServer)
        .get("/api/v1/progression/gates")
        .set("X-Forwarded-For", nextIp())
        .set("Authorization", auth);
      expect(gatesRes.status).toBe(200);
      expect(gatesRes.body.phase3To4Gate.passed).toBe(false);
    });

    it("grades the typed comprehension answer server-side and unlocks Phase 4 when both gate legs hold", async () => {
      expect(userId).toBeTruthy();
      expect(token).toBeTruthy();
      expect(fixturePassageId).toBeTruthy();
      const auth = `Bearer ${token}`;

      // 1. Create the phase-3 comprehension attempt linked to the passage.
      const createAttempt = await request(nestServer)
        .post("/api/v1/quiz/attempts")
        .set("X-Forwarded-For", nextIp())
        .set("Authorization", auth)
        .send({ quizType: "comprehension", phase: 3, passageId: fixturePassageId });
      expect(createAttempt.status).toBe(201);
      expect(createAttempt.body.quizType).toBe("comprehension");
      expect(createAttempt.body.passageId).toBe(fixturePassageId);
      const attemptId = createAttempt.body.id as string;

      // 2. Fetch the questions from the passage.
      const questionsRes = await request(nestServer)
        .get(`/api/v1/quiz/questions?type=comprehension&count=5&passageId=${fixturePassageId}`)
        .set("X-Forwarded-For", nextIp())
        .set("Authorization", auth);
      expect(questionsRes.status).toBe(200);
      const questions = questionsRes.body as ComprehensionQuestionResponse[];
      expect(questions).toHaveLength(5);
      const typedIndex = questions.findIndex((q) => q.answerMode === "typed");
      expect(typedIndex).toBe(questions.length - 1);
      const typedQuestion = questions[typedIndex];
      expect(typedQuestion.acceptedAnswers?.length).toBeGreaterThan(0);

      // 3. Answer all five questions. The typed answer sends a bogus
      // client-side `correctPinyin` — the server must override it with the
      // strategy's truth and grade the typed text itself.
      for (let index = 0; index < questions.length; index++) {
        const question = questions[index];
        const isTyped = question.answerMode === "typed";
        const answerRes = await request(nestServer)
          .post(`/api/v1/quiz/attempts/${attemptId}/answers`)
          .set("X-Forwarded-For", nextIp())
          .set("Authorization", auth)
          .send(
            isTyped
              ? {
                  questionIndex: index,
                  pinyinInput: question.acceptedAnswers![0],
                  selectedTone: 1,
                  correctPinyin: "client-supplied-lie",
                  correctTone: 1,
                  category: "comprehension",
                }
              : {
                  questionIndex: index,
                  pinyinInput: question.correctAnswer,
                  selectedTone: 0,
                  correctPinyin: question.correctAnswer,
                  correctTone: 0,
                  category: "comprehension",
                },
          );
        expect(answerRes.status).toBe(200);
        expect(answerRes.body.correct).toBe(true);

        if (isTyped) {
          expect(answerRes.body.correctPinyin).toBe(question.acceptedAnswers![0]);
          expect(answerRes.body.selectedTone).toBe(0);
          expect(answerRes.body.correctTone).toBe(0);
          expect(answerRes.body.category).toBe("comprehension");
        }
      }

      // Persisted typed answer uses the existing columns (no schema change).
      const storedTyped = await prisma.quizAttemptAnswer.findFirst({
        where: { attemptId, questionIndex: typedIndex },
      });
      expect(storedTyped).toMatchObject({
        attemptId,
        questionIndex: typedIndex,
        pinyinInput: typedQuestion.acceptedAnswers![0],
        selectedTone: 0,
        correctPinyin: typedQuestion.acceptedAnswers![0],
        correctTone: 0,
        correct: true,
        category: "comprehension",
      });

      // Ensure the user's PhaseGate row exists before completion: the quiz
      // pass calls `ProgressionService.updatePhaseGate`, which updates an
      // existing row (`GET /phase-gate` auto-creates it — the normal page-load
      // flow).
      const gateBefore = await request(nestServer)
        .get("/api/v1/progression/phase-gate")
        .set("X-Forwarded-For", nextIp())
        .set("Authorization", auth);
      expect(gateBefore.status).toBe(200);

      // 4. Complete the attempt (5/5 = 1.0 ≥ 0.6 pass threshold).
      const completeRes = await request(nestServer)
        .put(`/api/v1/quiz/attempts/${attemptId}/complete`)
        .set("X-Forwarded-For", nextIp())
        .set("Authorization", auth)
        .send({});
      expect(completeRes.status).toBe(200);
      expect(completeRes.body).toMatchObject({
        totalScore: 5,
        maxScore: 5,
        passed: true,
        accuracy: 1,
      });

      // 5. The other gate leg (known-word ratio ≥ 0.9) plus the passed quiz
      // make the P3→4 computed gate pass and unlock Phase 4.
      const gatesRes = await request(nestServer)
        .get("/api/v1/progression/gates")
        .set("X-Forwarded-For", nextIp())
        .set("Authorization", auth);
      expect(gatesRes.status).toBe(200);
      expect(gatesRes.body.phase3To4Gate.passed).toBe(true);

      const phaseGateRes = await request(nestServer)
        .get("/api/v1/progression/phase-gate")
        .set("X-Forwarded-For", nextIp())
        .set("Authorization", auth);
      expect(phaseGateRes.status).toBe(200);
      expect(phaseGateRes.body.phase3Passed).toBe(true);
      expect(phaseGateRes.body.currentPhase).toBe(4);
      expect(phaseGateRes.body.phase4Unlocked).toBe(true);
    });
  },
);
