/**
 * explainService.ts
 * Epic 42 / Story 42-7 — API calls for the Assistant Explain slot.
 *
 * `POST /v1/assistant/explain` (D3) returns an ExplainResponse; a quota refusal
 * is an HTTP 429 and a generation failure is an HTTP 503, both surfaced by the
 * shared apiClient as a NormalizedError carrying `status`.
 * `POST /v1/assistant/feedback` (D4) is authenticated only; the caller gates it.
 */
import { ROUTE_PATTERNS } from "@mandarin/shared-constants";
import type {
  ExplainRequest,
  ExplainResponse,
  FeedbackRequest,
  FeedbackResponse,
} from "@mandarin/shared-types";
import { apiClient } from "shared/api";

/** Request an explanation for one subject. */
export async function fetchExplain(request: ExplainRequest): Promise<ExplainResponse> {
  const response = await apiClient.post<ExplainResponse>(ROUTE_PATTERNS.assistantExplain, request);
  return response.data;
}

/** Report a mistake on a previously returned explanation (authenticated only). */
export async function submitExplainFeedback(request: FeedbackRequest): Promise<FeedbackResponse> {
  const response = await apiClient.post<FeedbackResponse>(
    ROUTE_PATTERNS.assistantFeedback,
    request,
  );
  return response.data;
}
