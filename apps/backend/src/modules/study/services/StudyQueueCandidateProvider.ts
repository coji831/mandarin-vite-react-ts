/**
 * @file apps/backend/src/modules/study/services/StudyQueueCandidateProvider.ts
 * @description Candidate source for the study queue (Epic 35 / Story 35-5,
 * candidate rules from Story 35-6; PS-02 suppression and confusable group
 * keys from Story 35-7).
 *
 * Maps the repository pools onto band candidates:
 *   - listening/speaking: the FULL HSK 1–2 word pool on `audio_spoken` —
 *     `kind: "word_production"` always (production prompts stay eligible) and,
 *     per PS-02 (AC10), an `kind: "audio_intro"` beginner Pinyin/audio drill
 *     only when the learner's `audio_spoken` SRS row is NOT mastered per the
 *     shared `isMastered` predicate;
 *   - reading/recognition: the same FULL HSK 1–2 word pool on
 *     `digital_recognition` (`kind: "word_recognition"`), deduped by wordId,
 *     unstudied-for-recognition words first (the dimension-filtered studied
 *     set — a `skillDimension: null` legacy row does not count as studied),
 *     annotated with an `interleaveGroup` key when the word touches a phonetic
 *     cluster or homophone group (A28(2)), and then, only when Phase 1 has
 *     passed, HSK 1–2 grammar patterns in `(hskLevel, sortOrder)` order
 *     (`itemType: "grammar"`, `kind: "grammar_pattern"`,
 *     `skillDimension: null`);
 *   - writing: strictly HSK 1–2 `isHskHandwritingSubset` characters on
 *     `handwriting` (`kind: "writing_subset_character"`).
 *
 * No hint ever excludes a word: ordering hints only order, and the full set
 * reaches the seam (AC3). The composer only ever sees `StudyCandidate` rows
 * grouped by band.
 */
import { getStudiedSet, isMastered, SKILL_DIMENSIONS } from "@mandarin/shared-constants";
import type { StudyQueueRepository } from "../repositories/StudyQueueRepository.js";
import type {
  StudyBandCandidates,
  StudyCandidate,
  StudyCandidateContext,
  StudyCandidateProvider,
  StudyCharacterRow,
  StudyConfusableGrouping,
  StudyGrammarRow,
  StudySrsRow,
  StudyWordRow,
} from "../types/index.js";

function joinNonEmpty(parts: Array<string | null | undefined>, separator: string): string {
  return parts
    .filter((part): part is string => typeof part === "string" && part.length > 0)
    .join(separator);
}

function toWordRecognitionCandidate(word: StudyWordRow, interleaveGroup?: string): StudyCandidate {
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
    ...(interleaveGroup !== undefined ? { interleaveGroup } : {}),
    ...rankField(word),
  };
}

/** Carry the spoken rank onto a candidate only when the word is ranked. */
function rankField(word: StudyWordRow): { casualSpokenRank?: number } {
  return word.casualSpokenRank !== undefined ? { casualSpokenRank: word.casualSpokenRank } : {};
}

/** Beginner Pinyin / isolated audio-intro drill candidate (PS-02, AC10). */
function toAudioIntroCandidate(word: StudyWordRow): StudyCandidate {
  return {
    itemType: "word",
    itemId: word.id,
    skillDimension: SKILL_DIMENSIONS.AUDIO_SPOKEN,
    hskLevel: word.hskLevel,
    kind: "audio_intro",
    front: word.simplified ?? word.id,
    back: joinNonEmpty([word.pinyin, word.meaning], " — "),
    pinyin: word.pinyin,
    meaning: word.meaning,
    ...rankField(word),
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
    ...rankField(word),
  };
}

/** CJK Unified Ideograph (plus Extension A) — the only glyphs a word can carry. */
const HANZI_GLYPH_PATTERN = /[\u4e00-\u9fff\u3400-\u4dbf]/;

/**
 * Unique Hanzi glyphs across the HSK 1–2 word pool. Review fix F8: the
 * confusable-grouping read is scoped to these glyphs instead of scanning the
 * full phonetic-cluster / homophone tables on every queue request.
 */
export function collectWordGlyphs(words: readonly StudyWordRow[]): string[] {
  const seen = new Set<string>();
  const glyphs: string[] = [];
  for (const word of words) {
    for (const char of Array.from(word.simplified ?? "")) {
      if (!HANZI_GLYPH_PATTERN.test(char) || seen.has(char)) continue;
      seen.add(char);
      glyphs.push(char);
    }
  }
  return glyphs;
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

/**
 * PS-02 (AC10): items whose `audio_spoken` row passes the shared `isMastered`
 * predicate lose their beginner `audio_intro` drill only. The predicate is the
 * shared one — no local mastery rule is reimplemented here.
 */
function masteredAudioSpokenItems(srsRows: readonly StudySrsRow[]): Set<string> {
  const mastered = new Set<string>();
  for (const row of srsRows) {
    if (isMastered(row)) mastered.add(`${row.itemType}:${row.itemId}`);
  }
  return mastered;
}

/** Deterministic confusable group id for a word, or undefined when none. */
export function confusableGroupForWord(
  word: StudyWordRow,
  grouping: StudyConfusableGrouping,
): string | undefined {
  const glyphs = Array.from(word.simplified ?? "");

  // Phonetic-series membership is the stronger confusable category: prefer a
  // cluster on any glyph of the word before falling back to homophones.
  for (const glyph of glyphs) {
    const clusterId = grouping.phoneticClusterByGlyph[glyph];
    if (clusterId) return `phonetic:${clusterId}`;
  }
  for (const glyph of glyphs) {
    const readingKey = grouping.homophoneGroupByGlyph[glyph];
    if (readingKey) return `homophone:${readingKey}`;
  }
  return undefined;
}

/**
 * Listening/speaking pool order: per word emit the beginner `audio_intro`
 * drill first (when not mastered), then the always-eligible
 * `word_production` prompt. The composer picks one candidate per key, so an
 * unmastered word is served as `audio_intro`, while a mastered word (whose
 * `audio_intro` is suppressed) still reaches the band as `word_production`.
 */
function buildListeningCandidates(
  words: readonly StudyWordRow[],
  masteredAudioSpoken: ReadonlySet<string>,
): StudyCandidate[] {
  const candidates: StudyCandidate[] = [];
  for (const word of words) {
    if (!masteredAudioSpoken.has(`word:${word.id}`)) {
      candidates.push(toAudioIntroCandidate(word));
    }
    candidates.push(toWordProductionCandidate(word));
  }
  return candidates;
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
      context.includeWriting === false
        ? Promise.resolve<StudyCharacterRow[]>([])
        : this.repository.findWritingCharacters(),
      this.repository.findLearnerSrsRows(context.identity.userId),
      grammarPromise,
    ]);

    const words = dedupeWordsById(rawWords);
    // Review fix F8: scope the confusable-grouping read to the HSK 1–2 word
    // glyphs actually present in the queue pool.
    const confusableGrouping = await this.repository.findConfusableGrouping(
      collectWordGlyphs(words),
    );
    const masteredAudioSpoken = masteredAudioSpokenItems(srsRows);
    const studiedRecognition = getStudiedSet(srsRows, {
      skillDimension: SKILL_DIMENSIONS.DIGITAL_RECOGNITION,
    });
    const recognitionWords = orderRecognitionWords(words, studiedRecognition);

    return {
      listening_speaking: buildListeningCandidates(words, masteredAudioSpoken),
      reading_recognition: [
        ...recognitionWords.map((word) =>
          toWordRecognitionCandidate(word, confusableGroupForWord(word, confusableGrouping)),
        ),
        ...grammarPatterns.map(toGrammarCandidate),
      ],
      writing: characters.map(toWritingCandidate),
    };
  }
}
