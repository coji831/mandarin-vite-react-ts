/**
 * @file apps/backend/scripts/database/audit-accounts.ts
 * @description The resettable accounts and learner states for the product audit (A1 is the guest and
 *   needs no row). `resetAuditAccounts` deletes each audit account with everything it owns, then
 *   rebuilds it, so a run can be repeated. It touches no other user.
 *
 *   The accounts share one published password, so the run is allowed only on a disposable database:
 *   the fixture gate must pass, and the target must be a local host or a verified test-target wrapper
 *   run (`assertAuditSeedAllowed`).
 */
import bcrypt from "bcrypt";
import { Prisma } from "@prisma/client";
import { LEARNING_TRACKS, SKILL_DIMENSIONS, TRACK_SOURCES } from "@mandarin/shared-constants";
import { shouldCreateFixtureUsers } from "../../prisma/fixture-user-gate.js";
import { GATE_THRESHOLDS } from "../../src/config/gate-thresholds.js";
import { BridgeRepository } from "../../src/modules/bridge/repositories/BridgeRepository.js";
import { BridgeConfirmService } from "../../src/modules/bridge/services/BridgeConfirmService.js";
import { HskGoalRepository } from "../../src/modules/hsk-goal/repositories/HskGoalRepository.js";
import { LearnerTrackService } from "../../src/modules/progression/services/LearnerTrackService.js";
import { QuickTestRepository } from "../../src/modules/quick-test/repositories/QuickTestRepository.js";
import { SpeakingGuardrailRepository } from "../../src/modules/speaking-guardrail/repositories/SpeakingGuardrailRepository.js";
import { prisma } from "../../src/shared/infrastructure/database/client.js";
import { TEST_DB_WRAPPER_MARKER } from "./test-database-target.js";

export const AUDIT_PASSWORD = "Audit1234!";

export const AUDIT_ACCOUNTS = {
  newLearner: "audit-a2@example.com",
  standardHsk: "audit-a3@example.com",
  fastCasual: "audit-a4@example.com",
  pivotReady: "audit-a5@example.com",
  bridged: "audit-a5-bridged@example.com",
  admin: "audit-a6@example.com",
} as const;

const DAY_MS = 24 * 60 * 60 * 1000;
const DUE_REVIEW_COUNT = 20;
const PASSAGES_IN_PROGRESS = 2;
const HEARD_WORD_COUNT = 5;
const SAID_WORD_COUNT = 3;
const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]"]);

/** Throws unless the run targets a disposable database. Error text names no connection value. */
export function assertAuditSeedAllowed(env: NodeJS.ProcessEnv, databaseUrl: string): void {
  const local = URL.canParse(databaseUrl) && LOCAL_HOSTS.has(new URL(databaseUrl).hostname);
  if (!shouldCreateFixtureUsers(env) || !(local || env[TEST_DB_WRAPPER_MARKER] === "1")) {
    throw new Error(
      "Failed to seed audit accounts: the target is not a local or verified test database",
    );
  }
}

/** Delete one audit account and every row that names it. */
async function deleteAccount(email: string): Promise<void> {
  const user = await prisma.user.findUnique({ where: { email }, select: { id: true } });
  if (user === null) return;
  // Queue rows first: they reference the transition rows.
  const models = [...Prisma.dmmf.datamodel.models].sort(
    (a, b) => Number(b.name === "BridgeQueueItem") - Number(a.name === "BridgeQueueItem"),
  );
  for (const model of models) {
    const owner = model.fields.find((field) =>
      ["userId", "user_id", "generatedById"].includes(field.name),
    );
    if (!owner) continue;
    const delegate = model.name.charAt(0).toLowerCase() + model.name.slice(1);
    await (prisma as unknown as Record<string, { deleteMany(args: unknown): Promise<unknown> }>)[
      delegate
    ].deleteMany({ where: { [owner.name]: user.id } });
  }
  await prisma.user.delete({ where: { id: user.id } });
}

async function createAccount(email: string, role: "LEARNER" | "ADMIN" = "LEARNER") {
  const passwordHash = await bcrypt.hash(AUDIT_PASSWORD, 10);
  return prisma.user.create({
    data: { email, passwordHash, role, displayName: email.split("@")[0] },
  });
}

/** Choose the track through the product's writer, then mark the tone gate passed. */
async function passGate(userId: string, track: string): Promise<void> {
  await new LearnerTrackService().setTrack(userId, track, TRACK_SOURCES.MANUAL);
  await prisma.phaseGate.update({
    where: { userId },
    data: { toneGatePassed: true, toneGatePassedAt: new Date() },
  });
}

async function wordIds(count: number): Promise<string[]> {
  const words = await prisma.word.findMany({
    select: { id: true },
    orderBy: { id: "asc" },
    take: count,
  });
  if (words.length < count) {
    throw new Error("Failed to seed audit accounts: run the database seed first");
  }
  return words.map((word) => word.id);
}

/** A standard learner with due reviews and two weeks of review history. */
async function buildReviewState(userId: string): Promise<void> {
  const ids = await wordIds(DUE_REVIEW_COUNT);
  const now = Date.now();
  await prisma.srsCardState.createMany({
    data: ids.map((itemId, index) => ({
      userId,
      itemType: "word",
      itemId,
      skillDimension: SKILL_DIMENSIONS.AUDIO_SPOKEN,
      studyCount: 3,
      correctCount: 2,
      stabilityDays: 3,
      intervalDays: 3,
      lastReviewed: new Date(now - 4 * DAY_MS),
      nextReview: new Date(now - ((index % 3) + 1) * DAY_MS),
    })),
  });
  await prisma.reviewLog.createMany({
    data: ids.map((itemId, index) => ({
      userId,
      itemType: "word",
      itemId,
      rating: index % 5 === 0 ? "again" : "good",
      source: "review",
      timestamp: new Date(now - ((index % 14) + 1) * DAY_MS),
    })),
  });
}

async function startPassages(userId: string): Promise<void> {
  const passages = await prisma.passage.findMany({
    where: { generatedById: null },
    select: { id: true },
    orderBy: { id: "asc" },
    take: PASSAGES_IN_PROGRESS,
  });
  if (passages.length < PASSAGES_IN_PROGRESS) {
    throw new Error("Failed to seed audit accounts: run the database seed first");
  }
  await prisma.readingSession.createMany({
    data: passages.map((passage) => ({ userId, passageId: passage.id, currentSentence: 1 })),
  });
}

/** Heard and said words of the goal level, through the product's writer, so Progress counts them. */
async function markSpokenWords(userId: string, level: number): Promise<void> {
  const rows = await prisma.wordHskLevel.findMany({
    where: { hskLevel: level },
    select: { wordId: true },
    orderBy: { wordId: "asc" },
    take: HEARD_WORD_COUNT,
  });
  if (rows.length < HEARD_WORD_COUNT) {
    throw new Error("Failed to seed audit accounts: run the database seed first");
  }
  const ids = rows.map((row) => row.wordId);
  const repository = new SpeakingGuardrailRepository();
  const now = new Date();
  await repository.markWords(userId, ids, "heard", now);
  await repository.markWords(userId, ids.slice(0, SAID_WORD_COUNT), "said", now);
}

/** Enough mastered spoken words to reach the pivot threshold. */
async function masterSpokenWords(userId: string): Promise<void> {
  const ids = await wordIds(GATE_THRESHOLDS.PIVOT_MASTERED_SPOKEN_MIN);
  const now = new Date();
  await prisma.srsCardState.createMany({
    data: ids.map((itemId) => ({
      userId,
      itemType: "word",
      itemId,
      skillDimension: SKILL_DIMENSIONS.AUDIO_SPOKEN,
      studyCount: 12,
      correctCount: 12,
      stabilityDays: 120,
      intervalDays: 120,
      productionSuccessCount: 12,
      productionSessionCount: 6,
      lastProductionAt: now,
      lastReviewed: now,
      nextReview: new Date(now.getTime() + 120 * DAY_MS),
    })),
  });
}

/** One row of each kind of learner history, so the screens that list it can be walked. */
async function buildHistory(userId: string): Promise<void> {
  const [passage, character, radical] = await Promise.all([
    prisma.passage.findFirst({ where: { generatedById: null }, orderBy: { id: "asc" } }),
    prisma.character.findFirst({ orderBy: { id: "asc" } }),
    prisma.radical.findFirst({ orderBy: { id: "asc" } }),
  ]);
  if (!passage || !character || !radical) {
    throw new Error("Failed to seed audit accounts: run the database seed first");
  }
  const now = new Date();
  await prisma.bookmark.create({ data: { userId, passageId: passage.id } });
  await prisma.examAttempt.create({
    data: { userId, level: 1, part: "listening", score: 14, total: 20 },
  });
  await prisma.quizAttempt.create({
    data: {
      userId,
      quizType: "phase",
      phase: 1,
      totalScore: 16,
      passed: true,
      completedAt: now,
      answers: {
        create: [
          {
            questionIndex: 0,
            pinyinInput: "ma",
            selectedTone: 1,
            correctPinyin: "ma",
            correctTone: 1,
            correct: true,
            category: "tone",
          },
        ],
      },
    },
  });
  await prisma.characterProgress.create({
    data: { userId, characterId: character.id, studyCount: 2, correctCount: 1 },
  });
  await prisma.radicalProgress.create({
    data: { userId, radicalId: radical.id, viewedCount: 1, firstViewedAt: now },
  });
  await prisma.foundationProgress.create({
    data: { userId, sectionId: "pinyin", viewedCount: 1, firstViewedAt: now },
  });
  await prisma.mnemonicStory.create({
    data: { userId, characterGlyph: character.glyph, story: "A seeded memory story." },
  });
  await prisma.activityEvent.create({ data: { userId, type: "review.completed", payload: {} } });
}

/**
 * Tables a fresh seed leaves empty on purpose. A new table is not on this list, so the seed fails until
 * someone either seeds it or says here why not.
 */
export const EMPTY_AFTER_SEED: readonly string[] = [
  // Written by the running app as a record; no learner screen lists them.
  "AICallLog",
  "AuditLog",
  "ExplainCache",
  "Session",
  "AssistantFeedback",
  "SpeakingLog",
  "SpeakingNudge",
  "ToneGateAttempt",
  "SessionRun",
  // A choice or override: the screen shows its default without a row.
  "AiFeatureFlag",
  "CarryoverWeight",
  "NudgePreference",
  "SpeakingTarget",
  "UserSrsParams",
  // No code reads them.
  "ReviewItem",
  "StudyStreak",
  "WordStudyContext",
  "WordLookupEvent",
];

/** The models with no row, apart from the ones listed above. */
export async function emptyTables(): Promise<string[]> {
  const counts = await Promise.all(
    Prisma.dmmf.datamodel.models.map(async (model) => {
      const delegate = model.name.charAt(0).toLowerCase() + model.name.slice(1);
      const client = prisma as unknown as Record<string, { count(): Promise<number> }>;
      return { name: model.name, rows: await client[delegate].count() };
    }),
  );
  return counts
    .filter(({ name, rows }) => rows === 0 && !EMPTY_AFTER_SEED.includes(name))
    .map(({ name }) => name)
    .sort();
}

/** Delete and rebuild every audit account. */
export async function resetAuditAccounts(): Promise<void> {
  for (const email of Object.values(AUDIT_ACCOUNTS)) await deleteAccount(email);

  await createAccount(AUDIT_ACCOUNTS.newLearner);
  await createAccount(AUDIT_ACCOUNTS.admin, "ADMIN");

  const standard = await createAccount(AUDIT_ACCOUNTS.standardHsk);
  await passGate(standard.id, LEARNING_TRACKS.STANDARD_HSK);
  await buildReviewState(standard.id);
  await buildHistory(standard.id);
  await new HskGoalRepository().save(standard.id, 1);
  await markSpokenWords(standard.id, 1);
  await new QuickTestRepository().recordSubmit(standard.id, await wordIds(2));

  const casual = await createAccount(AUDIT_ACCOUNTS.fastCasual);
  await passGate(casual.id, LEARNING_TRACKS.FAST_CASUAL);
  await startPassages(casual.id);

  const pivotReady = await createAccount(AUDIT_ACCOUNTS.pivotReady);
  await passGate(pivotReady.id, LEARNING_TRACKS.FAST_CASUAL);
  await masterSpokenWords(pivotReady.id);

  const bridged = await createAccount(AUDIT_ACCOUNTS.bridged);
  await passGate(bridged.id, LEARNING_TRACKS.FAST_CASUAL);
  await masterSpokenWords(bridged.id);
  await new BridgeConfirmService(new BridgeRepository(), new LearnerTrackService()).confirm(
    bridged.id,
    "audit-seed",
  );
}
