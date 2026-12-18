/**
 * @file apps/backend/src/modules/study/services/StudyQueueCandidateProvider.ts
 * @description Candidate source for the study queue (Epic 35 / Story 35-5,
 * candidate rules from Story 35-6).
 *
 * Maps the repository pools onto band candidates:
 *   - listening/speaking: the FULL HSK 1–2 word pool on `audio_spoken`
 *     (`kind: "word_production"`);
 *   - reading/recognition: the same FULL HSK 1–2 word pool on
 *     `digital_recognition` (`kind: "word_recognition"`), deduped by wordId,
 *     unstudied-for-recognition words first (the dimension-filtered studied
 *     set — a `skillDimension: null` legacy row does not count as studied) and
 *     then, only when Phase 1 has passed, HSK 1–2 grammar patterns in
 *     `(hskLevel, sortOrder)` order (`itemType: "grammar"`,
 *     `kind: "grammar_pattern"`, `skillDimension: null`);
 *   - writing: strictly HSK 1–2 `isHskHandwritingSubset` characters on
 *     `handwriting` (`kind: "writing_subset_character"`).
 *
 * No hint ever excludes a word: ordering hints only order, and the full set
 * reaches the seam (AC3). The composer only ever sees `StudyCandidate` rows
 * grouped by band.
 */
import { getStudiedSet, SKILL_DIMENSIONS } from "@mandarin/shared-constants";
import type { StudyQueueRepository } from "../repositories/StudyQueueRepository.js";
import type {
  StudyBandCandidates,
  StudyCandidate,
  StudyCandidateContext,
  StudyCandidateProvider,
  StudyCharacterRow,
  StudyGrammarRow,
  StudyWordRow,
} from "../types/index.js";

function joinNonEmpty(parts: Array<string | null | undefined>, separator: string): string {
  return parts
    .filter((part): part is string => typeof part === "string" && part.length > 0)
    .join(separator);
}

function toWordRecognitionCandidate(word: StudyWordRow): StudyCandidate {
  return {
    itemType: "word",
    itemId: word.id,
    skillDimension: SKILL_DIMENSIONS.DIGITAL_RECOGNITION,
    hskLevel: word.hskLevel,
    kind: "word_recognition",
    front: word.simplified ?? word.id,
    back: joinNonEmpty([word.pinyin, word.meaning], " — "),
    pinyin: word.pinyin,
    meaning: word.meaning,
  };
}

function toWordProductionCandidate(word: StudyWordRow): StudyCandidate {
  return {
    itemType: "word",
    itemId: word.id,
    skillDimension: SKILL_DIMENSIONS.AUDIO_SPOKEN,
    hskLevel: word.hskLevel,
    kind: "word_production",
    front: word.meaning ?? word.simplified ?? word.id,
    back: joinNonEmpty([word.simplified, word.pinyin], " — "),
    pinyin: word.pinyin,
    meaning: word.meaning,
  };
}

/** First reading pinyin from the Character.readings JSON, if present. */
function firstReadingPinyin(readings: unknown): string | null {
  if (!Array.isArray(readings)) return null;
  for (const reading of readings) {
    if (reading === null || typeof reading !== "object") continue;
    const pinyin = (reading as { pinyin?: unknown }).pinyin;
    if (typeof pinyin === "string" && pinyin.length > 0) return pinyin;
  }
  return null;
}

function toWritingCandidate(character: StudyCharacterRow): StudyCandidate {
  const pinyin = firstReadingPinyin(character.readings);
  return {
    itemType: "character",
    itemId: character.id,
    skillDimension: SKILL_DIMENSIONS.HANDWRITING,
    hskLevel: character.hskLevel,
    kind: "writing_subset_character",
    front: character.glyph,
    back: joinNonEmpty([character.definition, pinyin], " — "),
    pinyin,
    meaning: character.definition,
  };
}

/** Dedupe word rows by wordId (multi-level tags never duplicate a word). */
function dedupeWordsById(words: readonly StudyWordRow[]): StudyWordRow[] {
  const seen = new Set<string>();
  const unique: StudyWordRow[] = [];
  for (const word of words) {
    if (seen.has(word.id)) continue;
    seen.add(word.id);
    unique.push(word);
  }
  return unique;
}

/**
 * Stable-partition the recognition pool so unstudied words come first while
 * preserving the repository hint order inside each group. Never excludes.
 */
function orderRecognitionWords(
  words: readonly StudyWordRow[],
  studiedDigitalRecognition: ReadonlySet<string>,
): StudyWordRow[] {
  const unstudied: StudyWordRow[] = [];
  const studied: StudyWordRow[] = [];
  for (const word of words) {
    if (studiedDigitalRecognition.has(`word:${word.id}`)) {
      studied.push(word);
    } else {
      unstudied.push(word);
    }
  }
  return [...unstudied, ...studied];
}

function toGrammarCandidate(pattern: StudyGrammarRow): StudyCandidate {
  return {
    itemType: "grammar",
    itemId: pattern.contentId,
    skillDimension: null,
    hskLevel: pattern.hskLevel,
    kind: "grammar_pattern",
    front: pattern.name,
    back: joinNonEmpty([pattern.structure, pattern.explanation], " — "),
  };
}

export class StudyQueueCandidateProvider implements StudyCandidateProvider {
  constructor(private readonly repository: StudyQueueRepository) {}

  async loadCandidates(context: StudyCandidateContext): Promise<StudyBandCandidates> {
    // Grammar patterns enter the reading band only after Phase 1 passes; other
    // candidates load in parallel with the same call.
    const grammarPromise: Promise<StudyGrammarRow[]> = context.phase1Passed
      ? this.repository.findHsk12GrammarPatterns()
      : Promise.resolve([]);

    const [rawWords, characters, srsRows, grammarPatterns] = await Promise.all([
      this.repository.findHsk12Words(),
      this.repository.findWritingCharacters(),
      this.repository.findLearnerSrsRows(context.identity.userId),
      grammarPromise,
    ]);

    const words = dedupeWordsById(rawWords);
    const studiedRecognition = getStudiedSet(srsRows, {
      skillDimension: SKILL_DIMENSIONS.DIGITAL_RECOGNITION,
    });
    const recognitionWords = orderRecognitionWords(words, studiedRecognition);

    return {
      listening_speaking: words.map(toWordProductionCandidate),
      reading_recognition: [
        ...recognitionWords.map(toWordRecognitionCandidate),
        ...grammarPatterns.map(toGrammarCandidate),
      ],
      writing: characters.map(toWritingCandidate),
    };
  }
}
