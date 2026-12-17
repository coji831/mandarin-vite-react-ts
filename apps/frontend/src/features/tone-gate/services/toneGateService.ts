/**
 * @file features/tone-gate/services/toneGateService.ts
 * @description Tone-gate API service (Epic 31 Story 31-8; moved Epic 29 Story
 * 29-6). The only place that talks to the tone-gate endpoints — hooks and
 * components never call `apiClient` directly.
 *
 * Endpoints (all declared in `ROUTE_PATTERNS`):
 *   - `toneGateStatus`  — `GET  /v1/tone-gate/status`   (OptionalAuthGuard)
 *   - `toneGateDrills`  — `GET  /v1/tone-gate/drills`   (public)
 *   - `toneGateAttempts` — `POST /v1/tone-gate/attempts` (seam declaration;
 *     the backend orchestrator lands in Story 31-4, so the request/response
 *     shape here is the frontend side of the README §Seam contract and is
 *     exercised against MSW handlers in tests until Q11 lands).
 *
 * Scoring seam: one multipart request per drill — `drillId`, `drillIndex`,
 * `totalDrills`, `durationMs`, client F0 observations (`f0` JSON) and the
 * ephemeral audio Blob (never persisted, F-02). The required
 * `Idempotency-Key` header is the take identity (`PitchTake.takeId`); a retry
 * re-sends the same take with the same key (F-08). A round trip above 1.5 s
 * answers 504 `SPEECH_API_LATENCY_EXCEEDED`, mapped to the recorder slot's
 * `error` for the UI-FIX-07 retry fallback.
 */
import { ERROR_MESSAGES, ROUTE_PATTERNS } from "@mandarin/shared-constants";
import type { NormalizedError } from "@mandarin/shared-types";
import { apiClient, isAuthFailure, toNormalizedError } from "shared/api";
import type { PitchRecorderError, PitchTake } from "shared/components";
import type { ToneGateAttemptResponse, ToneGateDrill, ToneGateStatus } from "../types";

const GENERIC_ERROR_FALLBACK = "An unexpected error occurred";

/** `GET /v1/tone-gate/status` — the server's pass state (never a client boolean). */
export async function getToneGateStatus(): Promise<ToneGateStatus> {
  const response = await apiClient.get<ToneGateStatus>(ROUTE_PATTERNS.toneGateStatus);
  return response.data;
}

/** `GET /v1/tone-gate/drills` — the 20 inert minimal-pair drills. */
export async function getToneGateDrills(): Promise<ToneGateDrill[]> {
  const response = await apiClient.get<ToneGateDrill[]>(ROUTE_PATTERNS.toneGateDrills);
  return response.data;
}

export type SubmitToneGateAttemptInput = {
  drillId: string;
  drillIndex: number;
  totalDrills: number;
  take: PitchTake;
  /** `take.takeId` — re-sent unchanged on retry (F-08, no second score). */
  idempotencyKey: string;
};

/**
 * `POST /v1/tone-gate/attempts` — score one recorded take.
 *
 * The audio Blob is attached to the multipart body and handed to the transport
 * only; the service keeps no reference to it after the request resolves (F-02).
 */
export async function submitToneGateAttempt(
  input: SubmitToneGateAttemptInput,
): Promise<ToneGateAttemptResponse> {
  const body = new FormData();
  body.append("drillId", input.drillId);
  body.append("drillIndex", String(input.drillIndex));
  body.append("totalDrills", String(input.totalDrills));
  body.append("durationMs", String(input.take.durationMs));
  body.append("f0", JSON.stringify(input.take.f0));
  body.append("audio", input.take.audio, `${input.idempotencyKey}.webm`);

  const response = await apiClient.post<ToneGateAttemptResponse>(
    ROUTE_PATTERNS.toneGateAttempts,
    body,
    {
      // The shared instance defaults to `application/json`; without this the
      // axios transform would JSON-stringify the FormData. The browser adapter
      // drops this header again so the multipart boundary is generated.
      headers: {
        "Idempotency-Key": input.idempotencyKey,
        "Content-Type": "multipart/form-data",
      },
    },
  );
  return response.data;
}

/** Read the error code the server put on the response body (`{ code }`). */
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

/** Prefer a specific server message; fall back when the server sent none. */
function messageOr(normalized: NormalizedError, fallback: string): string {
  const message = typeof normalized.message === "string" ? normalized.message.trim() : "";
  if (!message || message === GENERIC_ERROR_FALLBACK) return fallback;
  return message;
}

/**
 * Map a scoring failure onto the closed `PitchRecorderError` code set.
 *
 * - 504 / `SPEECH_API_LATENCY_EXCEEDED` → the UI-FIX-07 latency retry fallback
 *   (the take is kept; the slot's Retry re-POSTs with the same key).
 * - 503 / `SCORER_UNAVAILABLE` → scorer unavailable (never a pass).
 * - Auth failure → scoring unavailable with sign-in guidance (never a pass).
 * - No HTTP response → network/offline (the resumable wizard state survives).
 */
export function mapToneGateError(error: unknown): PitchRecorderError {
  const normalized = toNormalizedError(error, "We could not score this take.");
  const status = normalized.status;
  const code = serverErrorCode(error) ?? normalized.code;

  if (code === "SPEECH_API_LATENCY_EXCEEDED" || status === 504) {
    return {
      code: "SPEECH_API_LATENCY_EXCEEDED",
      message: messageOr(normalized, ERROR_MESSAGES.SPEECH_API_LATENCY_EXCEEDED),
    };
  }

  if (code === "SCORER_UNAVAILABLE" || status === 503) {
    return {
      code: "SCORER_UNAVAILABLE",
      message: messageOr(normalized, "Scoring is unavailable. No score was recorded."),
    };
  }

  if (isAuthFailure(error)) {
    return {
      code: "SCORER_UNAVAILABLE",
      message: "Your session expired. Sign in again, then retry scoring this take.",
    };
  }

  if (!status || normalized.code === "ERR_NETWORK" || normalized.code === "ECONNABORTED") {
    return {
      code: "NETWORK",
      message: messageOr(normalized, "Check your connection and retry scoring."),
    };
  }

  return {
    code: "SCORER_UNAVAILABLE",
    message: messageOr(normalized, "We could not score this take. No score was recorded."),
  };
}
