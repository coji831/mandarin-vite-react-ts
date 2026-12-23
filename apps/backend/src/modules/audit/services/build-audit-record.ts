/**
 * @file apps/backend/src/modules/audit/services/build-audit-record.ts
 * @description Epic 48 / Story 48-2: pure builder for an admin-write `AuditRecord`. It validates
 *   every field and returns a fresh object; it reads no clock, no database and no request. Callers
 *   pass `occurredAt` and take `actorUserId` from the verified access token only.
 */

import {
  isAuditAction,
  type AuditDetails,
  type AuditRecord,
  type AuditRecordInput,
} from "../types/audit-record.js";

function requireNonEmpty(value: unknown, field: string): string {
  if (typeof value !== "string" || value.trim().length === 0) {
    throw new Error(`Failed to build audit record: ${field} is required`);
  }
  return value;
}

function copyDetails(details: AuditDetails | null | undefined): AuditDetails | null {
  if (details === undefined || details === null) {
    return null;
  }
  if (typeof details !== "object" || Array.isArray(details)) {
    throw new Error("Failed to build audit record: details must be a flat object");
  }
  const copy: AuditDetails = {};
  for (const [key, value] of Object.entries(details)) {
    if (key.trim().length === 0) {
      throw new Error("Failed to build audit record: details keys must be non-empty");
    }
    const isFlatPrimitive =
      value === null ||
      typeof value === "string" ||
      typeof value === "boolean" ||
      (typeof value === "number" && Number.isFinite(value));
    if (!isFlatPrimitive) {
      throw new Error(
        "Failed to build audit record: details values must be strings, finite numbers, booleans or null",
      );
    }
    copy[key] = value;
  }
  return copy;
}

/**
 * Build a validated audit record from an admin write. Throws on the first invalid field, so a
 * malformed write is refused before anything is persisted.
 */
export function buildAuditRecord(input: AuditRecordInput): AuditRecord {
  const actorUserId = requireNonEmpty(input.actorUserId, "actor user id");

  if (!isAuditAction(input.action)) {
    throw new Error("Failed to build audit record: action is not a known admin write");
  }

  const targetType = requireNonEmpty(input.targetType, "target type");

  let targetId: string | null = null;
  if (input.targetId !== null) {
    targetId = requireNonEmpty(input.targetId, "target id");
  }

  if (!(input.occurredAt instanceof Date) || Number.isNaN(input.occurredAt.getTime())) {
    throw new Error("Failed to build audit record: occurredAt must be a valid date");
  }

  return {
    actorUserId,
    action: input.action,
    targetType,
    targetId,
    occurredAt: new Date(input.occurredAt.getTime()),
    details: copyDetails(input.details),
  };
}
