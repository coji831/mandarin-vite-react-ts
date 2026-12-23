/**
 * @file apps/backend/tests/integration/ver02-carryover-audit.test.ts
 * @description Epic 48 / Story 48-9 (VER-02): carryover accuracy and lag-threshold audit over 16
 *   simulated weeks for 20 seeded learners.
 *
 *   Simulation: a deterministic PRNG (mulberry32, fixed seed) generates 1,600 SRS transitions
 *   (20 learners x 16 weeks x 5 transitions per learner-week). Each transition studies one item on one
 *   skill dimension and records success or failure. Nothing here is random at run time: the same seed
 *   yields the same history on every run.
 *
 *   Carryover accuracy: at the end of every simulated week, for every learner, the production
 *   calculator (`computeCarryover` through `buildCarryoverInput`) is compared with an independent
 *   hand-computed oracle that re-derives the same five quantities (carried audio, carried recognition,
 *   and the residual per tier) from the raw transition log. The oracle never calls `isMastered`,
 *   `getStudiedSet` or the calculator. Expected mismatches: 0. The stored carryover weight is not read;
 *   the audit runs at the code default weight 1.0 (`CARRYOVER_WEIGHT_DEFAULT`), which is recorded.
 *
 *   Lag threshold: at each checkpoint, the production pivot count (`countMasteredSpoken`, the same
 *   `isMastered` predicate used by the learner status) is compared with the oracle's mastered
 *   `audio_spoken` word count, and the pivot decision (`isPivotReached`) is compared with the oracle's
 *   `>= PIVOT_MASTERED_SPOKEN_MIN` decision. The simulated volume stays below the production threshold,
 *   so the boundary is also checked directly with an injected threshold equal to each learner's count.
 *
 *   Pivot telemetry from the database: once, after week 16, the final state of the 20 learners
 *   (User, PhaseGate and the word `audio_spoken` SrsCardState rows only) is written to the test database
 *   and read back once through `PivotLearnerStateReader` (the Epic 47 / 47-12 read path). The read
 *   result is compared with the oracle, and the fixture rows are deleted in `finally`. No other table is
 *   written and no other DB read is made.
 *
 *   Writes rows, so the DB leg needs `RUN_DB_WRITE_TESTS=1`, and needs the disposable test database
 *   (`TEST_DATABASE_URL`, bound by `tests/setup.ts`). The in-memory legs need no database.
 *
 *   Run: cd apps/backend && RUN_DB_WRITE_TESTS=1 npm run test:integration
 */
import { randomUUID } from "node:crypto";
import { performance } from "node:perf_hooks";
import { describe, it, expect, afterAll } from "vitest";
import { GATE_THRESHOLDS } from "../../src/config/gate-thresholds.js";
import { prisma } from "../../src/shared/infrastructure/database/client.js";
import {
  buildCarryoverInput,
  computeCarryover,
  type BridgeTier,
  type CarryoverRow,
  type CarryoverSummary,
} from "../../src/modules/bridge/services/carryoverCalculator.js";
import type { GapCatalog } from "../../src/modules/bridge/services/gapQueueBuilder.js";
import { CARRYOVER_WEIGHT_DEFAULT } from "../../src/modules/carryover-weight/types/carryover-weight.js";
import {
  countMasteredSpoken,
  isPivotReached,
  type SpokenMasteryRow,
} from "../../src/modules/pivot/services/pivotPredicate.js";
import { PivotRepository } from "../../src/modules/pivot/repositories/PivotRepository.js";
import { PivotLearnerStateReader } from "../../src/modules/pivot/services/PivotLearnerStateReader.js";
import { checkDatabase, disconnectDatabase } from "./helpers/db.js";

const db = await checkDatabase();
const writesAllowed = process.env.RUN_DB_WRITE_TESTS === "1";

// ── Fixed audit parameters ──────────────────────────────────────────────────

const SEED = 48009;
const LEARNERS = 20;
const WEEKS = 16;
const TRANSITIONS_PER_LEARNER_WEEK = 5;
const ITEMS_PER_LEARNER = 12;
const SUCCESS_PROBABILITY = 0.7;
const RUNTIME_BUDGET_MS = 5 * 60 * 1000;
const ACKNOWLEDGED_AT = new Date("2026-12-01T09:00:00.000Z");

/** Mastery thresholds, written out by hand for the oracle (the production predicate is not called). */
const ORACLE_MIN_STABILITY_DAYS = 21;
const ORACLE_MIN_SUCCESSES = 3;
const ORACLE_MIN_SESSIONS = 2;

type ItemType = "character" | "word" | "grammar";
type Skill = "digital_recognition" | "handwriting" | "audio_spoken";

interface Item {
  readonly itemType: ItemType;
  readonly itemId: string;
}

interface Transition {
  readonly week: number;
  readonly learner: number;
  readonly item: Item;
  readonly skill: Skill;
  readonly success: boolean;
}

// ── Item universe ──────────────────────────────────────────────────────────

const HSK_CHARACTER_COUNT = 40;
const HSK_WORD_COUNT = 40;
const NON_HSK_WORD_COUNT = 10;
const GRAMMAR_COUNT = 10;

const HSK_CHARACTERS: Item[] = Array.from({ length: HSK_CHARACTER_COUNT }, (_, i) => ({
  itemType: "character" as const,
  itemId: `c-${i}`,
}));
const HSK_WORDS: Item[] = Array.from({ length: HSK_WORD_COUNT }, (_, i) => ({
  itemType: "word" as const,
  itemId: `w-${i}`,
}));
/** Words outside the HSK 1-2 catalog: carried audio must ignore them. */
const NON_HSK_WORDS: Item[] = Array.from({ length: NON_HSK_WORD_COUNT }, (_, i) => ({
  itemType: "word" as const,
  itemId: `x-${i}`,
}));
const GRAMMAR: Item[] = Array.from({ length: GRAMMAR_COUNT }, (_, i) => ({
  itemType: "grammar" as const,
  itemId: `g-${i}`,
}));
const ITEM_POOL: Item[] = [...HSK_CHARACTERS, ...HSK_WORDS, ...NON_HSK_WORDS, ...GRAMMAR];

/** The HSK 1-2 catalog the calculator's universe is built from. Handwriting subset: even characters. */
const CATALOG: GapCatalog = {
  hsk12Characters: HSK_CHARACTERS.map((item, i) => ({
    itemId: item.itemId,
    isHskHandwritingSubset: i % 2 === 0,
  })),
  hsk12Words: HSK_WORDS.map((item) => ({ itemId: item.itemId })),
  grammarPatterns: GRAMMAR.map((item) => ({ contentId: item.itemId, examples: [] })),
};

// ── Deterministic simulation ───────────────────────────────────────────────

/** mulberry32: a small, fixed-seed PRNG. The same seed yields the same sequence on every run. */
function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Each learner studies a fixed subset of the pool, drawn once from the seeded stream. */
function simulate(): { transitions: Transition[]; learnerPools: Item[][] } {
  const random = mulberry32(SEED);
  const learnerPools: Item[][] = [];
  for (let learner = 0; learner < LEARNERS; learner += 1) {
    const remaining = [...ITEM_POOL];
    const pool: Item[] = [];
    for (let k = 0; k < ITEMS_PER_LEARNER; k += 1) {
      const index = Math.floor(random() * remaining.length);
      pool.push(remaining.splice(index, 1)[0]);
    }
    learnerPools.push(pool);
  }

  const transitions: Transition[] = [];
  for (let week = 1; week <= WEEKS; week += 1) {
    for (let learner = 0; learner < LEARNERS; learner += 1) {
      for (let k = 0; k < TRANSITIONS_PER_LEARNER_WEEK; k += 1) {
        const pool = learnerPools[learner];
        const item = pool[Math.floor(random() * pool.length)];
        const roll = random();
        const skill: Skill =
          roll < 0.5 ? "audio_spoken" : roll < 0.8 ? "digital_recognition" : "handwriting";
        const success = random() < SUCCESS_PROBABILITY;
        transitions.push({ week, learner, item, skill, success });
      }
    }
  }
  return { transitions, learnerPools };
}

// ── Production row model (what the SRS table would hold) ───────────────────

/** Stability grows by seven days per simulated week on every transition of a row. */
function stabilityAt(week: number): number {
  return 7 * week;
}

/** One SRS row with every mastery column set, as the DB holds it after the simulation writes. */
interface SimRow {
  itemType: ItemType;
  itemId: string;
  skillDimension: Skill;
  studyCount: number;
  stabilityDays: number;
  productionSuccessCount: number;
  productionSessionCount: number;
}

/** Fold a learner's transitions up to `throughWeek` into SRS row state, the shape the DB holds. */
function foldRows(transitions: readonly Transition[], throughWeek: number): SimRow[] {
  const rows = new Map<string, SimRow>();
  const lastSuccessWeek = new Map<string, number>();
  for (const t of transitions) {
    if (t.week > throughWeek) continue;
    const key = `${t.item.itemType}|${t.item.itemId}|${t.skill}`;
    const row: SimRow = rows.get(key) ?? {
      itemType: t.item.itemType,
      itemId: t.item.itemId,
      skillDimension: t.skill,
      studyCount: 0,
      stabilityDays: 0,
      productionSuccessCount: 0,
      productionSessionCount: 0,
    };
    row.studyCount += 1;
    row.stabilityDays = Math.max(row.stabilityDays, stabilityAt(t.week));
    if (t.success) {
      row.productionSuccessCount += 1;
      if (lastSuccessWeek.get(key) !== t.week) {
        row.productionSessionCount += 1;
        lastSuccessWeek.set(key, t.week);
      }
    }
    rows.set(key, row);
  }
  return [...rows.values()];
}

// ── Hand-computed oracle (independent of the production code) ──────────────

interface OracleGroup {
  item: Item;
  skill: Skill;
  studied: boolean;
  successes: number;
  successWeeks: Set<number>;
  latestWeek: number;
}

/** Group a learner's raw transitions up to `throughWeek` by (item, skill), counting by hand. */
function oracleGroups(
  transitions: readonly Transition[],
  learner: number,
  throughWeek: number,
): OracleGroup[] {
  const groups = new Map<string, OracleGroup>();
  for (const t of transitions) {
    if (t.learner !== learner || t.week > throughWeek) continue;
    const key = `${t.item.itemType}:${t.item.itemId}:${t.skill}`;
    const group = groups.get(key) ?? {
      item: t.item,
      skill: t.skill,
      studied: false,
      successes: 0,
      successWeeks: new Set<number>(),
      latestWeek: 0,
    };
    group.studied = true;
    group.latestWeek = Math.max(group.latestWeek, t.week);
    if (t.success) {
      group.successes += 1;
      group.successWeeks.add(t.week);
    }
    groups.set(key, group);
  }
  return [...groups.values()];
}

/** A group is mastered audio when its stability, successes and session weeks all clear the floor. */
function oracleMasteredAudio(group: OracleGroup): boolean {
  if (group.skill !== "audio_spoken") return false;
  const stability = stabilityAt(group.latestWeek);
  return (
    stability >= ORACLE_MIN_STABILITY_DAYS &&
    group.successes >= ORACLE_MIN_SUCCESSES &&
    group.successWeeks.size >= ORACLE_MIN_SESSIONS
  );
}

interface OracleCarryover {
  carriedAudioCount: number;
  carriedRecognitionCount: number;
  residualByTier: Record<BridgeTier, number>;
}

function oracleCarryover(groups: readonly OracleGroup[]): OracleCarryover {
  const hsk12Keys = new Set(
    [...HSK_CHARACTERS, ...HSK_WORDS].map((item) => `${item.itemType}:${item.itemId}`),
  );
  let carriedAudio = 0;
  const recognized = new Set<string>();
  const handwritten = new Set<string>();
  const studiedAny = new Set<string>();
  for (const group of groups) {
    const key = `${group.item.itemType}:${group.item.itemId}`;
    if (oracleMasteredAudio(group) && hsk12Keys.has(key)) carriedAudio += 1;
    if (group.studied) studiedAny.add(key);
    if (group.skill === "digital_recognition") recognized.add(key);
    if (group.skill === "handwriting") handwritten.add(key);
  }
  const residual = (keys: string[], credited: Set<string>): number =>
    keys.filter((key) => !credited.has(key)).length;

  return {
    carriedAudioCount: carriedAudio,
    carriedRecognitionCount: recognized.size,
    residualByTier: {
      tier_1_recognition: residual(
        HSK_CHARACTERS.map((item) => `character:${item.itemId}`),
        recognized,
      ),
      tier_2_handwriting: residual(
        HSK_CHARACTERS.filter((_, i) => i % 2 === 0).map((item) => `character:${item.itemId}`),
        handwritten,
      ),
      tier_3_grammar: residual(
        GRAMMAR.map((item) => `grammar:${item.itemId}`),
        studiedAny,
      ),
      tier_4_unseen_hsk: residual(
        HSK_WORDS.map((item) => `word:${item.itemId}`),
        studiedAny,
      ),
    },
  };
}

/** The oracle's mastered `audio_spoken` word count, over every word (HSK and non-HSK), as the pivot counts it. */
function oracleMasteredSpokenWords(groups: readonly OracleGroup[]): number {
  return groups.filter((g) => g.item.itemType === "word" && oracleMasteredAudio(g)).length;
}

// ── Audit run ──────────────────────────────────────────────────────────────

interface CarryoverComparison {
  learner: number;
  week: number;
  fieldMismatches: string[];
  production: CarryoverSummary;
  oracle: OracleCarryover;
}

interface LagComparison {
  learner: number;
  week: number;
  productionCount: number;
  oracleCount: number;
  productionPivot: boolean;
  oraclePivot: boolean;
}

interface AuditResult {
  transitions: Transition[];
  learnerPools: Item[][];
  carryover: CarryoverComparison[];
  lag: LagComparison[];
  finalOracleMasteredSpoken: number[];
  finalAcknowledged: boolean[];
  finalRows: Map<number, SimRow[]>;
  carryoverWeight: number;
}

function compareCarryover(production: CarryoverSummary, oracle: OracleCarryover): string[] {
  const mismatches: string[] = [];
  if (production.carriedAudioCount !== oracle.carriedAudioCount)
    mismatches.push("carriedAudioCount");
  if (production.carriedRecognitionCount !== oracle.carriedRecognitionCount)
    mismatches.push("carriedRecognitionCount");
  for (const tier of Object.keys(oracle.residualByTier) as BridgeTier[]) {
    if (production.residualByTier[tier] !== oracle.residualByTier[tier]) {
      mismatches.push(`residual:${tier}`);
    }
  }
  return mismatches;
}

function runAudit(): AuditResult {
  const { transitions, learnerPools } = simulate();
  const carryover: CarryoverComparison[] = [];
  const lag: LagComparison[] = [];
  const finalRows = new Map<number, SimRow[]>();
  const finalOracleMasteredSpoken: number[] = [];
  const finalAcknowledged: boolean[] = [];
  const threshold = GATE_THRESHOLDS.PIVOT_MASTERED_SPOKEN_MIN;

  for (let week = 1; week <= WEEKS; week += 1) {
    for (let learner = 0; learner < LEARNERS; learner += 1) {
      const groups = oracleGroups(transitions, learner, week);
      const learnerRows = foldRowsForLearner(transitions, learner, week);

      const production = computeCarryover(
        buildCarryoverInput(learnerRows, CATALOG),
        CARRYOVER_WEIGHT_DEFAULT,
      );
      const oracle = oracleCarryover(groups);
      carryover.push({
        learner,
        week,
        fieldMismatches: compareCarryover(production, oracle),
        production,
        oracle,
      });

      const wordAudioRows: SpokenMasteryRow[] = learnerRows
        .filter((row) => row.itemType === "word" && row.skillDimension === "audio_spoken")
        .map((row) => ({
          skillDimension: row.skillDimension ?? null,
          stabilityDays: row.stabilityDays,
          productionSuccessCount: row.productionSuccessCount,
          productionSessionCount: row.productionSessionCount,
        }));
      const productionCount = countMasteredSpoken(wordAudioRows);
      const oracleCount = oracleMasteredSpokenWords(groups);
      lag.push({
        learner,
        week,
        productionCount,
        oracleCount,
        productionPivot: isPivotReached({ track: "fast_casual", masteredSpoken: productionCount }),
        oraclePivot: oracleCount >= threshold,
      });

      if (week === WEEKS) {
        finalRows.set(learner, learnerRows);
        finalOracleMasteredSpoken[learner] = oracleCount;
        finalAcknowledged[learner] = learner % 2 === 0;
      }
    }
  }

  return {
    transitions,
    learnerPools,
    carryover,
    lag,
    finalOracleMasteredSpoken,
    finalAcknowledged,
    finalRows,
    carryoverWeight: CARRYOVER_WEIGHT_DEFAULT,
  };
}

/** One learner's rows through `throughWeek`: the same fold, filtered to the learner. */
function foldRowsForLearner(
  transitions: readonly Transition[],
  learner: number,
  throughWeek: number,
): SimRow[] {
  return foldRows(
    transitions.filter((t) => t.learner === learner),
    throughWeek,
  );
}

// ── Audit results, computed once ───────────────────────────────────────────

const auditStarted = performance.now();
const AUDIT = runAudit();
const auditElapsedMs = performance.now() - auditStarted;

const carryoverMismatchRows = AUDIT.carryover.filter((c) => c.fieldMismatches.length > 0);
const carryoverFieldMismatchCount = AUDIT.carryover.reduce(
  (sum, c) => sum + c.fieldMismatches.length,
  0,
);
const lagMismatchRows = AUDIT.lag.filter(
  (l) => l.productionPivot !== l.oraclePivot || l.productionCount !== l.oracleCount,
);
const lastWeekCarryover = AUDIT.carryover.filter((c) => c.week === WEEKS);
const lastWeekCarriedAudio = lastWeekCarryover.reduce((s, c) => s + c.oracle.carriedAudioCount, 0);
const lastWeekCarriedRecognition = lastWeekCarryover.reduce(
  (s, c) => s + c.oracle.carriedRecognitionCount,
  0,
);
const learnersAtOrAboveThresholdByWeek = Array.from({ length: WEEKS }, (_, index) => {
  const week = index + 1;
  return AUDIT.lag.filter(
    (l) => l.week === week && l.oracleCount >= GATE_THRESHOLDS.PIVOT_MASTERED_SPOKEN_MIN,
  ).length;
});
const maxMasteredSpokenAcrossWeeks = Math.max(...AUDIT.lag.map((l) => l.oracleCount));

describe("VER-02 carryover accuracy and lag audit, 16 simulated weeks (in memory)", () => {
  it("simulates 20 seeded learners over 16 weeks with 1,600 transitions", () => {
    expect(LEARNERS).toBe(20);
    expect(WEEKS).toBeGreaterThanOrEqual(16);
    expect(AUDIT.transitions).toHaveLength(LEARNERS * WEEKS * TRANSITIONS_PER_LEARNER_WEEK);
    expect(AUDIT.transitions).toHaveLength(1600);
    expect(AUDIT.carryover).toHaveLength(LEARNERS * WEEKS);
    console.log(
      `VER-02 simulation: learners ${LEARNERS}, weeks ${WEEKS}, transitions ${AUDIT.transitions.length}, seed ${SEED}, carryover weight ${AUDIT.carryoverWeight} (code default, stored weight not read)`,
    );
  });

  it("checks carryover accuracy against the hand-computed oracle with 0 mismatches", () => {
    console.log(
      `VER-02 carryover accuracy: learner-week checkpoints ${AUDIT.carryover.length}, mismatched learner-weeks ${carryoverMismatchRows.length}, mismatched fields ${carryoverFieldMismatchCount}`,
    );
    console.log(
      `VER-02 carryover at week ${WEEKS}: carried audio ${lastWeekCarriedAudio}, carried recognition ${lastWeekCarriedRecognition} (sums over ${LEARNERS} learners)`,
    );
    // Non-vacuity: the audit must carry something, or a zero-vs-zero match proves nothing.
    expect(lastWeekCarriedAudio).toBeGreaterThan(0);
    expect(lastWeekCarriedRecognition).toBeGreaterThan(0);
    expect(carryoverMismatchRows).toEqual([]);
    expect(carryoverFieldMismatchCount).toBe(0);
  });

  it("checks the lag threshold against the oracle, and the pivot boundary, with 0 mismatches", () => {
    const threshold = GATE_THRESHOLDS.PIVOT_MASTERED_SPOKEN_MIN;
    console.log(
      `VER-02 lag threshold: PIVOT_MASTERED_SPOKEN_MIN ${threshold}; learner-week checkpoints ${AUDIT.lag.length}; mismatched checkpoints ${lagMismatchRows.length}; max mastered spoken words in any learner-week ${maxMasteredSpokenAcrossWeeks}; learners at or above threshold per week ${learnersAtOrAboveThresholdByWeek.join(",")}`,
    );
    expect(lagMismatchRows).toEqual([]);

    // Boundary: at each learner's final count n, the pivot holds at n and not at n + 1 (fast casual only).
    let boundaryMismatches = 0;
    for (const learner of AUDIT.lag.filter((l) => l.week === WEEKS)) {
      const n = learner.oracleCount;
      if (!isPivotReached({ track: "fast_casual", masteredSpoken: n }, n)) boundaryMismatches += 1;
      if (isPivotReached({ track: "fast_casual", masteredSpoken: n }, n + 1))
        boundaryMismatches += 1;
      if (isPivotReached({ track: "standard_hsk", masteredSpoken: n }, n)) boundaryMismatches += 1;
    }
    console.log(
      `VER-02 pivot boundary mismatches (injected threshold = learner count): ${boundaryMismatches}`,
    );
    expect(boundaryMismatches).toBe(0);
  });
});

// ── Pivot telemetry read from the database (once) ──────────────────────────

describe.skipIf(!db.available || !writesAllowed)(
  "VER-02 pivot telemetry from the 47 read path (real DB, once)",
  () => {
    const runId = randomUUID();
    const userIds = Array.from({ length: LEARNERS }, (_, learner) => `ver02-${runId}-${learner}`);

    afterAll(async () => {
      await prisma.srsCardState.deleteMany({ where: { userId: { in: userIds } } });
      await prisma.phaseGate.deleteMany({ where: { userId: { in: userIds } } });
      await prisma.user.deleteMany({ where: { id: { in: userIds } } });
      await disconnectDatabase();
    });

    it("reads the 20 fixture learners through PivotLearnerStateReader once and matches the oracle", async () => {
      const started = performance.now();
      try {
        await prisma.user.createMany({
          data: userIds.map((id) => ({
            id,
            email: `${id}@fixture.invalid`,
            passwordHash: "fixture-not-a-credential",
          })),
        });
        await prisma.phaseGate.createMany({
          data: userIds.map((userId, learner) => ({
            userId,
            track: "fast_casual",
            pivotPreviewAcknowledgedAt: AUDIT.finalAcknowledged[learner] ? ACKNOWLEDGED_AT : null,
          })),
        });
        // Pivot inputs only: the word `audio_spoken` rows, mastered or not, at the week-16 state.
        const spokenRows = userIds.flatMap((userId, learner) =>
          (AUDIT.finalRows.get(learner) ?? [])
            .filter((row) => row.itemType === "word" && row.skillDimension === "audio_spoken")
            .map((row) => ({
              userId,
              itemType: row.itemType,
              itemId: row.itemId,
              skillDimension: row.skillDimension,
              studyCount: row.studyCount,
              stabilityDays: row.stabilityDays,
              productionSuccessCount: row.productionSuccessCount,
              productionSessionCount: row.productionSessionCount,
            })),
        );
        if (spokenRows.length > 0) {
          await prisma.srsCardState.createMany({ data: spokenRows });
        }

        const reader = new PivotLearnerStateReader(new PivotRepository());
        const learners = await reader.listFastCasualLearners();
        const byUser = new Map(learners.map((learner) => [learner.userId, learner]));

        let masteredMismatches = 0;
        let acknowledgedMismatches = 0;
        let totalDbMastered = 0;
        for (let learner = 0; learner < LEARNERS; learner += 1) {
          const read = byUser.get(userIds[learner]);
          if (!read) {
            masteredMismatches += 1;
            continue;
          }
          totalDbMastered += read.masteredSpoken;
          if (read.masteredSpoken !== AUDIT.finalOracleMasteredSpoken[learner])
            masteredMismatches += 1;
          const expectedAck = AUDIT.finalAcknowledged[learner] ? ACKNOWLEDGED_AT : null;
          if ((read.pivotAcknowledgedAt?.getTime() ?? null) !== (expectedAck?.getTime() ?? null)) {
            acknowledgedMismatches += 1;
          }
        }
        const oracleTotal = AUDIT.finalOracleMasteredSpoken.reduce((s, n) => s + n, 0);
        const durationMs = performance.now() - started;

        console.log(
          `VER-02 pivot read (47-12 path, one read): fixture learners found ${learners.filter((l) => byUser.has(l.userId)).length} of ${LEARNERS}; mastered spoken words read ${totalDbMastered} vs oracle ${oracleTotal}; mastered-count mismatches ${masteredMismatches}; acknowledgment mismatches ${acknowledgedMismatches}; db leg ${durationMs.toFixed(0)} ms`,
        );

        expect(byUser.size).toBeGreaterThanOrEqual(LEARNERS);
        expect(masteredMismatches).toBe(0);
        expect(acknowledgedMismatches).toBe(0);
        expect(totalDbMastered).toBe(oracleTotal);
      } finally {
        await prisma.srsCardState.deleteMany({ where: { userId: { in: userIds } } });
        await prisma.phaseGate.deleteMany({ where: { userId: { in: userIds } } });
        await prisma.user.deleteMany({ where: { id: { in: userIds } } });
      }
    });

    it("keeps the whole audit inside the 5-minute runtime budget", () => {
      const totalMs = auditElapsedMs;
      console.log(
        `VER-02 in-memory audit runtime: ${totalMs.toFixed(0)} ms (budget ${RUNTIME_BUDGET_MS} ms)`,
      );
      expect(totalMs).toBeLessThan(RUNTIME_BUDGET_MS);
    });
  },
);
