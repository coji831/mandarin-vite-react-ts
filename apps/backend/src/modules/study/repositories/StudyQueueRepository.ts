/**
 * @file apps/backend/src/modules/study/repositories/StudyQueueRepository.ts
 * @description Prisma data access for the study queue (Epic 35 / Story 35-5,
 * extended by Story 35-6).
 *
 * Reads the learner's PhaseGate profile, the learner's SRS rows and the three
 * candidate pools:
 *   - recognition: the FULL HSK 1–2 word pool (any `WordHskLevel` tag in
 *     {1, 2}, deduped by wordId). Ordering hints (`isFoundationalAnchor`,
 *     `casualSpokenRank`, `frequencyRank`) order only and never exclude (AC3);
 *   - writing: strictly `isHskHandwritingSubset: true` + HSK 1–2 (AC2);
 *   - grammar: HSK 1–2 patterns ordered `hskLevel asc, sortOrder asc` (AC4),
 *     read through this module-local repository (no import of
 *     `modules/grammar` internals).
 */
import { prisma } from "../../../shared/infrastructure/database/client.js";
import type {
  StudyCharacterRow,
  StudyGrammarRow,
  StudyLearnerProfile,
  StudyQueueIdentity,
  StudySrsRow,
  StudyWordRow,
} from "../types/index.js";

/** Raw `Word` row shape selected by `findHsk12Words`. */
interface RawHsk12WordRow {
  id: string;
  simplified: string | null;
  pinyin: string | null;
  meaning: string | null;
  hskLevel: number | null;
  wordHskLevels?: Array<{ hskLevel: number }>;
}

/** Raw `GrammarPattern` row shape selected by `findHsk12GrammarPatterns`. */
interface RawGrammarPatternRow {
  content_id: string;
  name: string;
  structure: string;
  explanation: string;
  hskLevel: number | null;
  sortOrder: number;
}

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
   * The FULL HSK 1–2 word pool: membership is any `WordHskLevel` tag in
   * {1, 2}, deduped by wordId. There is no `take` and no hint filter — the
   * ordering hints only order, so every HSK 1–2 word is reachable (AC3).
   * `hskLevel` is the lowest HSK 1–2 tag on the word (multi-level dedupe),
   * falling back to the direct column when tags are absent.
   */
  async findHsk12Words(): Promise<StudyWordRow[]> {
    const rows = (await prisma.word.findMany({
      where: {
        wordHskLevels: { some: { hskLevel: { in: [1, 2] } } },
      },
      select: {
        id: true,
        simplified: true,
        pinyin: true,
        meaning: true,
        hskLevel: true,
        wordHskLevels: {
          where: { hskLevel: { in: [1, 2] } },
          select: { hskLevel: true },
          orderBy: { hskLevel: "asc" },
        },
      },
      orderBy: [
        { isFoundationalAnchor: "desc" },
        { casualSpokenRank: { sort: "asc", nulls: "last" } },
        { frequencyRank: { sort: "asc", nulls: "last" } },
        { id: "asc" },
      ],
    })) as RawHsk12WordRow[];

    // Dedupe by wordId (multi-level tags must never duplicate a word); first
    // occurrence wins so the ordered hints stay deterministic.
    const seen = new Set<string>();
    const words: StudyWordRow[] = [];
    for (const row of rows) {
      if (seen.has(row.id)) continue;
      seen.add(row.id);

      const hsk12Tags = (row.wordHskLevels ?? [])
        .map((tag) => tag.hskLevel)
        .filter((level) => level === 1 || level === 2)
        .sort((a, b) => a - b);

      words.push({
        id: row.id,
        simplified: row.simplified,
        pinyin: row.pinyin,
        meaning: row.meaning,
        hskLevel: hsk12Tags.length > 0 ? hsk12Tags[0] : row.hskLevel,
      });
    }
    return words;
  }

  /**
   * HSK 1–2 writing-subset pool: the strict `isHskHandwritingSubset: true`
   * predicate lives in the query, so a non-subset character can never enter
   * the writing band (AC2). No `take` — the full subset is returned.
   */
  async findWritingCharacters(): Promise<StudyCharacterRow[]> {
    return prisma.character.findMany({
      where: { isHskHandwritingSubset: true, hskLevel: { in: [1, 2] } },
      select: {
        id: true,
        glyph: true,
        definition: true,
        hskLevel: true,
        readings: true,
      },
      orderBy: [{ hskLevel: "asc" }, { id: "asc" }],
    });
  }

  /**
   * HSK 1–2 grammar patterns for the reading band, ordered `hskLevel asc,
   * sortOrder asc` (AC4). Read directly through Prisma here — the study module
   * never imports another module's internals.
   */
  async findHsk12GrammarPatterns(): Promise<StudyGrammarRow[]> {
    const rows = (await prisma.grammarPattern.findMany({
      where: { hskLevel: { in: [1, 2] } },
      select: {
        content_id: true,
        name: true,
        structure: true,
        explanation: true,
        hskLevel: true,
        sortOrder: true,
      },
      orderBy: [{ hskLevel: "asc" }, { sortOrder: "asc" }],
    })) as RawGrammarPatternRow[];

    return rows.map((row) => ({
      contentId: row.content_id,
      name: row.name,
      structure: row.structure,
      explanation: row.explanation,
      hskLevel: row.hskLevel,
      sortOrder: row.sortOrder,
    }));
  }

  /**
   * The learner's SRS rows (studyCount + mastery evidence) for recognition
   * selection. Rows with `skillDimension: null` are legacy records: the
   * dimension-filtered studied-set query ignores them, so a word whose only
   * row is null-dimension is treated as unstudied for `digital_recognition`
   * (and `isMastered` is false).
   */
  async findLearnerSrsRows(userId: string): Promise<StudySrsRow[]> {
    return prisma.srsCardState.findMany({
      where: { userId },
      select: {
        itemType: true,
        itemId: true,
        skillDimension: true,
        studyCount: true,
        stabilityDays: true,
        productionSuccessCount: true,
        productionSessionCount: true,
      },
    });
  }
}
