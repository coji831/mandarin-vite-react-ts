/**
 * @file apps/backend/src/modules/speech-scoring/services/ScoringIdempotencyService.ts
 * @description Run-once-per-`Idempotency-Key` coordinator (Epic 31 / Story 31-3).
 *
 * Replay semantics (F-08, charge-once):
 *   - existing stored row for the key → returned (no second scoring call, no
 *     second store)
 *   - concurrent duplicate with the same key → awaits the single in-flight
 *     promise (single-flight)
 *   - unique-constraint race on save (multi-process) → re-reads the stored row
 *   - a rejected `produce` is not stored, so a retry with the same key re-scores
 *   - a key bound to another `ownerKey` → `IdempotencyKeyConflictError`
 *
 * Scope: the in-process single-flight map covers concurrent duplicates inside
 * one backend process. Across multiple backend instances the unique
 * `idempotencyKey` index is the guard — the losing instance hits P2002 and
 * re-reads the winner's row (no second store). A duplicate scoring call that
 * races across separate instances is a documented M1 multi-instance limitation
 * (Story 31-3).
 */
import {
  isUniqueConstraintError,
  type ScoringAttemptRepository,
} from "../repositories/ScoringAttemptRepository.js";
import type { StoredScoringAttempt } from "../types/index.js";
import { IdempotencyKeyConflictError } from "./scorer-errors.js";

export class ScoringIdempotencyService {
  private readonly inFlight = new Map<string, Promise<StoredScoringAttempt>>();

  constructor(private readonly repository: ScoringAttemptRepository) {}

  async execute(
    key: string,
    ownerKey: string,
    produce: () => Promise<StoredScoringAttempt>,
  ): Promise<StoredScoringAttempt> {
    const existing = await this.repository.findByIdempotencyKey(key);
    if (existing !== null) return this.requireOwner(existing, ownerKey);

    const pending = this.inFlight.get(key);
    if (pending !== undefined) return this.requireOwner(await pending, ownerKey);

    const flight = this.produceAndStore(key, ownerKey, produce);
    this.inFlight.set(key, flight);
    try {
      return this.requireOwner(await flight, ownerKey);
    } finally {
      if (this.inFlight.get(key) === flight) this.inFlight.delete(key);
    }
  }

  private async produceAndStore(
    key: string,
    ownerKey: string,
    produce: () => Promise<StoredScoringAttempt>,
  ): Promise<StoredScoringAttempt> {
    const attempt = await produce();
    try {
      return await this.repository.save(attempt);
    } catch (error) {
      if (!isUniqueConstraintError(error)) throw error;
      const stored = await this.repository.findByIdempotencyKey(key);
      if (stored === null) throw error;
      return this.requireOwner(stored, ownerKey);
    }
  }

  private requireOwner(attempt: StoredScoringAttempt, ownerKey: string): StoredScoringAttempt {
    if (attempt.ownerKey !== ownerKey) throw new IdempotencyKeyConflictError();
    return attempt;
  }
}
