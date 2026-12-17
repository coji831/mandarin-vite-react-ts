/**
 * @file features/speaking/services/speakingService.ts
 * @description Speaking-surface API service (Epic 31 Story 31-7). The only
 * place that talks to the network — hooks and components never call
 * `apiClient` directly.
 *
 * Endpoints (all declared in `ROUTE_PATTERNS`):
 *   - `foundationsPinyinTones` — `GET /v1/foundations/data/pinyin-tones`
 *     (public). The tone pairs are the speaking prompts; each prompt's target
 *     contour is built from `toneInfo[].contour` (5-point, levels 0–5) with
 *     `t = i / (n - 1)`.
 *   - `speakingAttempts` — `POST /v1/speaking/attempts` (OptionalAuthGuard,
 *     Story 31-2). The response shape is the shared `ToneGateAttemptResponse`
 *     contract from `@mandarin/shared-types`; it is exercised against MSW
 *     handlers in tests until the Q11 record exists (design gate decision 4).
 *
 * Scoring seam: one multipart request per take — `format` (`shadowing` |
 * `read-aloud`), `drillId` (the prompt id), `drillIndex`, `totalDrills`,
 * `durationMs`, client F0 observations (`f0` JSON) and the ephemeral audio
 * Blob (never persisted, F-02). The required
 * `Idempotency-Key` header is the take identity (`PitchTake.takeId`); a retry
 * re-sends the same take with the same key (F-08). A round trip above 1.5 s
 * answers 504 `SPEECH_API_LATENCY_EXCEEDED`, mapped to the recorder's `error`
 * for the UI-FIX-07 retry fallback.
 */
import { ERROR_MESSAGES, ROUTE_PATTERNS } from "@mandarin/shared-constants";
import type { NormalizedError } from "@mandarin/shared-types";
import { apiClient, isAuthFailure, toNormalizedError } from "shared/api";
import type { PitchContourPoint, PitchRecorderError, PitchTake } from "shared/components";
import type { PinyinTonesPool, TonePairDrill } from "features/foundations";
import type { SpeakingAttemptResponse, SpeakingFormat, SpeakingPrompt } from "../types";

const GENERIC_ERROR_FALLBACK = "An unexpected error occurred";

/** Parse "3+3" into tone numbers; malformed segments are ignored. */
export function parseTonePattern(pattern: string): number[] {
  return pattern
    .split("+")
    .map((part) => Number.parseInt(part.trim(), 10))
    .filter((tone) => Number.isFinite(tone));
}

/** Split spoken pinyin into syllable labels ("ní hǎo" → ["ní", "hǎo"]). */
export function splitSyllables(pinyin: string): string[] {
  return pinyin
    .trim()
    .split(/\s+/)
    .filter((syllable) => syllable.length > 0);
}

/**
 * Build a `PitchContourPoint[]` from raw 5-point contour levels:
 * `t = i / (n - 1)` across the whole prompt, `level` clamped to 0–5.
 */
export function buildTargetContour(levels: readonly number[]): PitchContourPoint[] {
  if (levels.length === 0) return [];
  const lastIndex = levels.length > 1 ? levels.length - 1 : 1;
  return levels.map((level, index) => ({
    t: levels.length > 1 ? index / lastIndex : 0,
    level: Math.min(5, Math.max(0, level)),
  }));
}

/**
 * Map the pinyin-tones pool onto speaking prompts: `tonePairs` become the
 * prompts and `toneInfo[].contour` supplies the target contour for each tone
 * named in the pair's pattern.
 */
export function mapSpeakingPrompts(pool: PinyinTonesPool): SpeakingPrompt[] {
  const contourByTone = new Map<number, readonly number[]>();
  for (const tone of pool.toneInfo ?? []) {
    contourByTone.set(tone.number, Array.isArray(tone.contour) ? tone.contour : []);
  }

  return (pool.tonePairs ?? []).map((pair: TonePairDrill) => {
    const levels: number[] = [];
    for (const tone of parseTonePattern(pair.pattern)) {
      const contour = contourByTone.get(tone);
      if (contour && contour.length > 0) levels.push(...contour);
    }
    const pinyin = pair.spokenPinyin || pair.dictionaryPinyin;
    return {
      id: pair.id,
      chinese: pair.chinese,
      dictionaryPinyin: pair.dictionaryPinyin,
      spokenPinyin: pair.spokenPinyin,
      rule: pair.rule,
      pattern: pair.pattern,
      syllables: splitSyllables(pinyin),
      target: buildTargetContour(levels),
    };
  });
}

/** `GET /v1/foundations/data/pinyin-tones` — mapped to speaking prompts. */
export async function getSpeakingPrompts(): Promise<SpeakingPrompt[]> {
  const response = await apiClient.get<PinyinTonesPool>(ROUTE_PATTERNS.foundationsPinyinTones);
  return mapSpeakingPrompts(response.data);
}

export type SubmitSpeakingAttemptInput = {
  /** A1 shadowing or A2 read-aloud — sent as the seam's `format`. */
  format: SpeakingFormat;
  /** Prompt id — sent as the seam's `drillId`. */
  promptId: string;
  promptIndex: number;
  totalPrompts: number;
  take: PitchTake;
  /** `take.takeId` — re-sent unchanged on retry (F-08, no second score). */
  idempotencyKey: string;
};

/**
 * `POST /v1/speaking/attempts` — score one recorded take.
 *
 * The audio Blob is attached to the multipart body and handed to the transport
 * only; the service keeps no reference to it after the request resolves (F-02).
 */
export async function submitSpeakingAttempt(
  input: SubmitSpeakingAttemptInput,
): Promise<SpeakingAttemptResponse> {
  const body = new FormData();
  body.append("format", input.format);
  body.append("drillId", input.promptId);
  body.append("drillIndex", String(input.promptIndex));
  body.append("totalDrills", String(input.totalPrompts));
  body.append("durationMs", String(input.take.durationMs));
  body.append("f0", JSON.stringify(input.take.f0));
  body.append("audio", input.take.audio, `${input.idempotencyKey}.webm`);

  const response = await apiClient.post<SpeakingAttemptResponse>(
    ROUTE_PATTERNS.speakingAttempts,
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
 *   (the take is kept; Retry re-POSTs with the same key).
 * - 503 / `SCORER_UNAVAILABLE` → scorer unavailable (never a pass).
 * - Auth failure → scoring unavailable with sign-in guidance (never a pass).
 * - No HTTP response → network/offline (no false score, nothing cached).
 */
export function mapSpeakingError(error: unknown): PitchRecorderError {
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
