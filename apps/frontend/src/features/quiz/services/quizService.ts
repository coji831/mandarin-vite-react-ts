/**
 * quizService.ts
 * Phase 1 Gate Quiz — Quiz service
 *
 * Provides quiz question generation (local fallback) and
 * backend API integration for quiz attempts, answers, and phase gates.
 *
 * Story 18.6: Added real backend API calls for persistence.
 * Story 35-4: `submitAnswer` forwards the optional quiz-failure → review hints
 * (`failedItemType`/`failedItemId`) when the question carries them.
 * Story 35-12: passage-based quizzes (`comprehension`) thread `passageId`
 * through `fetchQuestions`, `generateQuestionPool`, and `createQuizAttempt`.
 */

import { apiClient } from "shared/api";
import { ROUTE_PATTERNS, SRS_ITEM_TYPES } from "@mandarin/shared-constants";
import type { QuizAttempt, PhaseGate } from "@mandarin/shared-types";
import type {
  StrategyType,
  QuizQuestion,
  QuizAnswer,
  GateQuizResult,
  QuizFailedItemType,
} from "../types";
import { getStrategy } from "../engine/strategies";

/** Request body for `submitAnswer`. */
export interface SubmitAnswerPayload {
  questionIndex: number;
  pinyinInput: string;
  selectedTone: number;
  correctPinyin: string;
  correctTone: number;
  category: string;
  /**
   * Quiz-failure → review hint (Epic 35 / Story 35-4, D8): canonical
   * `SRS_ITEM_TYPES` member. Forwarded with `failedItemId` only when both are
   * valid; absent otherwise (legacy payloads unchanged).
   */
  failedItemType?: QuizFailedItemType | null;
  /** Quiz-failure → review hint paired with `failedItemType`. */
  failedItemId?: string | null;
}

class QuizService {
  /**
   * Generate a question pool using the registered strategy.
   * Falls back to local strategy-based generation when backend is unavailable.
   */
  async generateQuestionPool(
    strategyType: StrategyType,
    count?: number,
    passageId?: string | null,
  ): Promise<QuizQuestion[]> {
    const strategy = getStrategy(strategyType);
    if (!strategy) {
      return [];
    }
    return strategy.generateQuestions(count, passageId ?? undefined);
  }

  // ─── Backend API calls ─────────────────────────────────────────────────

  /**
   * Create a new quiz attempt via backend.
   * Optionally accepts metadata about the quiz session (e.g., neutral tone / sandhi info).
   */
  async createQuizAttempt(
    quizType: string,
    phase: number = 1,
    metadata?: { neutralToneTested: boolean; sandhiQuestions: number },
    passageId?: string | null,
  ): Promise<QuizAttempt> {
    const response = await apiClient.post(ROUTE_PATTERNS.quizAttempts, {
      quizType,
      phase,
      ...(metadata ? { metadata } : {}),
      ...(passageId ? { passageId } : {}),
    });
    return response.data;
  }

  /**
   * Submit an answer for the current question.
   *
   * Epic 35 / Story 35-4 (D8): when the payload carries a valid
   * `failedItemType`/`failedItemId` pair (canonical `SRS_ITEM_TYPES` member +
   * non-blank id), both are forwarded so a failed answer can seed a review
   * item (`quiz_failure`). Absent or partial hints are omitted, leaving legacy
   * payloads byte-for-byte unchanged (the backend rejects a lone field).
   */
  async submitAnswer(attemptId: string, data: SubmitAnswerPayload): Promise<QuizAnswer> {
    const { failedItemType, failedItemId, ...answer } = data;
    const failedItemHint =
      failedItemType &&
      SRS_ITEM_TYPES.includes(failedItemType) &&
      typeof failedItemId === "string" &&
      failedItemId.trim().length > 0
        ? { failedItemType, failedItemId }
        : {};
    const response = await apiClient.post(ROUTE_PATTERNS.quizAttemptAnswer(attemptId), {
      ...answer,
      ...failedItemHint,
    });
    return response.data;
  }

  /**
   * Complete the quiz attempt and get results.
   */
  async completeQuizAttempt(attemptId: string): Promise<GateQuizResult> {
    const response = await apiClient.put(ROUTE_PATTERNS.quizAttemptComplete(attemptId));
    return response.data;
  }

  /**
   * Get user's quiz history.
   */
  async getQuizAttempts(): Promise<QuizAttempt[]> {
    const response = await apiClient.get(ROUTE_PATTERNS.quizAttempts);
    return response.data;
  }

  /**
   * Fetch quiz config from backend (source of truth for question count, thresholds, timer).
   */
  async getQuizConfig(quizType: string): Promise<{
    type: string;
    questionCount: number;
    passThreshold: number;
    timeLimitMinutes: number;
    tierRules: Record<string, { passThreshold: number }> | null;
  }> {
    const response = await apiClient.get(ROUTE_PATTERNS.quizConfig, {
      params: { type: quizType },
    });
    return response.data;
  }

  /**
   * Fetch questions by type and count from the backend.
   *
   * `passageId` is forwarded only when supplied; the comprehension quiz
   * requires it (the backend rejects the request without one).
   */
  async fetchQuestions(
    type: string,
    count: number,
    passageId?: string | null,
  ): Promise<QuizQuestion[]> {
    const response = await apiClient.get(ROUTE_PATTERNS.quizQuestions, {
      params: { type, count, ...(passageId ? { passageId } : {}) },
    });
    return response.data;
  }

  /**
   * Get or create phase gate.
   */
  async getPhaseGate(): Promise<PhaseGate> {
    const response = await apiClient.get(ROUTE_PATTERNS.progressionPhaseGate);
    return response.data;
  }

  /**
   * Update phase gate after passing a quiz.
   */
  async updatePhaseGate(
    phase: number,
    passed: boolean,
    gateCriteria: string = "quiz",
  ): Promise<PhaseGate> {
    const response = await apiClient.put(ROUTE_PATTERNS.progressionPhaseGate, {
      phase,
      passed,
      gateCriteria,
    });
    return response.data;
  }
}

export const quizService = new QuizService();
