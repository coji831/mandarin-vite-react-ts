/**
 * @file apps/backend/src/modules/speaking-guardrail/services/SpeakingGuardrailService.ts
 * @description Speaking guardrail business logic (Epic 37 / Story 37-2): the
 * weekly minutes sum, the idempotent log, the target and the status read, plus
 * the Story 37-3 nudges (zero-output flag, below-pace) and activity events.
 * The ISO week key is always computed here from `completedAt` (UTC), never
 * taken from the client. Never touches Prisma; the repository owns it.
 */
import {
  LEARNING_TRACKS,
  SPEAKING_TARGET_FLOOR_MINUTES,
  SPEAKING_TARGET_MAX_MINUTES,
  SPEAKING_TUTOR_LINKS,
  isoWeekKey,
} from "@mandarin/shared-constants";
import type {
  SpeakingLogResponse,
  SpeakingStatus,
  SpeakingTargetRequest,
  SpeakingWordsResponse,
} from "@mandarin/shared-types";
import type { SpeakingGuardrailRepository } from "../repositories/SpeakingGuardrailRepository.js";
import {
  SpeakingValidationError,
  type LearnerTrackReader,
  type LearningActivityReader,
  type LogSpeakingInput,
  type MarkSpeakingWordsInput,
  type SpeakingActivityRecorder,
  type SpeakingGuardrailDependencies,
  type SpeakingLogRecord,
} from "../types/index.js";

export class SpeakingGuardrailService {
  private readonly learnerTrack: LearnerTrackReader;
  private readonly activity: SpeakingActivityRecorder;
  private readonly learningActivity: LearningActivityReader;

  constructor(
    private readonly repository: SpeakingGuardrailRepository,
    dependencies: SpeakingGuardrailDependencies,
    private readonly now: () => Date = () => new Date(),
  ) {
    this.learnerTrack = dependencies.learnerTrack;
    this.activity = dependencies.activity;
    this.learningActivity = dependencies.learningActivity;
  }

  /** Total logged minutes for the user in the given UTC ISO week. */
  async getWeeklyMinutes(userId: string, weekKey: string): Promise<number> {
    return this.repository.sumMinutesForWeek(userId, weekKey);
  }

  /** Record one session; a replay of the same `clientLogId` returns the first row. */
  async log(userId: string, input: LogSpeakingInput): Promise<SpeakingLogResponse> {
    const existing = await this.repository.findByClientLogId(userId, input.clientLogId);
    if (existing) return toResponse(existing, true);

    const created = await this.repository.createLog({
      userId,
      sessionType: input.sessionType,
      minutes: input.durationMinutes,
      completedAt: input.completedAt,
      isoWeekKey: isoWeekKey(input.completedAt),
      clientLogId: input.clientLogId,
    });
    if (created) {
      this.activity.record(userId, {
        type: "speaking_session_logged",
        payload: { minutes: created.minutes },
      });
      return toResponse(created, false);
    }

    // Lost an insert race on the unique key: the winner's row is the answer.
    const winner = await this.repository.findByClientLogId(userId, input.clientLogId);
    if (!winner) throw new Error("Failed to log speaking session");
    return toResponse(winner, true);
  }

  /**
   * Mark the prompt's words as heard or said. Ids missing from the database are
   * skipped; the time is the server's receipt time and only the first is kept.
   */
  async markWords(userId: string, input: MarkSpeakingWordsInput): Promise<SpeakingWordsResponse> {
    const { prompt, action } = input;
    const wordIds = await this.repository.findExistingWordIds(prompt.wordIds);
    const marked = prompt.wordIds.filter((id) => wordIds.includes(id));
    if (marked.length > 0) {
      await this.repository.markWords(userId, marked, action, this.now());
    }
    return { promptId: prompt.id, action, wordIds: marked };
  }

  /** The effective weekly target: the override, or the 60-minute floor. */
  async getTarget(userId: string): Promise<number> {
    const stored = await this.repository.findTargetMinutes(userId);
    return stored ?? SPEAKING_TARGET_FLOOR_MINUTES;
  }

  /** Store a target override; 60..1200 whole minutes only. */
  async setTarget(userId: string, request: SpeakingTargetRequest): Promise<number> {
    const minutes = request.targetMinutes;
    if (
      !Number.isInteger(minutes) ||
      minutes < SPEAKING_TARGET_FLOOR_MINUTES ||
      minutes > SPEAKING_TARGET_MAX_MINUTES
    ) {
      throw new SpeakingValidationError(
        `targetMinutes must be a whole number from ${SPEAKING_TARGET_FLOOR_MINUTES} to ${SPEAKING_TARGET_MAX_MINUTES}`,
      );
    }
    return this.repository.upsertTargetMinutes(userId, minutes);
  }

  /**
   * The learner's current-week status. Carries one idempotent side effect
   * (Epic 37 decision): a first-time `SpeakingNudge` insert for a standard_hsk
   * learner raises the nudge, and the zero-output one emits its event.
   */
  async getStatus(userId: string): Promise<SpeakingStatus> {
    const now = this.now();
    const weekKey = isoWeekKey(now);
    const [weekMinutes, targetMinutes, nudgesEnabled] = await Promise.all([
      this.getWeeklyMinutes(userId, weekKey),
      this.getTarget(userId),
      this.isNudgeEligible(userId),
    ]);

    let consecutiveZeroWeeks = 0;
    let guardrailActive = false;
    let belowPace = false;
    let paceMinutes = 0;

    if (nudgesEnabled) {
      const weekStart = startOfIsoWeek(now);
      consecutiveZeroWeeks = await this.countZeroOutputWeeks(userId, weekStart);
      guardrailActive = consecutiveZeroWeeks >= ZERO_OUTPUT_WEEKS_TO_FLAG;
      const elapsedDays = isoWeekday(now);
      paceMinutes = Math.round((targetMinutes * elapsedDays) / 7);
      belowPace = elapsedDays >= BELOW_PACE_FIRST_WEEKDAY && weekMinutes < paceMinutes;

      if (guardrailActive && (await this.repository.createNudge(userId, "zero_output", weekKey))) {
        this.activity.record(userId, {
          type: "speaking_zero_output_flagged",
          payload: { consecutiveZeroWeeks },
        });
      }
      if (belowPace) {
        await this.repository.createNudge(userId, "below_pace", weekKey);
      }
    }

    return {
      isoWeekKey: weekKey,
      weekMinutes,
      targetMinutes,
      consecutiveZeroWeeks,
      guardrailActive,
      belowPace,
      paceMinutes,
      tutorLinks: SPEAKING_TUTOR_LINKS.map((link) => ({ ...link })),
    };
  }

  /** Nudges are raised for signed-in `standard_hsk` learners only. */
  private async isNudgeEligible(userId: string): Promise<boolean> {
    const track = await this.learnerTrack.getTrack(userId);
    return track === LEARNING_TRACKS.STANDARD_HSK;
  }

  /**
   * Consecutive completed ISO weeks (most recent first, capped) with zero spoken
   * minutes. Reported only when SRS or reading activity exists across those
   * weeks; a learner who is simply away is not flagged.
   */
  private async countZeroOutputWeeks(userId: string, currentWeekStart: Date): Promise<number> {
    let zeroWeeks = 0;
    for (let back = 1; back <= MAX_ZERO_WEEKS_LOOKBACK; back += 1) {
      const start = addUtcDays(currentWeekStart, -7 * back);
      const minutes = await this.getWeeklyMinutes(userId, isoWeekKey(start));
      if (minutes > 0) break;
      zeroWeeks = back;
    }
    if (zeroWeeks < ZERO_OUTPUT_WEEKS_TO_FLAG) return 0;
    const from = addUtcDays(currentWeekStart, -7 * zeroWeeks);
    const hasActivity = await this.learningActivity.hasActivityBetween(
      userId,
      from,
      currentWeekStart,
    );
    return hasActivity ? zeroWeeks : 0;
  }
}

/** Two completed zero-output ISO weeks raise the guardrail. */
const ZERO_OUTPUT_WEEKS_TO_FLAG = 2;
/** Below-pace applies from ISO weekday 3 (Wednesday UTC). */
const BELOW_PACE_FIRST_WEEKDAY = 3;
/** Upper bound on how far back consecutive zero weeks are counted. */
const MAX_ZERO_WEEKS_LOOKBACK = 8;

/** ISO weekday of a UTC date: Monday 1 .. Sunday 7 (also the days elapsed, today included). */
function isoWeekday(date: Date): number {
  return date.getUTCDay() || 7;
}

/** Monday 00:00 UTC of the date's ISO week. */
function startOfIsoWeek(date: Date): Date {
  const day = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  return addUtcDays(day, 1 - isoWeekday(date));
}

function addUtcDays(date: Date, days: number): Date {
  return new Date(date.getTime() + days * 86_400_000);
}

function toResponse(row: SpeakingLogRecord, replayed: boolean): SpeakingLogResponse {
  return {
    id: row.id,
    clientLogId: row.clientLogId,
    sessionType: row.sessionType,
    durationMinutes: row.minutes,
    completedAt: row.completedAt.toISOString(),
    isoWeekKey: row.isoWeekKey,
    replayed,
  };
}
