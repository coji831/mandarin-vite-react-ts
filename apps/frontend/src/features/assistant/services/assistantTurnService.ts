/**
 * assistantTurnService.ts
 * Epic 43 / Story 43-07 — API call that starts one assistant turn.
 *
 * `POST /v1/assistant/turns` with `{sessionId, message}` answers `202 {turnId}`; the reply streams on
 * `GET /v1/assistant/turns/:turnId/events` through sseClient. A quota refusal is an HTTP 429 with a
 * `{code, message}` body, surfaced by the shared apiClient as a NormalizedError carrying `status`.
 * This POST runs once per turn; a reconnect never calls it again.
 */
import { ROUTE_PATTERNS } from "@mandarin/shared-constants";
import { apiClient } from "shared/api";

/** Body of `POST /v1/assistant/turns`. */
export interface StartTurnRequest {
  sessionId: string;
  message: string;
}

/** Response of `POST /v1/assistant/turns` (HTTP 202). */
export interface StartTurnResponse {
  turnId: string;
}

/** Starts one turn and returns its id. The caller then opens the event stream for that id. */
export async function startAssistantTurn(request: StartTurnRequest): Promise<StartTurnResponse> {
  const response = await apiClient.post<StartTurnResponse>(ROUTE_PATTERNS.assistantTurns, request);
  return response.data;
}
