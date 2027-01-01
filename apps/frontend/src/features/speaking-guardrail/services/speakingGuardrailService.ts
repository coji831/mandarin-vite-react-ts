/**
 * @file services/speakingGuardrailService.ts
 * @description The ONLY `apiClient` caller in the speaking-guardrail feature
 * (Epic 37 Story 37-4). Hooks and stores wrap these functions; components never
 * import `apiClient`. Responses are raw camelCase JSON (no envelope).
 */
import { ROUTE_PATTERNS } from "@mandarin/shared-constants";
import { apiClient } from "shared/api";
import type {
  SpeakingLogRequest,
  SpeakingLogResponse,
  SpeakingStatus,
  SpeakingWordsRequest,
} from "../types";

/** GET /v1/speaking/status — this ISO week's minutes, target and nudge state. */
export async function fetchSpeakingStatus(): Promise<SpeakingStatus> {
  const response = await apiClient.get<SpeakingStatus>(ROUTE_PATTERNS.speakingStatus);
  return response.data;
}

/** POST /v1/speaking/log — idempotent on `clientLogId` (replayed: true on a duplicate). */
export async function postSpeakingLog(input: SpeakingLogRequest): Promise<SpeakingLogResponse> {
  const response = await apiClient.post<SpeakingLogResponse>(ROUTE_PATTERNS.speakingLog, input);
  return response.data;
}

/** PUT /v1/speaking/target — the server enforces the 60 floor and 1200 cap. */
export async function putSpeakingTarget(targetMinutes: number): Promise<{ targetMinutes: number }> {
  const response = await apiClient.put<{ targetMinutes: number }>(ROUTE_PATTERNS.speakingTarget, {
    targetMinutes,
  });
  return response.data;
}

/** POST /v1/speaking/words — marks a prompt's words heard or said; the first time per word is kept. */
export async function postSpeakingWords(input: SpeakingWordsRequest): Promise<void> {
  await apiClient.post(ROUTE_PATTERNS.speakingWords, input);
}
