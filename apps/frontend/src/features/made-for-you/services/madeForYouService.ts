/**
 * @file features/made-for-you/services/madeForYouService.ts
 * @description Made-for-You API service (Epic 44 / Story 44-07).
 *
 * `POST ROUTE_PATTERNS.assistantGenerateContent` (`/v1/assistant/generate/content`, Story 44-03). The only file in
 * the feature that calls `apiClient`. Refusals arrive as error envelopes and charge nothing server-side:
 * 409 `STUDIED_SET_EMPTY`, 429 `QUOTA_EXHAUSTED`, 422 `CONTENT_REJECTED`, 503 gateway. `readGenerateRefusal` reads the
 * status and the `{code, message}` body so the hook can map each refusal to its state.
 */
import { ROUTE_PATTERNS } from "@mandarin/shared-constants";
import type {
  GenerateContentEnvelope,
  GenerateContentRequest,
  GenerateContentResponse,
} from "@mandarin/shared-types";
import { apiClient } from "shared/api";

/** Server code for a learner with no studied vocabulary to build from. */
export const STUDIED_SET_EMPTY_CODE = "STUDIED_SET_EMPTY";

/** Server code for a refused build because the quota has no headroom. */
export const QUOTA_EXHAUSTED_CODE = "QUOTA_EXHAUSTED";

/** The refusal fields the hook reads. Every field is null when the server did not send it. */
export interface GenerateRefusal {
  status: number | null;
  code: string | null;
  message: string | null;
}

/** Builds one lesson. Returns the sanitized content and the quota decision made after the Guardian passed. */
export async function generateMadeForYou(
  request: GenerateContentRequest,
): Promise<GenerateContentResponse> {
  const response = await apiClient.post<GenerateContentEnvelope>(
    ROUTE_PATTERNS.assistantGenerateContent,
    request,
  );
  return response.data.data;
}

/** Reads the refusal status, `{code, message}` body and text from a failed generate call. */
export function readGenerateRefusal(error: unknown): GenerateRefusal {
  if (!error || typeof error !== "object") {
    return { status: null, code: null, message: null };
  }
  const normalized = error as {
    status?: unknown;
    code?: unknown;
    message?: unknown;
    originalError?: unknown;
  };
  const status = typeof normalized.status === "number" ? normalized.status : null;
  const body = responseBody(normalized.originalError);
  const code =
    typeof body?.code === "string"
      ? body.code
      : typeof normalized.code === "string"
        ? normalized.code
        : null;
  const message = typeof body?.message === "string" ? body.message : null;
  return { status, code, message };
}

function responseBody(original: unknown): Record<string, unknown> | null {
  if (!original || typeof original !== "object") return null;
  const response = (original as { response?: unknown }).response;
  if (!response || typeof response !== "object") return null;
  const data = (response as { data?: unknown }).data;
  return data && typeof data === "object" ? (data as Record<string, unknown>) : null;
}
