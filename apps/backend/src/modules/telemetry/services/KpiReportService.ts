/**
 * @file apps/backend/src/modules/telemetry/services/KpiReportService.ts
 * @description Epic 47 / Story 47-9: loads the telemetry read models through `TelemetryReadRepository`
 * and composes the `KpiReport`. Read only: no write path, no guest rows (the repository joins to
 * registered users, AC3).
 */

import type { KpiReport } from "@mandarin/shared-types";
import type {
  TelemetryReadRepository,
  ActivityEventReadRow,
} from "../repositories/TelemetryReadRepository.js";
import {
  REVEAL_TAP_EVENT_TYPE,
  REVIEW_RATING_EVENT_TYPE,
  type PivotActivityRecord,
  type PivotLearnerRecord,
} from "./pivotMetrics.js";
import { SPEAKING_SESSION_EVENT_TYPE, type GuardrailEventRecord } from "./guardrailCompliance.js";
import { buildKpiReport } from "./kpiReport.js";

/**
 * The pivot learner-state read (Epic 47 / Story 47-12). `PivotLearnerStateReader` in the pivot
 * barrel satisfies it; telemetry depends on this shape, not on the pivot module.
 */
export interface PivotLearnerSource {
  listFastCasualLearners(): Promise<readonly PivotLearnerRecord[]>;
}

/** Earliest instant read. The whole log is read; the window is `[epoch, now)`. */
const EPOCH = new Date(0);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function minutesOf(payload: unknown): number | null {
  if (!isRecord(payload)) return null;
  const minutes = payload.minutes;
  return typeof minutes === "number" && Number.isFinite(minutes) ? minutes : null;
}

export class KpiReportService {
  constructor(
    private readonly repository: TelemetryReadRepository,
    private readonly pivotLearners: PivotLearnerSource,
    private readonly clock: () => Date = () => new Date(),
  ) {}

  /** Read the telemetry sources and compose the report. Errors propagate to the caller. */
  async loadReport(): Promise<KpiReport> {
    const now = this.clock();
    const window = { from: EPOCH, to: now };

    const rows: ActivityEventReadRow[] = await this.repository.listActivityEvents({
      window,
      scope: { kind: "all" },
    });
    const transitions = await this.repository.listPathTransitions({
      window,
      scope: { kind: "all" },
    });

    const registrations = rows
      .filter((row) => row.type === "account_registered")
      .map((row) => ({ userId: row.userId, registeredAt: row.createdAt }));

    const activity = rows.map((row) => ({ userId: row.userId, occurredAt: row.createdAt }));

    const pivotActivity: PivotActivityRecord[] = rows
      .filter((row) => row.type === REVEAL_TAP_EVENT_TYPE || row.type === REVIEW_RATING_EVENT_TYPE)
      .map((row) => ({ userId: row.userId, type: row.type, occurredAt: row.createdAt }));

    const guardrailEvents: GuardrailEventRecord[] = rows
      .filter((row) => row.type === SPEAKING_SESSION_EVENT_TYPE)
      .map((row) => ({
        userId: row.userId,
        type: SPEAKING_SESSION_EVENT_TYPE,
        occurredAt: row.createdAt,
        minutes: minutesOf(row.payload),
      }));

    const pivotLearners = await this.pivotLearners.listFastCasualLearners();

    return buildKpiReport({
      now,
      registrations,
      activity,
      pivotActivity,
      pivotLearners,
      switchTransitions: transitions,
      guardrailEvents,
    });
  }
}
