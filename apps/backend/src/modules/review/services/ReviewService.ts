/**
 * @file apps/backend/src/modules/review/services/ReviewService.ts
 * Review business logic — fetches items from multiple sources,
 * records SRS ratings, and computes next review dates.
 *
 * Data sources (all-in-DB):
 *   - Tones: Tone table
 *   - Radicals: Radical table
 *   - Pinyin combos: PinyinSyllable (Prisma junction table)
 */
import type { Tone } from "@prisma/client";
import type { ReviewRatingPayload } from "@mandarin/shared-types";
import { prisma } from "../../../shared/infrastructure/database/client.js";
import { stripToneMarks, shuffleArray } from "../../../shared/utils/contentUtils.js";
import type { ActivityService } from "../../activity/index.js";
import { normalizeTone, stripToneAndDigits } from "@mandarin/shared-utils";
import {
  SKILL_DIMENSION_VALUES,
  SKILL_DIMENSIONS,
  SRS_ITEM_TYPES,
  isSkillDimension,
  normalizeReviewItemType,
} from "@mandarin/shared-constants";
import { DEFAULT_PARAMS, next, type SrsGrade, type SrsParams } from "@mandarin/srs-core";
import { projectWordRecognition } from "./RecognitionProjection.js";
import { srsCardColumns, srsRowToCard } from "./srsCardMapping.js";
import {
  HandwritingSuppressedError,
  WRITING_SUPPRESSED_TRACK,
} from "./handwriting-suppressed.error.js";
import type {
  ContentItem,
  IReviewRepository,
  RatingInput,
  RatingResult,
  ReviewItemOutput,
  ReviewOptions,
  ReviewWordSource,
  SrsRecord,
} from "../types/review.js";

/**
 * Collect up to `maxItems` built review items from a shuffled source pool.
 * Short-circuits once the cap is reached, so a large pool (the HSK 1–2 word
 * pool) is never materialized into review items beyond the requested limit.
 */
function collectUpTo<T>(
  sources: readonly T[],
  build: (source: T) => ReviewItemOutput | null,
  maxItems: number,
): ReviewItemOutput[] {
  const collected: ReviewItemOutput[] = [];
  if (maxItems <= 0) return collected;
  for (const source of shuffleArray([...sources])) {
    if (collected.length >= maxItems) break;
    const item = build(source);
    if (item) collected.push(item);
  }
  return collected;
}

/**
 * Build the dimension-aware SRS prefetch key (Epic 35 / Story 35-3):
 * `${itemType}:${itemId}:${skillDimension ?? ""}`.
 *
 * The legacy (`null`) row is addressed with an empty dimension segment, so a
 * legacy row and a dimensioned row for the same item/id would collide only if
 * the dimension were ignored — which was the pre-35-3 bug.
 */
export function srsKey(
  itemType: string,
  itemId: string,
  skillDimension: string | null = null,
): string {
  return `${itemType}:${itemId}:${skillDimension ?? ""}`;
}

/**
 * The daily run's word queue, in a stable order so Today's card and the run agree (Epic 51).
 *   - "scheduled": words with an SRS row that is due, the longest overdue first.
 *   - "new": words with no SRS row, HSK 1 before HSK 2.
 */
function buildRunWordItems(
  words: readonly ReviewWordSource[],
  srsByKey: ReadonlyMap<string, SrsRecord>,
  now: Date,
  source: "scheduled" | "new",
  limit: number,
): ReviewItemOutput[] {
  const dimension = SKILL_DIMENSIONS.DIGITAL_RECOGNITION;
  const rowOf = (word: ReviewWordSource) =>
    srsByKey.get(srsKey("word", word.id, dimension)) ?? null;
  const picked =
    source === "new"
      ? words
          .filter((word) => rowOf(word) === null)
          .sort((a, b) => lowestHskLevel(a) - lowestHskLevel(b) || a.id.localeCompare(b.id))
      : words
          .map((word) => ({ word, dueAt: rowOf(word)?.nextReview }))
          .filter((entry) => entry.dueAt && new Date(entry.dueAt) <= now)
          .sort((a, b) => new Date(a.dueAt!).getTime() - new Date(b.dueAt!).getTime())
          .map((entry) => entry.word);
  return picked
    .slice(0, limit)
    .map((word) => buildWordItem(word, rowOf(word), now, now, "all", dimension))
    .filter((item): item is ReviewItemOutput => item !== null);
}

function lowestHskLevel(word: ReviewWordSource): number {
  return Math.min(...(word.wordHskLevels ?? []).map((entry) => entry.hskLevel), 99);
}

/** Strip tone digits/marks per syllable so a multi-syllable word stays plain. */
function plainWordPinyin(pinyin: string | null): string {
  if (!pinyin) return "";
  return pinyin
    .trim()
    .split(/\s+/)
    .map((syllable) => stripToneAndDigits(syllable))
    .filter(Boolean)
    .join(" ");
}

// ── Extracted item-builders ───────────────────────────────────────────

/**
 * Build a review item from a tone row (Tone table) + SRS state.
 * Returns null if the item is filtered out by the source filter.
 * @param tone - Tone data from the Tone table (camelCase fields)
 * @param srs - SRS record from ReviewItem (or null)
 * @param now - Current timestamp
 * @param sevenDaysAgo - 7 days ago for "recent" filter
 * @param source - "due", "recent", or "all"
 */
function buildToneItem(
  tone: Tone,
  srs: SrsRecord | null,
  now: Date,
  sevenDaysAgo: Date,
  source: string,
): ReviewItemOutput | null {
  const toneNumber = String(tone.number);
  const nextReview = srs?.nextReview ? new Date(srs.nextReview) : now;
  const lastReviewed = srs?.lastReviewed ? new Date(srs.lastReviewed) : null;

  if (source === "due" && nextReview > now) return null;
  if (source === "recent" && (!lastReviewed || lastReviewed < sevenDaysAgo)) return null;

  return {
    id: srs?.id || `tone-${toneNumber}`,
    itemType: "tone-syllable",
    itemId: toneNumber,
    // Display-only front (e.g. "ˉ First Tone") is NOT Hanzi — it must never be
    // used as TTS text. If audio is needed, resolve `exampleCharacter` (a real
    // glyph) first; the FE TTS guard silent-skips non-Hanzi, but keep the
    // intent explicit: `front` is for display only.
    front: `${tone.mark} ${tone.name}`,
    back: `${tone.exampleSyllable} (${tone.pitchDescription}) — e.g., ${tone.exampleCharacter || ""}`,
    category: "tones",
    character: tone.exampleCharacter || null,
    meaning: tone.pitchDescription || null,
    pinyinPlain: stripToneMarks(tone.exampleSyllable || ""), // marks-only: exampleSyllable is tone-marked ("mā")
    correctTone: tone.number ?? null,
    studyCount: srs?.studyCount || 0,
    correctCount: srs?.correctCount || 0,
    nextReview: nextReview.toISOString(),
    intervalDays: srs?.intervalDays ?? 1,
    skillDimension: null,
  };
}

/**
 * Build a review item from a pinyin combo + SRS state.
 * Returns null if filtered out by the source filter.
 * @param combo - Pinyin combo from PinyinCombination or fallback
 * @param srs - SRS record from ReviewItem (or null)
 * @param now - Current timestamp
 * @param sevenDaysAgo - 7 days ago for "recent" filter
 * @param source - "due", "recent", or "all"
 * @param comboKey - e.g. "b-a" for the combo pair
 */
function buildPinyinItem(
  combo: {
    id: string;
    initialId: string;
    finalId: string;
    tone: number;
    syllable: string;
    character: string | null;
    meaning: string | null;
  },
  srs: SrsRecord | null,
  now: Date,
  sevenDaysAgo: Date,
  source: string,
  comboKey: string,
): ReviewItemOutput | null {
  const nextReview = srs?.nextReview ? new Date(srs.nextReview) : now;
  const lastReviewed = srs?.lastReviewed ? new Date(srs.lastReviewed) : null;

  if (source === "due" && nextReview > now) return null;
  if (source === "recent" && (!lastReviewed || lastReviewed < sevenDaysAgo)) return null;

  return {
    id: srs?.id || `pinyin-${comboKey}`,
    itemType: "pinyin-syllable",
    itemId: comboKey,
    front: combo.syllable,
    back: `${combo.character || combo.syllable} (${combo.syllable}) — ${combo.meaning || "no definition"}`,
    category: "pinyin",
    character: combo.character || null,
    pinyinPlain: stripToneAndDigits(combo.syllable), // "ba1" → "ba" — digits must never leak to FE/TTS
    correctTone: normalizeTone(combo.tone), // lexical neutral (5) → canonical 0
    meaning: combo.meaning || null,
    studyCount: srs?.studyCount || 0,
    correctCount: srs?.correctCount || 0,
    nextReview: nextReview.toISOString(),
    intervalDays: srs?.intervalDays ?? 1,
    skillDimension: null,
  };
}

/**
 * Get all available pinyin syllables with character mappings (replaces deprecated PinyinCombination).
 */
async function fetchPinyinCombos() {
  return prisma.pinyinSyllable.findMany({
    where: { isStandard: true },
    include: {
      characterMappings: {
        include: { character: { select: { glyph: true } } },
        take: 1,
      },
    },
  });
}

/**
 * Build a review item from a radical content object + SRS state.
 * Returns null if filtered out by the source filter.
 * Includes multiple-choice options (correct meaning + distractors).
 * @param radical - Radical data from content/radicals/
 * @param srs - SRS record from ReviewItem (or null)
 * @param now - Current timestamp
 * @param sevenDaysAgo - 7 days ago for "recent" filter
 * @param source - "due", "recent", or "all"
 * @param allRadicals - Full radical pool for distractor selection
 */
function buildRadicalItem(
  radical: ContentItem,
  srs: SrsRecord | null,
  now: Date,
  sevenDaysAgo: Date,
  source: string,
  allRadicals?: ContentItem[],
): ReviewItemOutput | null {
  const nextReview = srs?.nextReview ? new Date(srs.nextReview) : now;
  const lastReviewed = srs?.lastReviewed ? new Date(srs.lastReviewed) : null;

  if (source === "due" && nextReview > now) return null;
  if (source === "recent" && (!lastReviewed || lastReviewed < sevenDaysAgo)) return null;

  // Build multiple-choice options: 1 correct + 2 distractors
  const distractors = Array.isArray(allRadicals)
    ? shuffleArray(allRadicals.filter((r) => r.id !== radical.id))
        .slice(0, 2)
        .map((r) => ({ glyph: r.glyph!, meaning: r.meaning!, id: r.id! }))
    : [];

  const correctOption = { glyph: radical.glyph!, meaning: radical.meaning!, id: radical.id! };
  const options = shuffleArray([correctOption, ...distractors]);

  // Prefer camelCase namePinyin (radicals.json) over snake_case name_pinyin (tones.json)
  const radicalName = String(radical["namePinyin"] ?? radical.name_pinyin ?? "");

  return {
    id: srs?.id || `radical-${radical.id}`,
    itemType: "radical",
    itemId: radical.id!,
    front: radicalName,
    back: `${radical.glyph} (${radicalName}) — ${radical.meaning}`,
    category: "radicals",
    character: radical.glyph!,
    pinyinPlain: radical.id!,
    correctTone: null,
    meaning: radical.meaning || null,
    options,
    studyCount: srs?.studyCount || 0,
    correctCount: srs?.correctCount || 0,
    nextReview: nextReview.toISOString(),
    intervalDays: srs?.intervalDays ?? 1,
    skillDimension: null,
  };
}

/**
 * Build a review item from a radical's hsk_characters entry + SRS state.
 * For each character in the radical's hsk_characters array, generates an item
 * asking "which radical gives this character its meaning".
 * Returns null if filtered out by the source filter.
 * @param radical - Radical data from content/radicals/
 * @param charData - Character data from radical.metadata.hsk_characters[]
 * @param srs - SRS record from ReviewItem (or null)
 * @param now - Current timestamp
 * @param sevenDaysAgo - 7 days ago for "recent" filter
 * @param source - "due", "recent", or "all"
 */
function buildCharacterRadicalItem(
  radical: ContentItem,
  charData: { glyph: string; meaning?: string },
  srs: SrsRecord | null,
  now: Date,
  sevenDaysAgo: Date,
  source: string,
): ReviewItemOutput | null {
  const charGlyph = charData.glyph;
  const itemId = charGlyph;
  const nextReview = srs?.nextReview ? new Date(srs.nextReview) : now;
  const lastReviewed = srs?.lastReviewed ? new Date(srs.lastReviewed) : null;

  if (source === "due" && nextReview > now) return null;
  if (source === "recent" && (!lastReviewed || lastReviewed < sevenDaysAgo)) return null;

  return {
    id: srs?.id || `character-radical-${itemId}`,
    itemType: "character-radical",
    itemId,
    front: charGlyph,
    back: `${radical.glyph} (${radical.meaning})`,
    category: "radicals",
    character: charGlyph,
    pinyinPlain: radical.id || "",
    correctTone: null,
    meaning: charData.meaning || null,
    radicalId: radical.id,
    radicalGlyph: radical.glyph,
    studyCount: srs?.studyCount || 0,
    correctCount: srs?.correctCount || 0,
    nextReview: nextReview.toISOString(),
    intervalDays: srs?.intervalDays ?? 1,
    skillDimension: null,
  };
}

/**
 * Build a review item from a `Word` row + SRS state (Epic 35 / Story 35-3).
 *
 * The `word` queue is scheduled on `digital_recognition` by default — the
 * dimension the recognition projection (Epic 27 / Story 27-4) reads. Returns
 * null if filtered out by the source filter.
 *
 * @param word - HSK 1-2 word from `ReviewRepository.findWordReviewPool()`
 * @param srs - SRS record for `(word, word.id, skillDimension)` (or null)
 * @param now - Current timestamp
 * @param sevenDaysAgo - 7 days ago for "recent" filter
 * @param source - "due", "recent", or "all"
 * @param skillDimension - Defaults to `digital_recognition`
 */
function buildWordItem(
  word: ReviewWordSource,
  srs: SrsRecord | null,
  now: Date,
  sevenDaysAgo: Date,
  source: string,
  skillDimension: string | null = SKILL_DIMENSIONS.DIGITAL_RECOGNITION,
): ReviewItemOutput | null {
  const nextReview = srs?.nextReview ? new Date(srs.nextReview) : now;
  const lastReviewed = srs?.lastReviewed ? new Date(srs.lastReviewed) : null;

  if (source === "due" && nextReview > now) return null;
  if (source === "recent" && (!lastReviewed || lastReviewed < sevenDaysAgo)) return null;

  const simplified = word.simplified ?? "";
  const pinyin = word.pinyin ?? "";

  return {
    id: srs?.id || `word-${word.id}`,
    itemType: "word",
    itemId: word.id,
    front: simplified || word.id,
    back: `${pinyin || simplified} — ${word.meaning || "no definition"}`,
    category: "words",
    character: simplified || null,
    meaning: word.meaning || null,
    pinyin: pinyin || null,
    pinyinPlain: plainWordPinyin(word.pinyin),
    correctTone: null,
    skillDimension,
    studyCount: srs?.studyCount || 0,
    correctCount: srs?.correctCount || 0,
    nextReview: nextReview.toISOString(),
    intervalDays: srs?.intervalDays ?? 1,
  };
}

/**
 * UTC calendar day key (`YYYY-MM-DD`) for production-session counting.
 * A "session" is one UTC day with at least one successful audio_spoken
 * production — repeated successes on the same UTC day count once.
 */
function utcDayKey(date: Date): string {
  return date.toISOString().slice(0, 10);
}

/**
 * Mastery accounting for an `audio_spoken` rating (Epic 35 / Story 35-2, D2).
 *
 * Counters only (Epic 45 / Story 45-04): `stabilityDays` is no longer set here; the
 * FSRS scheduler owns it for every row.
 *  - `good` / `easy`: `productionSuccessCount + 1`; `productionSessionCount + 1` only when
 *    `lastProductionAt` is absent or on an earlier UTC day; `lastProductionAt` becomes `now`.
 *  - `again`: the cumulative counters and `lastProductionAt` are left untouched.
 *
 * Callers invoke this only for `skillDimension === "audio_spoken"`; other
 * dimensions and the legacy `null` row never write these columns.
 */
function audioSpokenMasteryUpdate(
  current: SrsRecord | null,
  rating: string,
  now: Date,
): {
  productionSuccessCount?: number;
  productionSessionCount?: number;
  lastProductionAt?: Date | null;
} {
  if (rating === "again") {
    return {};
  }

  const lastProductionAt = current?.lastProductionAt ?? null;
  const isNewUtcDay = lastProductionAt === null || utcDayKey(lastProductionAt) !== utcDayKey(now);

  return {
    productionSuccessCount: (current?.productionSuccessCount ?? 0) + 1,
    productionSessionCount: (current?.productionSessionCount ?? 0) + (isNewUtcDay ? 1 : 0),
    lastProductionAt: now,
  };
}

/** Reads the learner's stored track (`null` = not chosen). */
export interface ReviewTrackReader {
  findTrack(userId: string): Promise<string | null>;
}

/** Reads the learner's FSRS parameters (`UserSrsParamsRepository.findParams`, Story 45-03). */
export interface SrsParamsReader {
  findParams(userId: string): Promise<SrsParams>;
}

export class ReviewService {
  private reviewRepository: IReviewRepository;
  private activityService: ActivityService;
  private trackReader: ReviewTrackReader | null;
  private paramsReader: SrsParamsReader | null;

  constructor(
    reviewRepository: IReviewRepository,
    activityService: ActivityService,
    trackReader: ReviewTrackReader | null = null,
    paramsReader: SrsParamsReader | null = null,
  ) {
    this.reviewRepository = reviewRepository;
    this.activityService = activityService;
    this.trackReader = trackReader;
    this.paramsReader = paramsReader;
  }

  /**
   * Get review items from the specified source.
   *
   * Reads ALL available items from content/ files + PinyinCombination (the canonical source),
   * then LEFT JOINs with ReviewItem table for SRS state. No pre-seeding is performed —
   * ReviewItem records are created only on recordRating() via upsert.
   *
   * Source filters:
   *   - "due": No ReviewItem record exists (new) OR nextReview <= now
   *   - "recent": lastReviewed within 7 days
   *   - "all": Skip filter — return everything
   *   - "scheduled" / "new": the daily run's word queue (word type only), in a stable order
   *
   * @param userId
   * @param options
   * @returns shuffled review items with SRS state
   */
  async getReviewItems(
    userId: string,
    { source = "due", type = "", limit = 10 }: ReviewOptions = {},
  ): Promise<ReviewItemOutput[]> {
    // Exact normalized type match (Epic 35 / Story 35-3): normalizeReviewItemType
    // is the single mapper — canonical SRS_ITEM_TYPES pass through, legacy
    // aliases (pinyin, tones, radicals, char-radical, ...) map to canonical,
    // and an unknown non-empty type matches nothing.
    const includeAll = !type;
    const normalizedType = includeAll ? null : normalizeReviewItemType(type);
    if (!includeAll && normalizedType === null) {
      return [];
    }

    const requestedLimit = Number.isFinite(limit) && limit > 0 ? Math.max(0, Math.floor(limit)) : 0;

    // Get user's SRS state for all review items
    const srsItems = await this.reviewRepository.findByUserAndTypes(userId, SRS_ITEM_TYPES);
    const srsByKey = new Map(
      srsItems.map((r: SrsRecord) => [srsKey(r.itemType, r.itemId, r.skillDimension ?? null), r]),
    );

    const now = new Date();
    const sevenDaysAgo = new Date(now.getTime() - 7 * 86400000);

    // Each lane builds at most `requestedLimit` items (never the full pool),
    // shuffled and source-filtered. When no type is given the session is
    // balanced across all five lanes instead of being dominated by `word`.
    const lanesToLoad: string[] = includeAll ? [...SRS_ITEM_TYPES] : [normalizedType as string];

    const loadToneLane = async (): Promise<ReviewItemOutput[]> => {
      const tones = await prisma.tone.findMany({ orderBy: { number: "asc" } });
      return collectUpTo(
        tones,
        (tone) => {
          const key = srsKey("tone-syllable", String(tone.number));
          const srs = srsByKey.get(key) ?? null;
          return buildToneItem(tone, srs, now, sevenDaysAgo, source);
        },
        requestedLimit,
      );
    };

    const loadWordLane = async (): Promise<ReviewItemOutput[]> => {
      const words = await this.reviewRepository.findWordReviewPool();
      const skillDimension = SKILL_DIMENSIONS.DIGITAL_RECOGNITION;
      if (source === "scheduled" || source === "new") {
        return buildRunWordItems(words, srsByKey, now, source, requestedLimit);
      }
      return collectUpTo(
        words,
        (word) => {
          const key = srsKey("word", word.id, skillDimension);
          const srs = srsByKey.get(key) ?? null;
          return buildWordItem(word, srs, now, sevenDaysAgo, source, skillDimension);
        },
        requestedLimit,
      );
    };

    const loadRadicalLane = async (): Promise<ReviewItemOutput[]> => {
      const radicals = await prisma.radical.findMany();
      return collectUpTo(
        radicals,
        (radical) => {
          const key = srsKey("radical", radical.id);
          const srs = srsByKey.get(key) ?? null;
          return buildRadicalItem(radical, srs, now, sevenDaysAgo, source, radicals);
        },
        requestedLimit,
      );
    };

    const loadCharacterRadicalLane = async (): Promise<ReviewItemOutput[]> => {
      const dbRecords = await prisma.characterRadical.findMany({
        include: {
          character: { select: { glyph: true, definition: true } },
        },
      });

      const radicals = await prisma.radical.findMany();
      const radicalById = new Map(radicals.map((r) => [r.id, r]));

      const pairs: Array<{
        radical: ContentItem;
        record: (typeof dbRecords)[number];
      }> = [];
      for (const record of dbRecords) {
        const radical = radicalById.get(record.radicalId);
        if (!radical) continue;
        pairs.push({ radical, record });
      }

      return collectUpTo(
        pairs,
        ({ radical, record }) => {
          const charGlyph = record.characterGlyph;
          const key = srsKey("character-radical", charGlyph);
          const srs = srsByKey.get(key) ?? null;
          const charData = { glyph: charGlyph, meaning: record.character?.definition ?? undefined };
          return buildCharacterRadicalItem(radical, charData, srs, now, sevenDaysAgo, source);
        },
        requestedLimit,
      );
    };

    const loadPinyinLane = async (): Promise<ReviewItemOutput[]> => {
      const combos = await fetchPinyinCombos();
      const seenComboKeys = new Set<string>();
      return collectUpTo(
        combos,
        (combo) => {
          const initial = combo.initial || "";
          const final = combo.final || "";
          const comboKey = `${initial}-${final}`;

          if (seenComboKeys.has(comboKey)) return null;
          seenComboKeys.add(comboKey);

          // Extract character and meaning from first character mapping, if available
          const firstMapping = combo.characterMappings?.[0];
          const characterGlyph = firstMapping?.character?.glyph ?? null;
          const meaning = null; // PinyinSyllable doesn't carry meaning directly

          const adapter = {
            id: combo.id,
            initialId: initial,
            finalId: final,
            tone: combo.tone,
            syllable: combo.syllable,
            character: characterGlyph,
            meaning,
          };

          const key = srsKey("pinyin-syllable", comboKey);
          const srs = srsByKey.get(key) ?? null;
          return buildPinyinItem(adapter, srs, now, sevenDaysAgo, source, comboKey);
        },
        requestedLimit,
      );
    };

    const laneLoaders: Record<string, () => Promise<ReviewItemOutput[]>> = {
      "pinyin-syllable": loadPinyinLane,
      "tone-syllable": loadToneLane,
      radical: loadRadicalLane,
      "character-radical": loadCharacterRadicalLane,
      word: loadWordLane,
    };

    if (requestedLimit === 0) {
      return [];
    }

    const loadedLanes = await Promise.all(
      lanesToLoad.map(async (lane) => {
        const loader = laneLoaders[lane];
        return [lane, loader ? await loader() : []] as const;
      }),
    );
    const builtByLane = new Map(loadedLanes);

    let items: ReviewItemOutput[];
    if (includeAll) {
      // Balanced per-lane quotas: base share to every lane plus the remainder
      // round-robin, so a mixed session cannot be dominated by the word pool.
      // Any shortfall from a lane with fewer eligible items is redistributed.
      items = [];
      const taken = new Map<string, number>();
      const base = Math.floor(requestedLimit / lanesToLoad.length);
      const remainder = requestedLimit % lanesToLoad.length;
      lanesToLoad.forEach((lane, index) => {
        const quota = Math.min(requestedLimit, base + (index < remainder ? 1 : 0));
        const laneItems = builtByLane.get(lane) ?? [];
        const picked = quota > 0 ? laneItems.slice(0, quota) : [];
        items.push(...picked);
        taken.set(lane, picked.length);
      });

      let progressed = true;
      while (items.length < requestedLimit && progressed) {
        progressed = false;
        for (const lane of lanesToLoad) {
          if (items.length >= requestedLimit) break;
          const laneItems = builtByLane.get(lane) ?? [];
          const nextIndex = taken.get(lane) ?? 0;
          if (nextIndex < laneItems.length) {
            items.push(laneItems[nextIndex]);
            taken.set(lane, nextIndex + 1);
            progressed = true;
          }
        }
      }
    } else {
      items = builtByLane.get(lanesToLoad[0]) ?? [];
    }

    return shuffleArray(items).slice(0, requestedLimit);
  }

  /**
   * Record a rating for a review item and compute the next review date.
   * Scheduling is FSRS via `@mandarin/srs-core` (Epic 45 / Story 45-04) with the learner's
   * stored parameters; `again|good|easy` only, never `Hard`. A scheduling error throws.
   */
  async recordRating(
    userId: string,
    { itemType, itemId, rating, source, skillDimension, responseMs }: RatingInput,
  ): Promise<RatingResult> {
    if (!itemType || !itemId || !rating) {
      throw new Error("itemType, itemId, and rating are required");
    }
    if (!["again", "good", "easy"].includes(rating)) {
      throw new Error("rating must be 'again', 'good', or 'easy'");
    }
    // Epic 35 / Story 35-4 (D8): `quiz_failure` is the internal source for a
    // review item seeded by a failed quiz answer. It flows to both the
    // SrsCardState row (`source`) and the `review_rating` activity payload.
    const validSources = ["due", "recent", "all", "viewed", "quiz_failure"];
    if (source && !validSources.includes(source)) {
      throw new Error(
        `Failed to record rating: source must be one of '${validSources.join("', '")}'`,
      );
    }
    if (
      skillDimension !== undefined &&
      skillDimension !== null &&
      !isSkillDimension(skillDimension)
    ) {
      throw new Error(
        `Failed to record rating: skillDimension must be one of '${SKILL_DIMENSION_VALUES.join("', '")}'`,
      );
    }

    // Epic 38 / Story 38-3: the server closes writing for `fast_casual` on
    // every rating path, not only `POST /v1/study/handwriting/rate`.
    if (skillDimension === SKILL_DIMENSIONS.HANDWRITING && this.trackReader) {
      const track = await this.trackReader.findTrack(userId);
      if (track === WRITING_SUPPRESSED_TRACK) throw new HandwritingSuppressedError();
    }

    const current = await this.reviewRepository.findByUserAndItem(
      userId,
      itemType,
      itemId,
      skillDimension ?? null,
    );

    // The server clock is read once per request and passed to the scheduler as `now`.
    const now = new Date();
    const params = this.paramsReader ? await this.paramsReader.findParams(userId) : DEFAULT_PARAMS;

    // Epic 45 / Story 45-04: FSRS scheduling via srs-core. No fallback to interval arithmetic:
    // a scheduling error propagates before any write, so the rating is not persisted.
    const scheduled = next(srsRowToCard(current, now), now, rating as SrsGrade, params).card;
    const intervalDays = scheduled.scheduled_days;
    const nextReview = scheduled.due;

    // If "again", it's marked as incorrect (doesn't increment correctCount)
    const correctCount = (current?.correctCount || 0) + (rating !== "again" ? 1 : 0);

    const projectsRecognition =
      itemType === "word" && skillDimension === SKILL_DIMENSIONS.DIGITAL_RECOGNITION;

    // Epic 35 / Story 35-2 (D2): audio_spoken rows carry mastery counters.
    // Other dimensions and the legacy `null` row stay untouched.
    const mastery =
      skillDimension === SKILL_DIMENSIONS.AUDIO_SPOKEN
        ? audioSpokenMasteryUpdate(current, rating, now)
        : {};

    // Epic 32 / Story 32-5 + Epic 45 blocking fix: the review_rating event is written
    // inside the same transaction as the SrsCardState upsert (via the repository's
    // afterWrite hook, which receives that transaction's client). Build the payload
    // conditionally so no `undefined` optional keys are sent to the strict schema.
    const payload: ReviewRatingPayload = { itemType, itemId, rating };
    if (skillDimension !== undefined && skillDimension !== null) {
      payload.skillDimension = skillDimension;
    }
    if (source !== undefined && source.length > 0) {
      payload.source = source;
    }
    if (responseMs !== undefined) {
      payload.responseMs = responseMs;
    }

    // A failed event write throws out of the transaction, rolling back the upsert,
    // and the error propagates to the caller. It is not swallowed.
    await this.reviewRepository.upsert(
      userId,
      itemType,
      itemId,
      {
        studyCount: (current?.studyCount || 0) + 1,
        correctCount,
        lastReviewed: now,
        nextReview,
        intervalDays,
        source: source || "viewed",
        ...srsCardColumns(scheduled),
        ...mastery,
      },
      skillDimension ?? null,
      async (tx) => {
        if (projectsRecognition) {
          await projectWordRecognition(tx, { userId, wordId: itemId });
        }
        await this.activityService.recordWithin(tx, userId, { type: "review_rating", payload });
      },
    );

    return { nextReview, intervalDays, studyCount: (current?.studyCount || 0) + 1 };
  }

  /**
   * Get count of due items.
   *
   * Resolves the requested type through the same `normalizeReviewItemType`
   * mapper as `getReviewItems` (Epic 35 / Story 35-3): canonical values and
   * legacy aliases count their canonical lane; an unknown non-empty type
   * matches nothing (0); an empty type counts all due rows.
   */
  async getDueCount(userId: string, type: string = ""): Promise<number> {
    if (!type) {
      return this.reviewRepository.countDue(userId, "");
    }
    const normalizedType = normalizeReviewItemType(type);
    if (normalizedType === null) {
      return 0;
    }
    return this.reviewRepository.countDue(userId, normalizedType);
  }
}
