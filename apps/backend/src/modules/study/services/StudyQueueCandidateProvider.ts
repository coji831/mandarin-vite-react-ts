/**
 * @file apps/backend/src/modules/study/services/StudyQueueCandidateProvider.ts
 * @description Simple candidate source for the study queue (Epic 35 / Story 35-5).
 *
 * Maps the repository pools onto band candidates:
 *   - listening/speaking: HSK 1–2 words on the `audio_spoken` dimension
 *     (`kind: "word_production"`);
 *   - reading/recognition: the same HSK 1–2 words on `digital_recognition`
 *     (`kind: "word_recognition"`);
 *   - writing: HSK 1–2 characters on `handwriting`
 *     (`kind: "writing_subset_character"`).
 *
 * The provider is the seam later candidate rules extend; the composer only
 * ever sees `StudyCandidate` rows grouped by band.
 */
import { SKILL_DIMENSIONS } from "@mandarin/shared-constants";
import type { StudyQueueRepository } from "../repositories/StudyQueueRepository.js";
import type {
  StudyBandCandidates,
  StudyCandidate,
  StudyCandidateContext,
  StudyCandidateProvider,
  StudyCharacterRow,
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

export class StudyQueueCandidateProvider implements StudyCandidateProvider {
  constructor(private readonly repository: StudyQueueRepository) {}

  async loadCandidates(_context: StudyCandidateContext): Promise<StudyBandCandidates> {
    // The full candidate pools are exposed so reachability (AC3) is independent
    // of the requested queue size; the band allocator applies the limit.
    const [words, characters] = await Promise.all([
      this.repository.findHsk12Words(),
      this.repository.findWritingCharacters(),
    ]);

    return {
      listening_speaking: words.map(toWordProductionCandidate),
      reading_recognition: words.map(toWordRecognitionCandidate),
      writing: characters.map(toWritingCandidate),
    };
  }
}
