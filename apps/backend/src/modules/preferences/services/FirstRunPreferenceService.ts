/**
 * @file apps/backend/src/modules/preferences/services/FirstRunPreferenceService.ts
 * @description Reads and writes a registered learner's skipped first-visit steps (Epic 52 / Story 52-2).
 *
 * A start-question skip also sets the standard HSK track through the goal-router decision (the sole track writer), but
 * only when the account has no track yet, so a track the account already has is never replaced.
 */
import type { FirstRunState, FirstRunUpdate } from "@mandarin/shared-types";
import type { GoalRouterService } from "../../goal-router/index.js";
import type { LearnerTrackService } from "../../progression/index.js";
import { SKIP_TRACK_ANSWERS, type FirstRunStore } from "../types/first-run-preference.js";

export class FirstRunPreferenceService {
  constructor(
    private readonly store: FirstRunStore,
    private readonly learnerTrackService: Pick<LearnerTrackService, "getTrack">,
    private readonly goalRouterService: Pick<GoalRouterService, "decideForUser">,
  ) {}

  /** The learner's skipped steps; a step with no recorded skip reads as not skipped. */
  async get(userId: string): Promise<FirstRunState> {
    assertUserId(userId);
    const row = await this.store.find(userId);
    return {
      startSkipped: row.startSkippedAt !== null,
      toneCheckSkipped: row.toneCheckSkippedAt !== null,
    };
  }

  /** Sets (`skipped: true`) or clears one step's skip, then returns the stored state. */
  async set(userId: string, update: FirstRunUpdate): Promise<FirstRunState> {
    assertUserId(userId);
    if (update.step === "start" && update.skipped) {
      const track = await this.learnerTrackService.getTrack(userId);
      if (track === null) {
        await this.goalRouterService.decideForUser(userId, { ...SKIP_TRACK_ANSWERS });
      }
    }
    await this.store.setSkip(userId, update.step, update.skipped ? new Date() : null);
    return this.get(userId);
  }
}

function assertUserId(userId: string): void {
  if (typeof userId !== "string" || userId === "") {
    throw new Error("Failed to access first-run preference: userId is required");
  }
}
