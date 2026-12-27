/**
 * @file apps/backend/src/modules/session-run/services/SessionRunService.ts
 * @description Reads, saves and clears a signed-in learner's saved daily run (Epic 51 / Story 51-9). Input is validated
 *   at the controller; this service rejects an empty user id so a missing id never reaches the store.
 */
import type { SessionRunData, SessionRunSnapshot, SessionRunUpdate } from "@mandarin/shared-types";
import type { SessionRunStore } from "../types/session-run.js";

export class SessionRunService {
  constructor(private readonly store: SessionRunStore) {}

  /** The saved run, or `{ run: null }` when none is saved. */
  async get(userId: string): Promise<SessionRunData> {
    assertUserId(userId);
    return { run: await this.store.find(userId) };
  }

  /** Saves the position and returns it as stored. */
  async save(userId: string, update: SessionRunUpdate): Promise<SessionRunData> {
    assertUserId(userId);
    const run: SessionRunSnapshot = await this.store.upsert(userId, update);
    return { run };
  }

  /** Clears the saved run (the run finished); returns `{ run: null }`. */
  async clear(userId: string): Promise<SessionRunData> {
    assertUserId(userId);
    await this.store.remove(userId);
    return { run: null };
  }
}

function assertUserId(userId: string): void {
  if (typeof userId !== "string" || userId === "") {
    throw new Error("Failed to access session run: userId is required");
  }
}
