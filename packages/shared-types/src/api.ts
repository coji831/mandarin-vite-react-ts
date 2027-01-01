/**
 * Shared API types for consistent request/response handling
 * Used across frontend and backend for type-safe API communication
 *
 * @module @mandarin/shared-types/api
 */

/**
 * Generic API response wrapper
 *
 * @deprecated This type uses a wrapper envelope pattern ({ success, data }) that the project no longer follows.
 * The backend returns data directly without wrapping. Use the direct type instead.
 * This type will be removed in v2.0.
 *
 * @template T - The type of data in the response
 *
 * @example
 * ```typescript
 * // ❌ DEPRECATED - Do not use this pattern
 * interface UserData { id: string; name: string; }
 * const response: ApiResponse<UserData> = {
 *   success: true,
 *   data: { id: '123', name: 'Alice' }
 * };
 *
 * // ✅ CORRECT - Backend returns data directly
 * const response: UserData = { id: '123', name: 'Alice' };
 * // Or with Axios:
 * const axiosResponse = await apiClient.get<UserData>('/api/v1/user');
 * const user = axiosResponse.data; // Direct access - Axios wraps HTTP body in .data
 * ```
 *
 * @see {@link https://github.com/your-org/your-repo/blob/main/docs/guides/conventions/api-client.md API Client Patterns}
 */
export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
  error?: ApiError;
}

/**
 * Standardized API error structure
 * Provides consistent error information for debugging and user feedback
 *
 * @example
 * ```typescript
 * const error: ApiError = {
 *   code: 'VALIDATION_ERROR',
 *   message: 'Invalid email format',
 *   field: 'email'
 * };
 * ```
 */
export interface ApiError {
  code: string;
  message: string;
  field?: string; // For validation errors
  details?: unknown; // Additional error context
}

/**
 * Normalized error structure from Axios interceptor
 * Used internally by axiosClient error handling
 *
 * @internal
 */
export interface NormalizedError {
  message: string;
  status?: number;
  code?: string; // Axios error codes: ECONNABORTED, ERR_NETWORK, etc.
  /**
   * Correlation id from the response `x-request-id` header, or the `X-Request-Id`
   * the client sent when the response does not echo one (Epic 33 / Story 33-6).
   * Optional so existing fixtures and non-request failures stay valid.
   */
  requestId?: string;
  originalError: unknown;
}

/** The script Chinese text is displayed in (Epic 49 / Story 49-2). */
export type ScriptPreference = "simplified" | "traditional";

/** A learner's display script. A learner with no stored choice reads as `simplified`. */
export interface ScriptPreferenceData {
  script: ScriptPreference;
}

/** Request body of `PUT /v1/preferences/script`. */
export type ScriptPreferenceUpdate = ScriptPreferenceData;

/** Wire envelope for `GET` and `PUT /v1/preferences/script` (`{ success, data }`). */
export interface ScriptPreferenceEnvelope {
  success: true;
  data: ScriptPreferenceData;
}

/** The focus the Today screen shows: everyday words or HSK (epic 51 / story 51-1). */
export type Focus = "everyday" | "hsk";

/** A learner's focus. A learner with no stored choice reads as `everyday`. */
export interface FocusData {
  focus: Focus;
}

/** Request body of `PUT /v1/preferences/focus`. */
export type FocusUpdate = FocusData;

/** Wire envelope for `GET` and `PUT /v1/preferences/focus` (`{ success, data }`). */
export interface FocusEnvelope {
  success: true;
  data: FocusData;
}

/** The HSK goal levels a learner can set (epic 55 / story 55-2). HSK 3 to 6 are not goals in this epic. */
export type HskGoalLevel = 1 | 2;

/** A signed-in learner's HSK goal. `level` is null when no goal is set. */
export interface HskGoalData {
  level: HskGoalLevel | null;
}

/** Request body of `PUT /v1/hsk/goal`. */
export interface HskGoalUpdate {
  level: HskGoalLevel;
}

/** Wire envelope for `GET` and `PUT /v1/hsk/goal` (`{ success, data }`). */
export interface HskGoalEnvelope {
  success: true;
  data: HskGoalData;
}

/** One answer option of a quick test question. The answer key is never sent to a client. */
export interface QuickTestOption {
  id: string;
  meaning: string;
}

/** One quick test question as a client sees it (epic 55 / story 55-6). */
export interface QuickTestQuestion {
  id: string;
  position: number;
  /** The HSK 1 word as Chinese characters and tone-marked pinyin. */
  chinese: string;
  pinyin: string;
  options: QuickTestOption[];
}

/** Data of `GET /v1/quick-test/questions`: the ten questions in order. */
export interface QuickTestQuestionsData {
  questions: QuickTestQuestion[];
}

/** One answer in a quick test submit: the chosen option for one question. */
export interface QuickTestAnswer {
  questionId: string;
  optionId: string;
}

/** Request body of `POST /v1/quick-test/submit`: exactly one answer per question. */
export interface QuickTestSubmitBody {
  answers: QuickTestAnswer[];
}

/** Data of `POST /v1/quick-test/submit`. `markedWordIds` are the words answered correctly and now marked known. */
export interface QuickTestSubmitData {
  submitId: string;
  total: number;
  markedWordIds: string[];
}

/** Data of `POST /v1/quick-test/undo`. `unmarkedWordIds` are the words whose marks the undo reversed. */
export interface QuickTestUndoData {
  submitId: string;
  unmarkedWordIds: string[];
}

export interface QuickTestLastData {
  /** Words the learner's last submit marked and has not undone; 0 when there is nothing to undo. */
  markedCount: number;
}

export interface QuickTestLastEnvelope {
  success: true;
  data: QuickTestLastData;
}

export interface QuickTestQuestionsEnvelope {
  success: true;
  data: QuickTestQuestionsData;
}

export interface QuickTestSubmitEnvelope {
  success: true;
  data: QuickTestSubmitData;
}

export interface QuickTestUndoEnvelope {
  success: true;
  data: QuickTestUndoData;
}

/** The two skippable first-visit steps (epic 52 / story 52-2). */
export type FirstRunStep = "start" | "toneCheck";

/** Whether the signed-in learner skipped each first-visit step. Nothing recorded reads as `false`. */
export interface FirstRunState {
  startSkipped: boolean;
  toneCheckSkipped: boolean;
}

/** Request body of `PUT /v1/preferences/first-run`: sets (`skipped: true`) or clears one step's skip. */
export interface FirstRunUpdate {
  step: FirstRunStep;
  skipped: boolean;
}

/** One word of a daily run, as saved with the run so a resume shows the same words. */
export interface SessionRunItem {
  id: string;
  itemId: string;
  character: string;
  pinyin: string;
  meaning: string;
  /** True for a word the learner has not reviewed before. */
  isNew: boolean;
  skillDimension: string | null;
}

/** What a daily run has done so far. */
export interface SessionRunState {
  items: SessionRunItem[];
  /** Ratings made. */
  reviewed: number;
  /** Words reviewed before and rated Good or Easy. */
  movedUp: number;
  storiesRead: number;
  /** The word the write step is on. */
  writeIndex: number;
  newWordsLeft: number;
}

/** A saved daily run (epic 51 / story 51-9): the position and when it last changed (ISO 8601). */
export interface SessionRunSnapshot {
  itemIndex: number;
  step: string;
  /** Null for a row saved before the run kept its words; such a run starts again. */
  state: SessionRunState | null;
  updatedAt: string;
}

/** Request body of `PUT /v1/session/run`: the position to save. Unknown fields are rejected. */
export interface SessionRunUpdate {
  itemIndex: number;
  step: string;
  state: SessionRunState;
}

/** The saved run data: `run` is null when the learner has no saved run. */
export interface SessionRunData {
  run: SessionRunSnapshot | null;
}

/** Wire envelope for `GET`, `PUT` and `DELETE /v1/session/run` (`{ success, data }`). */
export interface SessionRunEnvelope {
  success: true;
  data: SessionRunData;
}
