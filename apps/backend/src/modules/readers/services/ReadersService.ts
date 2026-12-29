/**
 * @file apps/backend/src/modules/readers/services/ReadersService.ts
 * @description Passage management and generation business logic.
 *
 * Clean Architecture: Application Service / Use Case.
 * Orchestrates passage generation via `IAIGateway` + `IAIQuota`, segmentation
 * and persistence.
 */

import type { IAIQuota } from "@mandarin/shared-types";
import { getStudiedSet, isMastered } from "@mandarin/shared-constants";
import { createLogger } from "../../../shared/utils/logger.js";
import { ReadersRepository } from "../repositories/ReadersRepository.js";
import { SegmenterService } from "./SegmenterService.js";
import { PassageGenerationService } from "./PassageGenerationService.js";
import { ReadersAudioService } from "./ReadersAudioService.js";
import { toQuotaHttpException, type AIUsageContext } from "../../ai/index.js";
import type { LearnerTrackService } from "../../progression/index.js";
import type { ReviewRepository } from "../../review/index.js";
import type { CacheService } from "../../../shared/infrastructure/cache/CacheService.js";
import { pinyinStringToToneMarks } from "../../../shared/utils/pinyinFormatUtils.js";
import {
  PassageNotFoundError,
  RateLimitExceededError,
  PassageGenerationError,
  ValidationError,
  WordNotFoundError,
} from "../types/readers-errors.js";
import type {
  PassageRecord,
  PassageListItem,
  PassageContent,
  PassageReadModel,
  PassageViewSentence,
  PassageViewWord,
  WordSegment,
  WordLookupData,
  WordSaveData,
  PassageRecommendation,
  HskProfile,
  EnrichedSentence,
} from "../types/readers.js";
import type { PassageAudioResponse } from "../types/readers-audio.js";
import { deriveKnownWordIds } from "./knownWords.js";
import {
  READER_MODES,
  hasMasteredAudioSpoken,
  resolveReaderMode,
  type ReaderMode,
} from "./readerMode.js";
import type { PivotSignal } from "./pivotSignal.js";
import { saveDimensionForTrack, toneNumbersFor } from "./wordLookup.js";
import {
  RECOMMENDATION_SEGMENT_CONCURRENCY,
  hanziTokenWordIds,
  knownShareOf,
  mapWithConcurrency,
  rankRecommendations,
  type RecommendationCandidate,
} from "./recommendations.js";

const logger = createLogger("ReadersService");

/**
 * Maximum number of generated passages a user can store (storage cap, not an
 * AI-generation cap — kept; the daily AI gate is `IAIQuota.consume`).
 */
const MAX_USER_PASSAGES = 5;

/** Passage cache TTL: 1 hour for segmented results. */
const PASSAGE_CACHE_TTL = 3600;

/** Word-pinyin is usable for a pill only when it carries a reading (non-null, non-blank). */
function hasPinyin(pinyin: string | null): boolean {
  return pinyin !== null && pinyin.trim() !== "";
}

/** The full Hanzi text of a passage, sentences joined in reading order. */
function passageText(content: PassageContent): string {
  return content.sentences.map((sentence) => sentence.text).join("");
}

/**
 * Readers Service — manages reading passages: listing, retrieval, AI generation, and audio sync.
 */
export class ReadersService {
  private readonly repository: ReadersRepository;
  private readonly passageGenService: PassageGenerationService;
  private readonly segmenterService: SegmenterService;
  private readonly cacheService: CacheService;
  private readonly readersAudioService: ReadersAudioService;
  private readonly aiQuota: IAIQuota;
  private readonly learnerTrackService: Pick<LearnerTrackService, "getTrack">;
  private readonly pivotSignal: PivotSignal;
  private readonly reviewRepository: Pick<ReviewRepository, "enqueueWordItem">;

  constructor(
    repository: ReadersRepository,
    passageGenService: PassageGenerationService,
    segmenterService: SegmenterService,
    cacheService: CacheService,
    readersAudioService: ReadersAudioService,
    aiQuota: IAIQuota,
    learnerTrackService: Pick<LearnerTrackService, "getTrack">,
    pivotSignal: PivotSignal,
    reviewRepository: Pick<ReviewRepository, "enqueueWordItem">,
  ) {
    this.repository = repository;
    this.passageGenService = passageGenService;
    this.segmenterService = segmenterService;
    this.cacheService = cacheService;
    this.readersAudioService = readersAudioService;
    this.aiQuota = aiQuota;
    this.learnerTrackService = learnerTrackService;
    this.pivotSignal = pivotSignal;
    this.reviewRepository = reviewRepository;
    logger.info("Initialized Readers Service");
  }

  /**
   * List the curated passages visible to the caller, optionally filtered by HSK level
   * (Epic 54 / Story 54-2). Visibility is applied in the repository query; generated
   * passages are then dropped, so the list holds curated texts only.
   *
   * A guest gets `knownShare: null`. A signed-in caller gets the share of Hanzi word tokens
   * in the studied set (`getStudiedSet`, studied words only, no HSK fallback), so a caller
   * with no studied word reads 0. `completed` is true once the caller finished the text.
   */
  async listPassages(hskLevel?: number, userId?: string): Promise<PassageListItem[]> {
    const visible = await this.repository.findPassages(hskLevel, userId);
    const passages = visible.filter((p) => p.generatedById === null);

    if (!userId) {
      return passages.map((p) => ({ ...p, knownShare: null, completed: false }));
    }

    const completedIds = new Set(await this.repository.findCompletedPassageIds(userId));
    const studied = getStudiedSet(await this.repository.findStudiedWordRows(userId));
    if (studied.size === 0) {
      return passages.map((p) => ({ ...p, knownShare: 0, completed: completedIds.has(p.id) }));
    }

    return mapWithConcurrency(
      passages,
      RECOMMENDATION_SEGMENT_CONCURRENCY,
      async (passage): Promise<PassageListItem> => {
        const { segments } = await this.resolveSegments(
          passage.id,
          passage.content as PassageContent,
        );
        return {
          ...passage,
          knownShare: knownShareOf(hanziTokenWordIds(segments), studied),
          completed: completedIds.has(passage.id),
        };
      },
    );
  }

  /**
   * Get a full passage with segmented result and HSK profile.
   * Uses the SegmenterService on first read and caches the result.
   * Increments access count.
   * When userId is provided, computes per-word known status.
   * The render mode and per-token pill state are derived on every read (never cached).
   * A passage the caller may not see throws PassageNotFoundError, the same as a missing one.
   */
  async getPassage(id: string, userId?: string): Promise<PassageReadModel> {
    const passage = await this.repository.findPassageById(id, userId);
    if (!passage) {
      throw new PassageNotFoundError(id);
    }

    // Increment access counter (fire-and-forget)
    void this.repository.incrementAccessCount(id).catch((err) => {
      logger.warn(`Failed to increment access count for passage ${id}`, err);
    });

    const content = passage.content as PassageContent;
    const { segments, hskProfile } = await this.resolveSegments(id, content);

    const knownWordIds = userId ? await this.computeKnownWordIds(userId, segments) : undefined;
    const enriched = this.segmenterService.enrichSentences(
      content.sentences,
      segments,
      knownWordIds,
    );
    const view = await this.buildPassageView(enriched, userId);

    return { passage, segments, hskProfile, enrichedSentences: view.sentences, mode: view.mode };
  }

  /**
   * Get a raw passage by ID without segmentation or enrichment, visible to the caller.
   * Returns null if not found or not visible.
   */
  async getRawPassage(id: string, userId?: string): Promise<PassageRecord | null> {
    return this.repository.findPassageById(id, userId);
  }

  /**
   * Get audio URLs for all sentences in a passage.
   * Validates the passage is visible to the caller (a hidden passage throws
   * PassageNotFoundError, the same as a missing one), then delegates to ReadersAudioService.
   */
  async getPassageAudio(
    id: string,
    usage?: AIUsageContext,
    userId?: string,
  ): Promise<PassageAudioResponse> {
    const passage = await this.repository.findPassageById(id, userId);
    if (!passage) {
      throw new PassageNotFoundError(id);
    }

    return usage === undefined
      ? this.readersAudioService.getPassageAudio(passage)
      : this.readersAudioService.getPassageAudio(passage, usage);
  }

  /**
   * Generate a new passage on a given topic for the user.
   *
   * Flow:
   *   1. Storage cap (MAX_USER_PASSAGES) + shared daily AI quota (`IAIQuota`)
   *   2. Derive user's known HSK level from CharacterProgress
   *   3. Call PassageGenerationService (prompt + IAIGateway)
   *   4. Parse, segment, compute HSK profile
   *   5. Save to database with generatedById = userId
   *   6. Return the passage with segmented data
   */
  async generatePassage(topic: string, userId: string): Promise<PassageReadModel> {
    // Step 1: storage cap (kept) + shared daily AI quota (replaces the old local cap)
    await this.checkStorageLimit(userId);
    const decision = await this.aiQuota.consume({ feature: "passage", userId });
    if (!decision.allowed) {
      throw toQuotaHttpException(decision);
    }

    // Step 2: Derive user's known HSK level
    const knownHskLevel = await this.getUserKnownLevel(userId);
    const targetHskLevel = knownHskLevel;

    // Step 3: Generate passage through the AI gateway (prompt registry)
    const passageResult = await this.passageGenService.generatePassage({
      topic,
      hskLevel: targetHskLevel,
      userId,
    });

    // Validate response has at least one sentence
    if (!passageResult.sentences || passageResult.sentences.length === 0) {
      throw new PassageGenerationError("Generated passage has no sentences");
    }

    // Step 5: Segment and compute HSK profile
    const fullText = passageResult.sentences.map((s) => s.text).join("");
    const segments = this.segmenterService.segment(fullText);
    const hskProfile = await this.segmenterService.getHskProfile(fullText);

    // Build passage content
    const content: PassageContent = {
      sentences: passageResult.sentences,
      metadata: { topic, generatedFromLevel: knownHskLevel },
    };

    // Step 6: Save to database
    const nextIndex = (await this.repository.getMaxPassageIndex(targetHskLevel)) + 1;
    const passage = await this.repository.createPassage({
      hskLevel: targetHskLevel,
      passageIndex: nextIndex,
      title: topic,
      content,
      wordCount: segments.length,
      knownWordRatio: hskProfile.knownWordRatio,
      targetHskLevel,
      generatedById: userId,
    });

    logger.info(
      `Generated passage for user ${userId}: "${topic}" (HSK ${targetHskLevel}, ${segments.length} words)`,
    );

    const knownWordIds = await this.computeKnownWordIds(userId, segments);
    const enriched = this.segmenterService.enrichSentences(
      passageResult.sentences,
      segments,
      knownWordIds,
    );
    const view = await this.buildPassageView(enriched, userId);

    return { passage, segments, hskProfile, enrichedSentences: view.sentences, mode: view.mode };
  }

  /**
   * Segments and HSK profile for one passage: read from the segment cache, or computed
   * and cached on a miss. Shared by the passage read and the recommendation scorer.
   */
  private async resolveSegments(
    id: string,
    content: PassageContent,
  ): Promise<{ segments: WordSegment[]; hskProfile: HskProfile }> {
    const fullText = content.sentences.map((s) => s.text).join("");

    // Check cache for pre-computed segments
    const cacheKey = `passage:segments:${id}`;
    let segments: WordSegment[] | null = null;
    let hskProfile: HskProfile | null = null;

    try {
      const cached = await this.cacheService.get(cacheKey);
      if (cached !== null) {
        const parsed = JSON.parse(cached) as { segments: WordSegment[]; hskProfile: HskProfile };
        segments = parsed.segments;
        hskProfile = parsed.hskProfile;
      }
    } catch {
      logger.warn(`Cache read failed for passage ${id}, re-computing`);
    }

    // Compute segments if not cached
    if (!segments || !hskProfile) {
      segments = this.segmenterService.segment(fullText);
      hskProfile = await this.segmenterService.getHskProfile(fullText);

      // Cache the result
      try {
        await this.cacheService.set(cacheKey, { segments, hskProfile }, PASSAGE_CACHE_TTL);
      } catch {
        logger.warn(`Cache write failed for passage ${id}`);
      }
    }

    return { segments, hskProfile };
  }

  /**
   * Derive the render mode and the mastery inputs for one read. A guest (no userId)
   * reads in `pinyin_assisted` with no evidence lookup. A signed-in learner's mode
   * comes from the current track, the pivot signal and the `audio_spoken` evidence:
   * nothing is cached, so removing mastery changes the next read (Epic 39 AC4).
   */
  private async resolveRenderState(
    userId?: string,
  ): Promise<{ mode: ReaderMode; masteredWordIds: ReadonlySet<string> }> {
    if (!userId) {
      return { mode: READER_MODES.PINYIN_ASSISTED, masteredWordIds: new Set<string>() };
    }

    const track = await this.learnerTrackService.getTrack(userId);
    const pivotReached = await this.pivotSignal.isPivotReached(userId);
    const evidence = await this.repository.findAudioSpokenWordEvidence(userId);

    const masteredWordIds = new Set(
      evidence.filter((row) => isMastered(row)).map((row) => row.itemId),
    );
    const mode = resolveReaderMode({
      track,
      pivotReached,
      hasMasteredAudioSpoken: hasMasteredAudioSpoken(evidence),
    });
    return { mode, masteredWordIds };
  }

  /**
   * Build the served view of enriched sentences for the resolved mode.
   *
   * - `rolling_preview`: a token is pill-eligible when its word is mastered on
   *   `audio_spoken` AND the token has a pinyin to show (a null or blank pinyin is never
   *   eligible, since the client draws a pill only with pinyin). Eligible tokens are ranked with `Word.isFoundationalAnchor`
   *   first (ordering only, no cap); the sort is stable, so reading order holds
   *   within each class.
   * - `clean_hanzi`: the sentence `pinyin` key and every word's `pinyin` key are
   *   removed, not blanked. Reveal data comes only from the word lookup.
   * - every other mode: no pills; sentence and word `pinyin` are kept.
   */
  private async buildPassageView(
    sentences: EnrichedSentence[],
    userId?: string,
  ): Promise<{ mode: ReaderMode; sentences: PassageViewSentence[] }> {
    const { mode, masteredWordIds } = await this.resolveRenderState(userId);

    const candidates: Array<{ key: string; wordId: string }> = [];
    if (mode === READER_MODES.ROLLING_PREVIEW) {
      sentences.forEach((sentence, s) => {
        sentence.words.forEach((word, w) => {
          if (word.wordId !== null && masteredWordIds.has(word.wordId) && hasPinyin(word.pinyin)) {
            candidates.push({ key: `${s}:${w}`, wordId: word.wordId });
          }
        });
      });
    }

    const anchorIds =
      candidates.length === 0
        ? new Set<string>()
        : new Set(
            await this.repository.findFoundationalAnchorWordIds([
              ...new Set(candidates.map((c) => c.wordId)),
            ]),
          );
    const ordered = [...candidates].sort(
      (a, b) => Number(anchorIds.has(b.wordId)) - Number(anchorIds.has(a.wordId)),
    );
    const rankByKey = new Map(ordered.map((candidate, rank) => [candidate.key, rank]));

    const views = sentences.map((sentence, s): PassageViewSentence => {
      const words: PassageViewWord[] = sentence.words.map((word, w) => {
        const rank = rankByKey.get(`${s}:${w}`) ?? null;
        const pill = { pillEligible: rank !== null, pillRank: rank };
        if (mode === READER_MODES.CLEAN_HANZI) {
          const { pinyin: _wordPinyin, ...withoutPinyin } = word;
          return { ...withoutPinyin, ...pill };
        }
        return { ...word, ...pill };
      });
      if (mode === READER_MODES.CLEAN_HANZI) {
        const { pinyin: _pinyin, ...withoutPinyin } = sentence;
        return { ...withoutPinyin, words };
      }
      return { ...sentence, words };
    });

    return { mode, sentences: views };
  }

  /**
   * Compute the set of words a learner knows in these segments.
   *
   * The rule is the same predicate the Phase 3→4 gate counts: a character is
   * known when `CharacterProgress.confidence > 0`, and a word is known when all
   * of its characters are (Epic 27 / Story 27-8). A learner with no recognition
   * rows at all falls back to the derived HSK level, explicitly labelled below,
   * so a brand-new reader still gets a sensible answer.
   */
  private async computeKnownWordIds(userId: string, segments: WordSegment[]): Promise<Set<string>> {
    const wordIds = Array.from(
      new Set(segments.map((segment) => segment.wordId).filter((id): id is string => Boolean(id))),
    );

    if (wordIds.length === 0) {
      return new Set();
    }

    if ((await this.repository.countKnownCharacters(userId)) > 0) {
      const links = await this.repository.findWordCharacters(wordIds);
      const knownCharacterIds = new Set(
        await this.repository.findKnownCharacterIds(
          userId,
          Array.from(new Set(links.map((link) => link.characterId))),
        ),
      );

      return deriveKnownWordIds(links, knownCharacterIds);
    }

    // Cold-start fallback: no recognition rows yet, so answer from the derived level.
    const knownHskLevel = await this.getUserKnownLevel(userId);
    const knownWordIds = new Set<string>();

    for (const seg of segments) {
      if (seg.wordId) {
        const hskLevel = this.segmenterService.getWordHskLevel(seg.wordId);
        if (hskLevel !== null && hskLevel <= knownHskLevel) {
          knownWordIds.add(seg.wordId);
        }
      }
    }

    return knownWordIds;
  }

  /**
   * Check the total storage cap (MAX_USER_PASSAGES) for the user. Throws
   * RateLimitExceededError when the user already stores the maximum number of
   * generated passages. The daily AI generation gate is `IAIQuota.consume`
   * (Epic 34 / Story 34-6 removed the old epic-local daily cap).
   */
  private async checkStorageLimit(userId: string): Promise<void> {
    const totalCount = await this.repository.countUserGenerated(userId);
    if (totalCount >= MAX_USER_PASSAGES) {
      throw new RateLimitExceededError(
        `Storage limit reached (max ${MAX_USER_PASSAGES} generated passages). Delete some to generate more.`,
      );
    }
  }

  /**
   * Derive the user's known HSK level from CharacterProgress data.
   *
   * For each HSK level 1-6, calculate what percentage of characters the user has
   * studied at confidence >= 0.8. Return the highest level with >= 80% coverage.
   * If no level meets the threshold, return 1 (safe default for beginners).
   */
  async getUserKnownLevel(userId: string): Promise<number> {
    try {
      const results = await this.repository.getUserCharacterCoverage(userId);

      // Find the highest level with coverage >= 0.8
      let knownLevel = 1; // Safe default
      for (const row of results) {
        if (row.coverageRatio >= 0.8) {
          knownLevel = row.hskLevel;
        }
      }

      logger.info(`User ${userId} known HSK level: ${knownLevel}`);
      return knownLevel;
    } catch (error) {
      logger.error(`Failed to derive HSK level for user ${userId}, defaulting to 1`, error);
      return 1;
    }
  }

  /**
   * Up to three passages recommended from the caller's studied words (Epic 39 / Story
   * 39-6). The studied set is the shared `getStudiedSet` over the caller's word SRS
   * rows; a caller with no studied word gets an empty list without any passage read.
   * Scoring is the share of a passage's Hanzi tokens in that set; zero-overlap passages
   * are excluded.
   *
   * Candidate narrowing (the cost guard): candidates are the passages visible to the
   * caller (shared, or generated by the caller) — the visibility predicate runs in the
   * repository query, so another user's generated passage is never a candidate. The
   * caller's own generated passages are then excluded, as `listPassages` does. Only
   * passages whose text contains a studied word's glyph are segmented, since a token can
   * carry a studied wordId only when its glyph appears in the text. Those cold-cache
   * segmentations run with bounded concurrency, and the candidate order is kept, so the
   * ranking tie-break is unchanged.
   */
  async recommendPassages(userId: string): Promise<PassageRecommendation[]> {
    const studied = getStudiedSet(await this.repository.findStudiedWordRows(userId));
    if (studied.size === 0) {
      return [];
    }

    const studiedWordIds = [...studied].map((key) => key.slice("word:".length));
    const studiedGlyphs = await this.repository.findWordGlyphs(studiedWordIds);
    if (studiedGlyphs.length === 0) {
      return [];
    }

    const passages = await this.repository.findPassages(undefined, userId);
    const candidatePassages = passages.filter((passage) => {
      if (passage.generatedById === userId) return false;
      const text = passageText(passage.content as PassageContent);
      return studiedGlyphs.some((glyph) => text.includes(glyph));
    });

    const candidates = await mapWithConcurrency(
      candidatePassages,
      RECOMMENDATION_SEGMENT_CONCURRENCY,
      async (passage): Promise<RecommendationCandidate> => {
        const { segments } = await this.resolveSegments(
          passage.id,
          passage.content as PassageContent,
        );
        return { passageId: passage.id, tokenWordIds: hanziTokenWordIds(segments) };
      },
    );

    return rankRecommendations(candidates, studied);
  }

  /**
   * Confirm a word id exists before a learner-scoped write refers to it (Epic 40 / Story
   * 40-4 fix). Throws WordNotFoundError for an unknown id and writes nothing.
   */
  async assertWordExists(wordId: string): Promise<void> {
    const word = await this.repository.findWordById(wordId);
    if (!word) {
      throw new WordNotFoundError(wordId);
    }
  }

  /**
   * One-tap save of a tapped word into the review queue (Epic 39 / Story 39-3, save
   * path). The skill dimension is derived here from the caller's track, never read from
   * the request: `standard_hsk` queues `digital_recognition`, `fast_casual` queues
   * `audio_spoken`. Throws WordNotFoundError for an unknown word id and ValidationError
   * when no learner track is chosen. The write only queues the word
   * (`ReviewRepository.enqueueWordItem`): it never rates the word and never resets
   * mastery.
   */
  async saveWord(userId: string, wordId: string): Promise<WordSaveData> {
    const word = await this.repository.findWordById(wordId);
    if (!word) {
      throw new WordNotFoundError(wordId);
    }

    const saveDimension = saveDimensionForTrack(await this.learnerTrackService.getTrack(userId));
    if (saveDimension === null) {
      throw new ValidationError("a learner track must be chosen before a word can be saved");
    }

    await this.reviewRepository.enqueueWordItem(userId, word.id, saveDimension);
    return { wordId: word.id, saveDimension };
  }

  /**
   * Throw PassageNotFoundError unless the caller may see the passage (shared, or generated
   * by the caller). A hidden passage and a missing one raise the same error, so a session,
   * bookmark or read cannot be used to probe for another user's passage.
   */
  private async assertPassageVisible(passageId: string, userId: string): Promise<void> {
    const passage = await this.repository.findPassageById(passageId, userId);
    if (!passage) {
      throw new PassageNotFoundError(passageId);
    }
  }

  // ── Reading Session Methods ────────────────────────────────────────────

  /**
   * Look up one tapped glyph for the reader popover (Epic 39 / Story 39-3).
   * `saveDimension` is derived here from the caller's track. A guest (no userId)
   * gets `null` and the track is never read. Throws WordNotFoundError when no word
   * has the glyph.
   */
  async lookupWord(glyph: string, userId?: string): Promise<WordLookupData> {
    const word = await this.repository.findWordByGlyph(glyph);
    if (!word) {
      throw new WordNotFoundError(glyph);
    }

    const saveDimension = userId
      ? saveDimensionForTrack(await this.learnerTrackService.getTrack(userId))
      : null;

    return {
      glyph: word.simplified ?? glyph,
      wordId: word.id,
      pinyin: word.pinyin === null ? null : pinyinStringToToneMarks(word.pinyin),
      toneNumbers: toneNumbersFor(word.pinyin),
      gloss: word.meaning,
      saveDimension,
    };
  }

  /**
   * Get or create a reading session for a user + passage.
   * Returns the session with currentSentence and completed status.
   */
  async getOrCreateSession(
    userId: string,
    passageId: string,
  ): Promise<{ currentSentence: number; isCompleted: boolean }> {
    await this.assertPassageVisible(passageId, userId);
    const session = await this.repository.getOrCreateSession(userId, passageId);
    return { currentSentence: session.currentSentence, isCompleted: session.completed };
  }

  /**
   * Update the reading position for a user's passage.
   * Validates currentSentence >= 0.
   */
  async updatePosition(
    userId: string,
    passageId: string,
    currentSentence: number,
  ): Promise<{ currentSentence: number; isCompleted: boolean }> {
    if (currentSentence < 0 || !Number.isInteger(currentSentence)) {
      throw new ValidationError(
        `updatePosition: currentSentence must be a non-negative integer, got ${currentSentence}`,
      );
    }
    await this.assertPassageVisible(passageId, userId);
    const result = await this.repository.upsertSession(userId, passageId, currentSentence);
    return { currentSentence: result.currentSentence, isCompleted: result.completed };
  }

  /**
   * Mark a passage as completed for the user (idempotent).
   */
  async markCompleted(userId: string, passageId: string): Promise<{ passageId: string }> {
    await this.assertPassageVisible(passageId, userId);
    await this.repository.completePassage(userId, passageId);
    return { passageId };
  }

  // ── Phase Gate Methods ──────────────────────────────────────────────────

  /**
   * Select a passage for the comprehension gate at the given HSK level.
   * Picks the least-recently-accessed passage at that level to distribute load.
   * Returns null if no passage exists at the level.
   *
   * @param hskLevel - Target HSK level for the gate
   * @returns Passage record or null if none available
   */
  async selectPassageForGate(hskLevel: number, userId?: string): Promise<PassageRecord | null> {
    const passages = await this.repository.findPassages(hskLevel, userId);

    if (passages.length === 0) return null;

    // Sort by lastAccessedAt ascending (nulls last), so least-recently-accessed comes first
    passages.sort((a, b) => {
      if (!a.lastAccessedAt && !b.lastAccessedAt) return 0;
      if (!a.lastAccessedAt) return -1;
      if (!b.lastAccessedAt) return 1;
      return a.lastAccessedAt.getTime() - b.lastAccessedAt.getTime();
    });

    return passages[0];
  }

  // ── Bookmark Methods ───────────────────────────────────────────────────

  /**
   * Add a bookmark for a passage (idempotent).
   */
  async addBookmark(userId: string, passageId: string): Promise<{ passageId: string }> {
    await this.assertPassageVisible(passageId, userId);
    await this.repository.createBookmark(userId, passageId);
    return { passageId };
  }

  /**
   * Remove a bookmark by passage ID (idempotent for a visible passage).
   */
  async removeBookmarkByPassage(userId: string, passageId: string): Promise<void> {
    await this.assertPassageVisible(passageId, userId);
    await this.repository.deleteBookmarkByPassage(userId, passageId);
  }

  /**
   * Check if a passage is bookmarked by the user.
   */
  async checkBookmarkByPassage(userId: string, passageId: string): Promise<boolean> {
    await this.assertPassageVisible(passageId, userId);
    const bookmark = await this.repository.findBookmarkByPassage(userId, passageId);
    return bookmark !== null;
  }

  /**
   * List all bookmarked passage IDs for a user.
   */
  async listBookmarks(userId: string): Promise<string[]> {
    const bookmarks = await this.repository.findAllBookmarks(userId);
    return bookmarks.map((b) => b.passageId);
  }
}
