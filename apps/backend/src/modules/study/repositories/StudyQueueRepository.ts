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
 *     `modules/grammar` internals);
 *   - confusable-similar groupings (A28(2)): phonetic-cluster members and
 *     character homophone readings, read here with the same query patterns as
 *     the phonetic-clusters / characters modules (no cross-module internals).
 */
import { prisma } from "../../../shared/infrastructure/database/client.js";
import type {
  StudyCharacterRow,
  StudyConfusableGrouping,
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
  casualSpokenRank?: number | null;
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

/** Raw `PhoneticClusterMember` row (`characterId` stores the glyph). */
interface RawPhoneticClusterMemberRow {
  clusterId: string;
  characterId: string;
}

/** Raw `CharacterReading` row joined to its character glyph. */
interface RawCharacterReadingRow {
  pinyin: string;
  tone: number;
  character: { glyph: string };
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
        casualSpokenRank: true,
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
        ...(typeof row.casualSpokenRank === "number"
          ? { casualSpokenRank: row.casualSpokenRank }
          : {}),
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
   * Confusable-similar groupings for the reading/recognition band (A28(2)).
   *
   * Copies the existing module query patterns locally instead of importing
   * another module's internals:
   *   - phonetic clusters: `PhoneticClusterMember` rows (`characterId` is the
   *     character glyph) — first cluster wins when a glyph is in several;
   *   - homophones: `CharacterReading` grouped by exact `pinyin:tone` (the
   *     same pairing `CharactersService.getHomophones` returns), keeping only
   *     readings shared by more than one character.
   *
   * Review fix F8: both reads are restricted to the glyphs of the HSK 1–2 word
   * pool, so every queue request no longer scans the full
   * `PhoneticClusterMember` / `CharacterReading` tables. An empty glyph set
   * short-circuits without touching the database.
   */
  async findConfusableGrouping(glyphs: readonly string[]): Promise<StudyConfusableGrouping> {
    const glyphList = [...new Set(glyphs.filter((glyph) => glyph.length > 0))];
    if (glyphList.length === 0) {
      return { phoneticClusterByGlyph: {}, homophoneGroupByGlyph: {} };
    }

    const [members, readings] = await Promise.all([
      prisma.phoneticClusterMember.findMany({
        where: { characterId: { in: glyphList } },
        select: { clusterId: true, characterId: true },
        orderBy: [{ clusterId: "asc" }, { sequenceOrder: "asc" }],
      }) as Promise<RawPhoneticClusterMemberRow[]>,
      prisma.characterReading.findMany({
        where: { character: { glyph: { in: glyphList } } },
        select: {
          pinyin: true,
          tone: true,
          character: { select: { glyph: true } },
        },
        orderBy: [{ pinyin: "asc" }, { tone: "asc" }],
      }) as Promise<RawCharacterReadingRow[]>,
    ]);

    const phoneticClusterByGlyph: Record<string, string> = {};
    for (const member of members) {
      if (!member.characterId) continue;
      if (!phoneticClusterByGlyph[member.characterId]) {
        phoneticClusterByGlyph[member.characterId] = member.clusterId;
      }
    }

    const glyphsByReading = new Map<string, Set<string>>();
    for (const reading of readings) {
      const glyph = reading.character?.glyph;
      if (!glyph) continue;
      const key = `${reading.pinyin}:${reading.tone}`;
      const glyphs = glyphsByReading.get(key);
      if (glyphs) {
        glyphs.add(glyph);
      } else {
        glyphsByReading.set(key, new Set([glyph]));
      }
    }

    const homophoneGroupByGlyph: Record<string, string> = {};
    for (const readingKey of [...glyphsByReading.keys()].sort()) {
      const glyphs = glyphsByReading.get(readingKey);
      if (!glyphs || glyphs.size < 2) continue;
      for (const glyph of [...glyphs].sort()) {
        if (!homophoneGroupByGlyph[glyph]) homophoneGroupByGlyph[glyph] = readingKey;
      }
    }

    return { phoneticClusterByGlyph, homophoneGroupByGlyph };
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
