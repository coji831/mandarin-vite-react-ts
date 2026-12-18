/**
 * @file apps/backend/src/modules/quiz/services/QuizService.ts
 * Generic quiz service — delegates question generation and answer validation
 * to the registered strategy for the given quizType.
 * Cross-module: calls ProgressionService.updatePhaseGate() on pass, and
 * ReviewService.recordRating() (source `quiz_failure`) when a failed answer
 * carries `failedItemType`/`failedItemId` (Epic 35 / Story 35-4, D8).
 */
import type { QuizCompletedPayload } from "@mandarin/shared-types";
import { SKILL_DIMENSIONS } from "@mandarin/shared-constants";
import { createLogger } from "../../../shared/utils/logger.js";
import type { ActivityService } from "../../activity/index.js";
import { getStrategy, getRegisteredTypes } from "../strategies/index.js";
import { parseFailedItemFields } from "../validation/failed-item.js";
import {
  QuizAnswerValidationError,
  QuizAttemptForbiddenError,
  QuizAttemptNotFoundError,
} from "../types/quiz-errors.js";
import {
  isSandhiAcceptable,
  areTonesEquivalent,
  normalizePinyinForComparison,
} from "@mandarin/shared-utils";
import type { QuizStrategy } from "../types/quiz.js";

const logger = createLogger("QuizService");

import type { QuizAttempt, QuizAttemptAnswer } from "@prisma/client";

interface QuizAnswerInput {
  questionIndex: number;
  pinyinInput: string;
  selectedTone: number;
  correctPinyin: string;
  correctTone: number;
  category: string;
  isSandhiQuestion?: boolean;
  sandhiRule?: string;
  /** Optional quiz-failure → review hint (Epic 35 / Story 35-4, D8). */
  failedItemType?: string | null;
  /** Optional quiz-failure → review hint (Epic 35 / Story 35-4, D8). */
  failedItemId?: string | null;
}

interface EvaluationResult {
  passed: boolean;
  accuracy: number;
  totalScore: number;
  maxScore: number;
  /** Correct answers per category — sum always equals totalScore. */
  categoryBreakdown: CategoryBreakdown;
}

/** Per-category correct counts, keyed by the question's `category` value. */
interface CategoryBreakdown {
  pinyin: number;
  tones: number;
  pairs: number;
  rules: number;
}

interface QuizConfig {
  type: string;
  questionCount: number;
  passThreshold: number;
  timeLimitMinutes?: number;
  tierRules: Record<string, { passThreshold?: number }> | null;
}

interface IQuizRepository {
  createQuizAttempt(data: Record<string, unknown>): Promise<QuizAttempt>;
  createQuizAttemptAnswer(data: Record<string, unknown>): Promise<QuizAttemptAnswer>;
  findQuizAttemptAnswers(attemptId: string): Promise<QuizAttemptAnswer[]>;
  findQuizAttemptById(attemptId: string): Promise<QuizAttempt | null>;
  completeQuizAttempt(attemptId: string, data: Record<string, unknown>): Promise<QuizAttempt>;
  findQuizAttemptsByUser(userId: string): Promise<QuizAttempt[]>;
  findQuizAttemptByUserAndType(userId: string, quizType: string): Promise<QuizAttempt | null>;
}

interface IProgressionService {
  updatePhaseGate(
    userId: string,
    params: { phase: number; passed: boolean; gateCriteria: string },
  ): Promise<unknown>;
}

/**
 * Minimal ReviewService seam consumed on quiz failure (Epic 35 / Story 35-4).
 * `ReviewService.recordRating` structurally satisfies this interface; the
 * module factory injects the real instance from `ReviewModule`.
 */
interface IReviewService {
  recordRating(
    userId: string,
    input: {
      itemType: string;
      itemId: string;
      rating: string;
      source?: string;
      skillDimension?: string | null;
    },
  ): Promise<unknown>;
}

export class QuizService {
  private quizRepository: IQuizRepository;
  private progressionService: IProgressionService;
  private activityService: ActivityService;
  private reviewService: IReviewService;

  constructor(
    quizRepository: IQuizRepository,
    progressionService: IProgressionService,
    activityService: ActivityService,
    reviewService: IReviewService,
  ) {
    if (!quizRepository) throw new Error("QuizService requires quizRepository");
    if (!reviewService) throw new Error("QuizService requires reviewService");
    this.quizRepository = quizRepository;
    this.progressionService = progressionService;
    this.activityService = activityService;
    this.reviewService = reviewService;
  }

  async createQuizAttempt(
    userId: string,
    quizType: string,
    phase: number = 1,
    metadata?: unknown,
    passageId?: string | null,
  ): Promise<QuizAttempt> {
    if (!quizType) throw new Error("quizType is required");
    return this.quizRepository.createQuizAttempt({
      userId,
      quizType,
      phase,
      metadata,
      passageId,
    });
  }

  async submitAnswer(
    attemptId: string,
    data: QuizAnswerInput,
    callerUserId?: string,
  ): Promise<QuizAttemptAnswer> {
    const {
      questionIndex,
      pinyinInput,
      selectedTone,
      correctPinyin,
      correctTone,
      category,
      isSandhiQuestion,
      sandhiRule,
    } = data;
    const failedItemFields = parseFailedItemFields(data);
    if (failedItemFields === null) {
      throw new QuizAnswerValidationError();
    }

    // Epic 35 / Story 35-4 review fix F1 (IDOR): when a caller identity is
    // threaded from the HTTP boundary, the attempt must exist and belong to
    // that caller before any answer or quiz-failure review row is written.
    let ownerUserId: string | undefined;
    if (callerUserId !== undefined) {
      const attempt = await this.quizRepository.findQuizAttemptById(attemptId);
      if (!attempt) {
        throw new QuizAttemptNotFoundError();
      }
      if (attempt.userId !== callerUserId) {
        throw new QuizAttemptForbiddenError();
      }
      ownerUserId = attempt.userId;
    }
    // G2: neutral tone (轻声) is canonically 0 but lexical data may store it
    // as 5 — treat them as equivalent (0 === 5 for neutral).
    const toneCorrect = areTonesEquivalent(selectedTone, correctTone);
    const sandhiAccepted = isSandhiAcceptable(
      correctTone,
      selectedTone,
      isSandhiQuestion,
      sandhiRule,
    );
    // G9: accept both digitless ("xiang") and digit-suffixed ("xiang4") pinyin,
    // plus tone-marked input; NFKC-normalize (IME glyphs, full-width input).
    const pinyinCorrect =
      normalizePinyinForComparison(pinyinInput) === normalizePinyinForComparison(correctPinyin);
    const correct = pinyinCorrect && (toneCorrect || sandhiAccepted);
    // Legacy payloads (`{}`) add no keys so the persisted answer shape is
    // byte-for-byte unchanged; hints are stored on both correct and incorrect
    // answers (Epic 35 / Story 35-4).
    const answer = await this.quizRepository.createQuizAttemptAnswer({
      attemptId,
      questionIndex,
      pinyinInput,
      selectedTone,
      correctPinyin,
      correctTone,
      correct,
      category,
      ...failedItemFields,
    });

    // Epic 35 / Story 35-4 (D8): a failed answer carrying both hints seeds a
    // review item with source `quiz_failure`. Correct answers store the
    // columns only and never create a review row.
    if (
      !correct &&
      failedItemFields.failedItemType !== undefined &&
      failedItemFields.failedItemId !== undefined
    ) {
      await this.recordQuizFailure(
        attemptId,
        {
          failedItemType: failedItemFields.failedItemType,
          failedItemId: failedItemFields.failedItemId,
        },
        ownerUserId,
      );
    }

    return answer;
  }

  /**
   * Seed review scheduling for a failed quiz answer (Epic 35 / Story 35-4, D8).
   *
   * Resolves the owner from the persisted attempt (never a client-supplied
   * userId) and records rating `again` with source `quiz_failure`. Writes are
   * fail-soft and logged — the answer row has already been persisted and must
   * not fail because the review write failed (same pattern as the phase-gate
   * update).
   */
  private async recordQuizFailure(
    attemptId: string,
    { failedItemType, failedItemId }: { failedItemType: string; failedItemId: string },
    knownOwnerUserId?: string,
  ): Promise<void> {
    try {
      let userId = knownOwnerUserId;
      if (typeof userId !== "string" || userId.trim().length === 0) {
        const attempt = await this.quizRepository.findQuizAttemptById(attemptId);
        userId = attempt?.userId;
      }
      if (typeof userId !== "string" || userId.trim().length === 0) {
        logger.warn("Skipped quiz_failure review rating: attempt owner unavailable");
        return;
      }
      // Epic 35 / Story 35-4 review fix F3: a `word` failure seeds the
      // dimension the word review queue reads (`digital_recognition`), so a
      // pre-existing schedule is reset instead of creating an orphaned null
      // row. The other four item types keep the legacy null dimension.
      const ratingInput: {
        itemType: string;
        itemId: string;
        rating: string;
        source: string;
        skillDimension?: string;
      } = {
        itemType: failedItemType,
        itemId: failedItemId,
        rating: "again",
        source: "quiz_failure",
      };
      if (failedItemType === "word") {
        ratingInput.skillDimension = SKILL_DIMENSIONS.DIGITAL_RECOGNITION;
      }
      await this.reviewService.recordRating(userId, ratingInput);
    } catch (err) {
      logger.error("Failed to record quiz_failure review rating", err);
    }
  }

  /**
   * Evaluate a quiz attempt against its strategy's pass thresholds.
   */
  evaluateWithStrategy(
    attempt: QuizAttempt,
    strategy: QuizStrategy,
    answers: QuizAttemptAnswer[],
  ): EvaluationResult {
    const totalScore = answers.filter((a) => a.correct).length;
    const maxScore = answers.length;
    const accuracy = maxScore > 0 ? totalScore / maxScore : 0;

    const passThreshold = strategy?.passThreshold ?? 0.9;
    let passed = accuracy >= passThreshold;

    // Check tier rules generically — strategy self-describes its tiers
    if (passed && strategy?.tierRules) {
      for (const [tierCategory, rules] of Object.entries(strategy.tierRules)) {
        const tierAnswers = answers.filter((a) => a.category === tierCategory);
        if (tierAnswers.length > 0) {
          const tierCorrect = tierAnswers.filter((a) => a.correct).length;
          if (tierCorrect < tierAnswers.length * (rules.passThreshold ?? 1.0)) {
            passed = false;
            break;
          }
        }
      }
    }

    return {
      passed,
      accuracy,
      totalScore,
      maxScore,
      categoryBreakdown: this.computeCategoryBreakdown(answers),
    };
  }

  /**
   * Attribute each correct answer to its category and count per category.
   * Every question carries exactly one category (e.g. "pinyin" | "tones" for
   * audio-to-pinyin-tone quizzes), so the breakdown sums to `totalScore` —
   * no question falls through the breakdown.
   */
  private computeCategoryBreakdown(answers: QuizAttemptAnswer[]): CategoryBreakdown {
    const breakdown: CategoryBreakdown = { pinyin: 0, tones: 0, pairs: 0, rules: 0 };
    for (const answer of answers) {
      if (!answer.correct) continue;
      if (answer.category in breakdown) {
        breakdown[answer.category as keyof CategoryBreakdown] += 1;
      }
    }
    return breakdown;
  }

  async completeQuizAttempt(attemptId: string, responseMs?: number): Promise<EvaluationResult> {
    const answers = await this.quizRepository.findQuizAttemptAnswers(attemptId);
    if (!answers || answers.length === 0) throw new Error("No answers found for this quiz attempt");

    const attempt = await this.quizRepository.findQuizAttemptById(attemptId);
    if (!attempt) throw new Error("Quiz attempt not found");

    // Read pass threshold from the strategy instead of hardcoded if/else
    const strategy = getStrategy(attempt.quizType);
    const { passed, accuracy, totalScore, maxScore, categoryBreakdown } = this.evaluateWithStrategy(
      attempt,
      strategy!,
      answers,
    );

    await this.quizRepository.completeQuizAttempt(attemptId, { totalScore, maxScore, passed });

    if (passed) {
      try {
        await this.progressionService.updatePhaseGate(attempt.userId, {
          phase: attempt.phase || 1,
          passed: true,
          gateCriteria: "quiz",
        });
      } catch (err) {
        logger.error("Failed to update phase gate", err);
      }
    }

    // Epic 32 / Story 32-5: quiz_completed — after the completion write (and
    // phase-gate update). Only persisted attempts with a non-empty userId emit;
    // guest/session-local paths never reach here and are guarded anyway.
    if (typeof attempt.userId === "string" && attempt.userId.trim().length > 0) {
      const payload: QuizCompletedPayload = {
        quizType: attempt.quizType,
        passed,
        totalScore,
        maxScore,
        accuracy,
      };
      if (responseMs !== undefined) {
        payload.responseMs = responseMs;
      }
      try {
        this.activityService.record(attempt.userId, { type: "quiz_completed", payload });
      } catch (err) {
        logger.warn("Failed to record quiz_completed activity event", err);
      }
    }

    return { totalScore, maxScore, passed, accuracy, categoryBreakdown };
  }

  async getUserQuizAttempts(userId: string): Promise<QuizAttempt[]> {
    return this.quizRepository.findQuizAttemptsByUser(userId);
  }

  /**
   * Get the comprehension quiz result for a user and passage.
   * Looks up the latest QuizAttempt with quizType = "comprehension" for the user,
   * verifies it matches the given passageId, and returns the score ratio.
   * Returns null if no matching attempt exists.
   *
   * @param userId - User ID
   * @param passageId - Passage ID to match
   * @returns Score object with ratio, or null if no attempt found
   */
  async getComprehensionQuizResult(
    userId: string,
    passageId: string,
  ): Promise<{ score: number } | null> {
    const attempt = await this.quizRepository.findQuizAttemptByUserAndType(userId, "comprehension");
    if (!attempt || attempt.passageId !== passageId) return null;

    const maxScore = attempt.maxScore > 0 ? attempt.maxScore : 1;
    return { score: attempt.totalScore / maxScore };
  }

  /**
   * Generate questions for a quiz type by delegating to the registered strategy.
   * @param quizType - e.g., "audio-to-type"
   * @returns array of question configs
   */
  async getQuizConfig(quizType?: string): Promise<QuizConfig | QuizConfig[]> {
    if (quizType) {
      const strategy = getStrategy(quizType);
      if (!strategy) throw new Error(`Unknown quiz type: ${quizType}`);
      return {
        type: strategy.type,
        questionCount: strategy.questionCount,
        passThreshold: strategy.passThreshold,
        timeLimitMinutes: strategy.timeLimitMinutes,
        tierRules: strategy.tierRules || null,
      };
    }
    // Return all registered strategies
    const types = getRegisteredTypes();
    return types.map((type: string) => {
      const strategy = getStrategy(type)!;
      return {
        type: strategy.type,
        questionCount: strategy.questionCount,
        passThreshold: strategy.passThreshold,
        timeLimitMinutes: strategy.timeLimitMinutes,
        tierRules: strategy.tierRules || null,
      };
    });
  }

  async generateQuestions(quizType: string, count: number = 20): Promise<unknown[]> {
    const strategy = getStrategy(quizType);
    if (!strategy) throw new Error(`Unknown quiz type: ${quizType}`);
    const pool = await strategy.generateQuestions(/*userId*/);
    return pool.slice(0, count);
  }
}
