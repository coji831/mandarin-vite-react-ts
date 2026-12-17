/**
 * @file apps/backend/src/modules/goal-router/services/GoalRouterService.ts
 * @description Goal-router decision service (Epic 30 / Story 30-3).
 *
 * Validates raw answers against the shared closed option sets, recomputes the
 * decision server-side via the shared pure matrix (never trusts a
 * client-provided track) and writes the result through the sole track writer
 * `LearnerTrackService.setTrack(..., TRACK_SOURCES.GOAL_ROUTER, goalProfile)`.
 */
import {
  DEFAULT_GOAL_ROUTER_SYLLABUS,
  LEARNING_TRACKS,
  TRACK_SOURCES,
  decideGoal,
  validateGoalAnswers,
} from "@mandarin/shared-constants";
import type { GoalSyllabusPreference } from "@mandarin/shared-types";
import { createLogger } from "../../../shared/utils/logger.js";
import type { ActivityService } from "../../activity/index.js";
import type { GoalProfile, LearnerTrackService } from "../../progression/index.js";
import { GoalAnswersValidationError, type GoalDecisionResponseDto } from "../types/index.js";

const logger = createLogger("GoalRouterService");

function toSyllabusPreferenceOrNull(value: string | null): GoalSyllabusPreference | null {
  if (value === null) {
    return null;
  }
  if (value === DEFAULT_GOAL_ROUTER_SYLLABUS) {
    return value;
  }
  throw new Error(`Unexpected syllabusPreference '${value}'`);
}

function toLearningTrackOrNull(value: string | null): GoalDecisionResponseDto["previousTrack"] {
  if (value === null) {
    return null;
  }
  if (value === LEARNING_TRACKS.FAST_CASUAL || value === LEARNING_TRACKS.STANDARD_HSK) {
    return value;
  }
  throw new Error(`Unexpected previousTrack '${value}'`);
}

export class GoalRouterService {
  constructor(
    private readonly learnerTrackService: LearnerTrackService,
    private readonly activityService: ActivityService,
  ) {}

  /**
   * Validate, recompute and commit a registered learner's goal decision.
   * Throws `GoalAnswersValidationError` before any write when the answers are
   * invalid; the track is always the server-recomputed value.
   */
  async decideForUser(userId: string, input: unknown): Promise<GoalDecisionResponseDto> {
    const validated = validateGoalAnswers(input);
    if (!validated.valid) {
      throw new GoalAnswersValidationError(validated.errors);
    }

    const decision = decideGoal(validated.value);
    const syllabusPreference = toSyllabusPreferenceOrNull(decision.syllabusPreference);
    const goalProfile: GoalProfile = {
      weeklyStudyHours: decision.weeklyStudyHours,
      syllabusPreference,
      goalObjective: decision.goalObjective,
      goalHorizon: validated.value.horizon,
      handwritingTolerance: validated.value.handwriting,
    };

    const result = await this.learnerTrackService.setTrack(
      userId,
      decision.track,
      TRACK_SOURCES.GOAL_ROUTER,
      goalProfile,
    );

    const previousTrack = toLearningTrackOrNull(result.previousTrack);

    // Epic 32 / Story 32-5: track_selected — emitted after setTrack resolves.
    // Fire-and-forget: telemetry never fails the decision response.
    try {
      this.activityService.record(userId, {
        type: "track_selected",
        payload: {
          track: decision.track,
          previousTrack,
          changed: result.changed,
          source: TRACK_SOURCES.GOAL_ROUTER,
        },
      });
    } catch (err) {
      logger.warn("Failed to record track_selected activity event", err);
    }

    return {
      track: decision.track,
      previousTrack,
      changed: result.changed,
      weeklyStudyHours: decision.weeklyStudyHours,
      syllabusPreference,
      goalObjective: decision.goalObjective,
      historyEntryCreated: result.changed,
    };
  }
}
