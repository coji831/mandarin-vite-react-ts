/**
 * @file apps/backend/src/modules/assistant/types/explain.ts
 * @description Internal seam types for the Assistant Explain service (Epic 42 / Story 42-5).
 *   The service depends on these interfaces only; Prisma sits behind the repositories.
 */

import type { AICallLogHandle, AIOutcomePatch } from "../../ai/index.js";

/** Identity of one explainable item in the explain cache (`ExplainCache` unique key). */
export interface ExplainCacheKey {
  contentId: string;
  kind: string;
  level: number;
}

/** A stored explain row. `curated` rows are authored content; `generated` rows came from the gateway. */
export interface ExplainCacheRow extends ExplainCacheKey {
  id: string;
  body: string;
  source: "curated" | "generated";
  truncated: boolean;
}

/** Input for persisting a generated explain. Source is fixed to `generated` by the store. */
export interface NewGeneratedExplainRow extends ExplainCacheKey {
  body: string;
  truncated: boolean;
}

/** Data access seam for `ExplainCache`. Implemented by `ExplainCacheRepository`. */
export interface ExplainCacheStore {
  /** The row for this item, or null. */
  findByKey(key: ExplainCacheKey): Promise<ExplainCacheRow | null>;
  /**
   * Insert a generated row, never overwriting an existing one. Returns the stored row, which is
   * the pre-existing row when a concurrent writer (e.g. a curated seed) won the key.
   */
  insertGenerated(row: NewGeneratedExplainRow): Promise<ExplainCacheRow>;
}

/** The surface text and stored reference explanation of one content item, read from shared content rows. */
export interface ExplainSubject {
  subjectText: string;
  referenceExplanation: string | null;
}

/** Data access seam for the shared content rows the explain chain reads (`db` step and prompt input). */
export interface ExplainSubjectSource {
  /** The subject of this item, or null when the content does not exist or the kind is unsupported. */
  findSubject(contentId: string, kind: string): Promise<ExplainSubject | null>;
}

/**
 * Writes the outcome columns of one AICallLog row (`retrievalHit`, `lowConfidence`, `redirect`).
 * Implemented by `AICallLogWriter`, which swallows its own write failures.
 */
export interface ExplainOutcomeRecorder {
  recordOutcome(handle: AICallLogHandle, patch: AIOutcomePatch): Promise<void>;
}

/** Thrown when generation produced no usable body. The route maps this to a server error. */
export class ExplainGenerationError extends Error {
  readonly reason: string;

  constructor(reason: string) {
    super("Failed to generate explanation");
    this.name = "ExplainGenerationError";
    this.reason = reason;
  }
}
