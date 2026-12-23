/**
 * @file apps/backend/src/modules/audit/types/audit-record.ts
 * @description Epic 48 / Story 48-2: the closed set of admin write actions and the audit-record
 *   contract. An `AuditRecord` answers who (`actorUserId`), when (`occurredAt`) and what (`action`,
 *   `targetType`, `targetId`, `details`). Persisted as one `AuditLog` row.
 */

/**
 * Admin write actions. Closed: an action outside this list is refused by `isAuditAction`, so a
 * typo cannot write an unreadable row. Each action names one admin write surface from the epic 48
 * binding text: curriculum edit, carryover-weight change, feature-flag toggle.
 */
export const AUDIT_ACTIONS = ["CURRICULUM_EDIT", "CARRYOVER_WEIGHT_CHANGE", "FLAG_TOGGLE"] as const;

export type AuditAction = (typeof AUDIT_ACTIONS)[number];

export function isAuditAction(value: unknown): value is AuditAction {
  return typeof value === "string" && (AUDIT_ACTIONS as readonly string[]).includes(value);
}

/**
 * Before/after identifiers and values for the write. Flat primitives only: a nested object or an
 * array is refused by `buildAuditRecord`, so `details` cannot smuggle free text or personal data
 * into a structure nobody reviews.
 */
export type AuditDetails = Record<string, string | number | boolean | null>;

/** Input to the builder. `occurredAt` is injected so the record is deterministic under test. */
export interface AuditRecordInput {
  /** The verified admin's `User.id`, taken from the access token only. */
  actorUserId: string;
  action: AuditAction;
  /** The kind of entity written, e.g. `curriculum_item`, `carryover_weight`, `feature_flag`. */
  targetType: string;
  /** The entity written, or `null` when the write names no single entity. */
  targetId: string | null;
  occurredAt: Date;
  details?: AuditDetails | null;
}

/** A validated audit record, ready for persistence. */
export interface AuditRecord {
  actorUserId: string;
  action: AuditAction;
  targetType: string;
  targetId: string | null;
  occurredAt: Date;
  details: AuditDetails | null;
}
