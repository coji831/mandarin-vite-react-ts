/**
 * @file services/guestReviewSource.ts
 * @description Session-local review queue for GUESTS (rework-proposal §1).
 *
 * BM-1's only lock is PERSISTENCE, not practice: a guest must be able to do a
 * review and meet the wall at "keep it". The SRS endpoints
 * (`/v1/review/items`, `/v1/review/result`) are requireAuth, so a guest queue
 * cannot come from them — it is derived here from content the API serves to
 * everyone (pinyin/tones pool, pinyin→Hanzi map, radicals), lives in memory for
 * the session, and is never written back. That is exactly what "session-local"
 * means: nothing to persist, so nothing to lock.
 *
 * Epic 35 / Story 35-3 (D7): callers send canonical `SRS_ITEM_TYPES` values;
 * legacy aliases (`pinyin`, `tones`, `radicals`, `char-radical`) are
 * normalized here as well so an older deep-link still resolves. `word`
 * reuses the pinyin step (`reviewStrategyRegistry.word` aliases the pinyin
 * strategy) and — because a guest has no SRS word pool — derives from the
 * same public syllable pool instead of returning an empty queue.
 *
 * Derivation rules (all types are built so the prompt does not contain the
 * answer):
 *  - `pinyin-syllable` / `word` → show the glyph, type its pinyin.
 *  - `tone-syllable` → show the glyph, pick its tone.
 *  - `radical` / `character-radical` → show the radical, pick its meaning.
 *
 * In-session scheduling (Story 45-06): ratings are scheduled with
 * `@mandarin/srs-core` using `DEFAULT_PARAMS` (retention 0.90, no per-user fit).
 * Cards live in a module-level map for the lifetime of the page only. Nothing is
 * written to storage and no request is made (BM-1). Only `again|good|easy` are
 * accepted; `Hard` is not part of the product's grade set.
 */
import { normalizeReviewItemType } from "@mandarin/shared-constants";
import {
  applyToneMark,
  extractToneNumber,
  resolveHanzi,
  stripToneAndDigits,
} from "@mandarin/shared-utils";
import { DEFAULT_PARAMS, createCard, next, type Card, type SrsGrade } from "@mandarin/srs-core";
import { fetchPinyinCharacterMap } from "shared/services";
import { foundationsService, type PinyinTonesPool } from "features/foundations";
import { radicalsService, type RadicalData } from "features/radicals";
import type { ReviewItem, ReviewItemType } from "../types";

/** In-memory guest cards keyed by review item id. Session-local; never persisted. */
const guestCards = new Map<string, Card>();

/**
 * Applies one guest rating to the in-session card for `itemId` and returns the
 * updated card. A card with no history starts in the New state at `now`.
 * Uses the shared default parameters; no network call and no storage write.
 */
export function recordGuestRating(itemId: string, grade: SrsGrade, now: Date = new Date()): Card {
  const current = guestCards.get(itemId) ?? createCard(now);
  const { card } = next(current, now, grade, DEFAULT_PARAMS);
  guestCards.set(itemId, card);
  return card;
}

/** The in-session card for `itemId`, or undefined if the item was never rated. */
export function getGuestCard(itemId: string): Card | undefined {
  return guestCards.get(itemId);
}

/**
 * Orders items for the guest session: unrated items first (original order), then
 * rated items by ascending due time. Items with a due time in the future sort last.
 */
export function orderGuestItemsByDue(items: ReviewItem[]): ReviewItem[] {
  const unrated = items.filter((item) => !guestCards.has(item.id));
  const rated = items
    .filter((item) => guestCards.has(item.id))
    .sort((a, b) => {
      const dueA = (guestCards.get(a.id) as Card).due.getTime();
      const dueB = (guestCards.get(b.id) as Card).due.getTime();
      return dueA - dueB;
    });
  return [...unrated, ...rated];
}

/** Clears every in-session guest card. Used between sessions and by tests. */
export function resetGuestSchedule(): void {
  guestCards.clear();
}

/** How many items a guest session holds (one page, no scheduling). */
export const GUEST_QUEUE_SIZE = 20;

/** Deterministic shuffle — a session is varied but a test run is repeatable. */
function rotate<T>(items: T[], seed: number): T[] {
  if (items.length === 0) return items;
  const offset = seed % items.length;
  return [...items.slice(offset), ...items.slice(0, offset)];
}

type Syllable = { syllable: string; glyph: string; tone: number };

/** Every pool syllable that resolves to a Hanzi glyph, deduped by glyph. */
function collectSyllables(
  pool: PinyinTonesPool,
  charMap: Record<string, string | null>,
): Syllable[] {
  const seen = new Set<string>();
  const out: Syllable[] = [];

  for (const combination of pool.combinations) {
    for (const tone of combination.tones) {
      if (!tone) continue;
      const glyph = resolveHanzi(tone, charMap);
      if (!glyph || seen.has(glyph)) continue;
      seen.add(glyph);
      out.push({ syllable: tone, glyph, tone: extractToneNumber(tone) });
    }
  }

  return out;
}

/**
 * Build pinyin-step items from the public syllable pool. `word` shares the
 * pinyin step, so the guest `word` queue reuses this derivation and only the
 * item type (and id prefix) differs.
 */
function syllableItems(syllables: Syllable[], itemType: "pinyin-syllable" | "word"): ReviewItem[] {
  const idPrefix = itemType === "word" ? "guest-word" : "guest-pinyin";
  return syllables.map(({ syllable, glyph, tone }) => ({
    id: `${idPrefix}-${glyph}`,
    itemType,
    itemId: glyph,
    // `front` is what the card shows as the answer; tone marks keep it readable.
    front: applyToneMark(stripToneAndDigits(syllable), tone),
    back: stripToneAndDigits(syllable),
    plainPinyin: stripToneAndDigits(syllable),
    character: glyph,
    correctTone: tone,
  }));
}

function toneItems(syllables: Syllable[]): ReviewItem[] {
  return syllables.map(({ syllable, glyph, tone }) => ({
    id: `guest-tone-${glyph}`,
    itemType: "tone-syllable" as ReviewItemType,
    itemId: glyph,
    front: applyToneMark(stripToneAndDigits(syllable), tone),
    back: stripToneAndDigits(syllable),
    plainPinyin: stripToneAndDigits(syllable),
    character: glyph,
    correctTone: tone,
  }));
}

/**
 * Radical items use the option step: the card shows the radical and offers four
 * meanings. `RadicalMeaningReviewStrategy` reads the expected answer from
 * `pinyinPlain`, so that field carries the correct option id here (same contract
 * the SRS payload uses).
 */
function radicalItems(radicals: RadicalData[], seed: number): ReviewItem[] {
  const pool = radicals.filter((r) => r.meaning);
  if (pool.length < 4) return [];

  return pool.map((radical) => {
    const distractors = rotate(
      pool.filter((r) => r.id !== radical.id),
      seed + radical.kangxi_index,
    ).slice(0, 3);
    const correctOptionId = `opt-${radical.id}`;
    const options = [
      { id: correctOptionId, glyph: radical.glyph, meaning: radical.meaning },
      ...distractors.map((d) => ({ id: `opt-${d.id}`, glyph: d.glyph, meaning: d.meaning })),
    ];
    return {
      id: `guest-radical-${radical.id}`,
      itemType: "radical" as ReviewItemType,
      itemId: radical.id,
      front: radical.name_pinyin,
      back: radical.meaning,
      pinyinPlain: correctOptionId,
      character: radical.glyph,
      meaning: radical.meaning,
      options: rotate(options, radical.kangxi_index),
    };
  });
}

/**
 * Build the guest's in-memory queue for the requested content type.
 * Returns an empty array when the type has no derivable items — the caller then
 * renders the same "no items" state a registered learner would see.
 */
export async function fetchGuestReviewItems(
  type: string,
  limit: number = GUEST_QUEUE_SIZE,
): Promise<ReviewItem[]> {
  const canonicalType = normalizeReviewItemType(type);

  if (canonicalType === "radical" || canonicalType === "character-radical") {
    const radicals = await radicalsService.loadAllRadicals();
    return radicalItems(radicals, 7).slice(0, limit);
  }

  const [pool, charMap] = await Promise.all([
    foundationsService.getPinyinTonesPool(),
    fetchPinyinCharacterMap(),
  ]);
  const syllables = collectSyllables(pool, charMap);

  if (canonicalType === "tone-syllable") {
    return rotate(toneItems(syllables), 3).slice(0, limit);
  }
  if (canonicalType === "word") {
    return rotate(syllableItems(syllables, "word"), 3).slice(0, limit);
  }
  // pinyin-syllable, plus the existing fallback for any legacy/unknown value.
  return rotate(syllableItems(syllables, "pinyin-syllable"), 3).slice(0, limit);
}
