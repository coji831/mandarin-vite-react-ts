/**
 * @file apps/backend/src/modules/speaking-guardrail/services/SpeakingGuardrailService.ts
 * @description Speaking guardrail business logic (Epic 37 / Story 37-2): the
 * weekly minutes sum, the idempotent log, the target and the status read.
 * The ISO week key is always computed here from `completedAt` (UTC), never
 * taken from the client. Never touches Prisma; the repository owns it.
 */
import {
  SPEAKING_TARGET_FLOOR_MINUTES,
  SPEAKING_TARGET_MAX_MINUTES,
  SPEAKING_TUTOR_LINKS,
  isoWeekKey,
} from "@mandarin/shared-constants";
import type {
  SpeakingLogResponse,
  SpeakingStatus,
  SpeakingTargetRequest,
} from "@mandarin/shared-types";
import type { SpeakingGuardrailRepository } from "../repositories/SpeakingGuardrailRepository.js";
import {
  SpeakingValidationError,
  type LogSpeakingInput,
  type SpeakingLogRecord,
} from "../types/index.js";

export class SpeakingGuardrailService {
  constructor(
    private readonly repository: SpeakingGuardrailRepository,
    private readonly now: () => Date = () => new Date(),
  ) {}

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
    if (created) return toResponse(created, false);

    // Lost an insert race on the unique key: the winner's row is the answer.
    const winner = await this.repository.findByClientLogId(userId, input.clientLogId);
    if (!winner) throw new Error("Failed to log speaking session");
    return toResponse(winner, true);
  }

  /** The effective weekly target: the override, or the 120-minute floor. */
  async getTarget(userId: string): Promise<number> {
    const stored = await this.repository.findTargetMinutes(userId);
    return stored ?? SPEAKING_TARGET_FLOOR_MINUTES;
  }

  /** Store a target override; 120..1200 whole minutes only. */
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

  /** The learner's current-week status. */
  async getStatus(userId: string): Promise<SpeakingStatus> {
    const weekKey = isoWeekKey(this.now());
    const [weekMinutes, targetMinutes] = await Promise.all([
      this.getWeeklyMinutes(userId, weekKey),
      this.getTarget(userId),
    ]);
    return {
      isoWeekKey: weekKey,
      weekMinutes,
      targetMinutes,
      consecutiveZeroWeeks: this.evaluateConsecutiveZeroWeeks(),
      guardrailActive: this.evaluateGuardrailActive(),
      belowPace: this.evaluateBelowPace(),
      paceMinutes: this.evaluatePaceMinutes(),
      tutorLinks: SPEAKING_TUTOR_LINKS.map((link) => ({ ...link })),
    };
  }

  // Zero-output and below-pace evaluation land in Story 37-3; until then each
  // evaluation reports "no signal".
  // TODO(37-3): count completed zero-output ISO weeks.
  private evaluateConsecutiveZeroWeeks(): number {
    return 0;
  }

  // TODO(37-3): raise the guardrail after two zero-output weeks (track-aware).
  private evaluateGuardrailActive(): boolean {
    return false;
  }

  // TODO(37-3): below-pace from Wednesday UTC for standard_hsk learners.
  private evaluateBelowPace(): boolean {
    return false;
  }

  // TODO(37-3): the pro-rated minutes expected by now in the week.
  private evaluatePaceMinutes(): number {
    return 0;
  }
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
