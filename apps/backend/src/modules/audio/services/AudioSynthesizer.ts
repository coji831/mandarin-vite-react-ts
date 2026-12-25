/**
 * @file apps/backend/src/modules/audio/services/AudioSynthesizer.ts
 * @description The unified exists-or-synthesize audio primitive (D4).
 *
 * Flow: GCS exists-check → hit: re-sign fresh URL + `{cached:true}`;
 * miss: GoogleTTS synthesize → GCS upload → sign → record path in Redis →
 * `{cached:false}`. The two-tier cache collapses into "exists? cached :
 * synthesize" — GCS existence is the source of truth, Redis is a soft path
 * cache written on miss (write-only at runtime; `getPath` is unused).
 *
 * Per-path single-flight via AudioPathCache.dedupe ensures N concurrent calls for
 * the same path trigger exactly ONE upstream synthesize.
 *
 * Decoupling note: the Tier-0 GoogleTTSClient carries ZERO capability config —
 * `synthesizeOnce` passes `{ voice, languageCode, audioEncoding }` explicitly
 * from modules/audio/config.ts so shared/infrastructure never imports a module.
 *
 * Epic 34 / Story 34-7 — quota + ledger on the synthesis branch ONLY:
 *   - GCS cache hit: no quota consume, no `AICallLog` row, no charge.
 *   - Cache miss (after the exists-check, inside the single-flight callback):
 *     `IAIQuota.consume({ feature: "tts", userId, guestKey, idempotencyKey })`
 *     runs BEFORE `tts.synthesizeSpeech`; a denial throws the shared 429
 *     `QUOTA_EXHAUSTED` / `AI_CACHE_ONLY` `HttpException` (never a 500 TTS
 *     error). A multi-sentence passage shares the request's charge key, so the
 *     idempotency memo charges once per request.
 *   - One `AICallLog` row per synthesized chunk (`surface: "tts"`, zero
 *     tokens, `costMicros` from the char count × `ai.cost.rates.tts`); a
 *     provider failure after consume still writes a row with `ok:false` +
 *     `errorCode` and keeps the pre-reserved charge.
 */

import { HttpException } from "@nestjs/common";
import type { IAIQuota } from "@mandarin/shared-types";
import { createLogger } from "../../../shared/utils/logger.js";
import {
  currentChargeKey,
  currentRequestId,
} from "../../../shared/observability/request-context.js";
import {
  computeTtsCostMicros,
  toQuotaHttpException,
  type AICallLogWriter,
  type AICostRates,
  type AIUsageContext,
  type FeatureFlagStore,
} from "../../ai/index.js";
import { audioConfig } from "../config.js";
import { classifyTtsError } from "./errors.js";
import { pathHash } from "./paths.js";
import type { AudioPathCache } from "./AudioPathCache.js";
import type { GcsClientLike, TtsClientLike, AudioResult } from "../types/audio.js";

const logger = createLogger("AudioSynthesizer");

/** AI seam dependencies for the TTS synthesis branch (Story 34-7). */
export interface AudioSynthesizerAIDeps {
  quota: IAIQuota;
  writer: AICallLogWriter;
  flags: FeatureFlagStore;
}

export interface AudioSynthesizerOptions {
  /** When supplied, cache-miss synthesis consumes TTS quota and logs a row. */
  ai?: AudioSynthesizerAIDeps;
  /** Clock override (tests). */
  now?: () => Date;
}

interface TtsOwner {
  userId: string | null;
  guestKey: string | null;
  idempotencyKey: string | null;
  requestId: string | null;
}

export class AudioSynthesizer {
  private readonly ai?: AudioSynthesizerAIDeps;
  private readonly now: () => Date;

  constructor(
    private readonly pathCache: AudioPathCache,
    private readonly gcs: GcsClientLike,
    private readonly tts: TtsClientLike,
    options: AudioSynthesizerOptions = {},
  ) {
    this.ai = options.ai;
    this.now = options.now ?? (() => new Date());
  }

  /**
   * Resolve audio for `text` at the given `path`:
   * exists → `{audioUrl, cached:true}`, else synthesize+upload → `{cached:false}`.
   * @param text - Text to synthesize (only used on cache miss)
   * @param path - Target GCS path (word: `tts/{hash}.mp3`, passage: `tts/{passageHash}/{i}.mp3`)
   * @param voice - TTS voice name (defaults to the audio config default)
   * @param usage - Optional AI usage context (owner + request idempotency key)
   */
  async synthesizeToPath(
    text: string,
    path: string,
    voice?: string,
    usage?: AIUsageContext,
  ): Promise<AudioResult> {
    return this.pathCache.dedupe(`synthesize:${path}`, () =>
      this.synthesizeOnce(text, path, voice, usage),
    );
  }

  private async synthesizeOnce(
    text: string,
    path: string,
    voice?: string,
    usage?: AIUsageContext,
  ): Promise<AudioResult> {
    try {
      // ── exists? cached : synthesize (D4) ────────────────────────────────
      if (await this.gcs.fileExists(path)) {
        logger.cacheHit?.(path);
        const audioUrl = await this.gcs.getSignedUrl(path, audioConfig.signedUrlTtlSeconds);
        return { audioUrl, cached: true };
      }

      logger.cacheMiss?.(path);
      logger.info(
        `Generating TTS audio: "${text.substring(0, 30)}" (voice: ${voice ?? audioConfig.voiceDefault})`,
      );

      // Config values passed explicitly — shared Tier-0 client has no module config.
      const ttsOptions = {
        voice: voice ?? audioConfig.voiceDefault,
        languageCode: audioConfig.languageCode,
        audioEncoding: audioConfig.audioEncoding,
      };

      let audioBuffer: Uint8Array | string | undefined;
      if (this.ai) {
        audioBuffer = await this.synthesizeWithAccounting(this.ai, text, ttsOptions, usage);
      } else {
        audioBuffer = await this.tts.synthesizeSpeech(text, ttsOptions);
      }

      await this.gcs.uploadFile(path, audioBuffer, "audio/mpeg");
      logger.info(`Uploaded to GCS: ${path}`);

      const audioUrl = await this.gcs.getSignedUrl(path, audioConfig.signedUrlTtlSeconds);

      // Soft Redis path cache (best-effort) — records the path for future reads/pre-gen.
      await this.pathCache.setPath(pathHash(path), path);

      return { audioUrl, cached: false };
    } catch (error) {
      // A quota denial is a 429 HttpException — never re-classify it as a 500 TTS error.
      if (error instanceof HttpException) throw error;
      throw classifyTtsError(error);
    }
  }

  /**
   * Synthesis branch with quota + ledger (Story 34-7). Quota runs before the
   * vendor call; one `AICallLog` row is written per chunk on both the success
   * and the provider-error path (the pre-reserved charge stands).
   */
  private async synthesizeWithAccounting(
    ai: AudioSynthesizerAIDeps,
    text: string,
    ttsOptions: { voice: string; languageCode: string; audioEncoding: string },
    usage?: AIUsageContext,
  ): Promise<Uint8Array | string | undefined> {
    const owner = await this.consumeTtsQuota(ai, usage);
    const costMicros = await this.resolveTtsCostMicros(ai, text);
    const startedAt = this.now().getTime();

    try {
      const audioBuffer = await this.tts.synthesizeSpeech(text, ttsOptions);
      await this.recordTtsCall(ai, owner, {
        latencyMs: Math.max(0, this.now().getTime() - startedAt),
        costMicros,
        ok: true,
        errorCode: null,
      });
      return audioBuffer;
    } catch (error) {
      await this.recordTtsCall(ai, owner, {
        latencyMs: Math.max(0, this.now().getTime() - startedAt),
        costMicros,
        ok: false,
        errorCode: "provider_error",
      });
      throw error;
    }
  }

  private async consumeTtsQuota(
    ai: AudioSynthesizerAIDeps,
    usage?: AIUsageContext,
  ): Promise<TtsOwner> {
    const userId = usage?.userId ?? null;
    const guestKey = userId === null ? (usage?.guestKey ?? null) : null;
    const idempotencyKey = usage?.idempotencyKey ?? currentChargeKey() ?? null;
    const decision = await ai.quota.consume({
      feature: "tts",
      userId,
      guestKey,
      idempotencyKey,
    });
    if (!decision.allowed) {
      throw toQuotaHttpException(decision);
    }
    return {
      userId,
      guestKey,
      idempotencyKey,
      requestId: currentRequestId() ?? usage?.idempotencyKey ?? null,
    };
  }

  private async resolveTtsCostMicros(ai: AudioSynthesizerAIDeps, text: string): Promise<number> {
    try {
      const rates = await ai.flags.get<AICostRates>("ai.cost.rates");
      return computeTtsCostMicros(Array.from(text).length, rates);
    } catch (error) {
      logger.warn("Failed to read AI cost rates for TTS — recording zero cost", error);
      return 0;
    }
  }

  private async recordTtsCall(
    ai: AudioSynthesizerAIDeps,
    owner: TtsOwner,
    result: {
      latencyMs: number;
      costMicros: number;
      ok: boolean;
      errorCode: "provider_error" | null;
    },
  ): Promise<void> {
    await ai.writer.record({
      surface: "tts",
      task: "tts",
      userId: owner.userId,
      guestKey: owner.guestKey,
      provider: "google_tts",
      model: null,
      promptId: "tts",
      promptVersion: "v1",
      inputTokens: 0,
      outputTokens: 0,
      latencyMs: result.latencyMs,
      schemaValid: result.ok,
      fallback: false,
      ok: result.ok,
      errorCode: result.errorCode,
      costMicros: result.costMicros,
      attempts: 1,
      requestId: owner.requestId,
    });
  }
}
