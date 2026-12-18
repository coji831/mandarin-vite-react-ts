/**
 * @file apps/backend/src/modules/study/repositories/StudyQueueRepository.ts
 * @description Prisma data access for the study queue (Epic 35 / Story 35-5).
 *
 * Reads the learner's PhaseGate profile and the simple HSK 1–2 candidate pools
 * the 35-5 composer needs. Candidate-rule refinement (recognition reachability
 * proof, strict writing-subset filter, grammar ordering, SRS exclusions) lands
 * behind the repository seam in later stories without changing the composer.
 */
import { prisma } from "../../../shared/infrastructure/database/client.js";
import type {
  StudyCharacterRow,
  StudyLearnerProfile,
  StudyQueueIdentity,
  StudyWordRow,
} from "../types/index.js";

/** Bounded pool size per candidate query (the route limit maxes at 50). */
const DEFAULT_POOL_LIMIT = 200;

export class StudyQueueRepository {
  /**
   * The learner's `PhaseGate.track` + `phase1Passed`. A missing gate row is
   * treated as "no track chosen" (`track: null`, `phase1Passed: false`).
   */
  async findLearnerProfile(identity: StudyQueueIdentity): Promise<StudyLearnerProfile> {
    const gate = await prisma.phaseGate.findUnique({
      where: { userId: identity.userId },
      select: { track: true, phase1Passed: true },
    });

    return {
      track: gate?.track ?? null,
      phase1Passed: gate?.phase1Passed === true,
    };
  }

  /**
   * HSK 1–2 word pool (membership: any `WordHskLevel` tag in {1, 2}, returned
   * once per word). Deterministic order via frequency rank then id.
   */
  async findHsk12Words(limit: number = DEFAULT_POOL_LIMIT): Promise<StudyWordRow[]> {
    return prisma.word.findMany({
      where: {
        simplified: { not: null },
        wordHskLevels: { some: { hskLevel: { in: [1, 2] } } },
      },
      select: {
        id: true,
        simplified: true,
        pinyin: true,
        meaning: true,
        hskLevel: true,
      },
      orderBy: [{ frequencyRank: "asc" }, { id: "asc" }],
      take: limit,
    });
  }

  /**
   * HSK 1–2 character pool for the writing band (Story 35-5's simple source;
   * the strict `isHskHandwritingSubset` query lands in 35-6).
   */
  async findWritingCharacters(limit: number = DEFAULT_POOL_LIMIT): Promise<StudyCharacterRow[]> {
    return prisma.character.findMany({
      where: { hskLevel: { in: [1, 2] } },
      select: {
        id: true,
        glyph: true,
        definition: true,
        hskLevel: true,
        readings: true,
      },
      orderBy: [{ hskLevel: "asc" }, { id: "asc" }],
      take: limit,
    });
  }
}
