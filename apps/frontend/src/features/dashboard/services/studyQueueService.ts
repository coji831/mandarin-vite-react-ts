/**
 * @file services/studyQueueService.ts
 * @description Dashboard daily-plan API service (Epic 35 / Story 35-8, D14).
 *
 * `GET ROUTE_PATTERNS.studyQueue` (`/v1/study/queue`, optional `limit` 10–50,
 * server default 20) — the ONLY file in the dashboard feature that calls
 * `apiClient`. The route is guarded by `OptionalAuthGuard,
 * RequireToneGateGuard`: an unpassed learner receives 403 `TONE_GATE_REQUIRED`
 * (not a broken request). This service surfaces that response as a typed
 * `StudyQueueGatedError` so `useDailyPlan` can map it to the gated state
 * instead of the generic error state.
 *
 * Fail-fast: uses the short sync timeout and skips the automatic network-error
 * retry so an unreachable backend surfaces the error Alert promptly (the same
 * pattern as `radicalsService` / `grammarService`).
 */
import { ROUTE_PATTERNS } from "@mandarin/shared-constants";
import type { StudyQueueResponse } from "@mandarin/shared-types";
import { API_CONFIG } from "config";
import { apiClient } from "shared/api";

/** Server error code for a learner who has not passed the tone gate yet. */
export const TONE_GATE_REQUIRED_CODE = "TONE_GATE_REQUIRED";

/** Typed marker for 403 `TONE_GATE_REQUIRED` — the queue is gated, not broken. */
export class StudyQueueGatedError extends Error {
  readonly code = TONE_GATE_REQUIRED_CODE;
  readonly status = 403;

  constructor() {
    super("Tone gate required");
    this.name = "StudyQueueGatedError";
  }
}

/** Read the `{ code }` the server put on the error response body (if any). */
function serverErrorCode(error: unknown): string | undefined {
  if (!error || typeof error !== "object") return undefined;
  const original = (error as { originalError?: unknown }).originalError;
  if (!original || typeof original !== "object") return undefined;
  const response = (original as { response?: unknown }).response;
  if (!response || typeof response !== "object") return undefined;
  const data = (response as { data?: unknown }).data;
  if (!data || typeof data !== "object") return undefined;
  const code = (data as { code?: unknown }).code;
  return typeof code === "string" ? code : undefined;
}

/** True for the 403 `TONE_GATE_REQUIRED` response (or the typed marker). */
export function isToneGateRequiredError(error: unknown): boolean {
  if (error instanceof StudyQueueGatedError) return true;
  if (!error || typeof error !== "object") return false;
  const status = (error as { status?: unknown }).status;
  return status === 403 && serverErrorCode(error) === TONE_GATE_REQUIRED_CODE;
}

/**
 * Fetch the learner's composed study queue (`GET /v1/study/queue`).
 *
 * @param limit optional queue size (server range 10–50, default 20).
 * @throws StudyQueueGatedError when the server answers 403 `TONE_GATE_REQUIRED`.
 */
export async function fetchStudyQueue(limit?: number): Promise<StudyQueueResponse> {
  try {
    const response = await apiClient.get<StudyQueueResponse>(ROUTE_PATTERNS.studyQueue, {
      ...(limit === undefined ? {} : { params: { limit } }),
      timeout: API_CONFIG.timeouts.sync,
      _skipRetry: true,
    });
    return response.data;
  } catch (error) {
    if (isToneGateRequiredError(error)) {
      throw new StudyQueueGatedError();
    }
    throw error;
  }
}
