/**
 * @file utils/clientLogId.ts
 * @description Idempotency key of one speaking log (Epic 37 Story 37-4; shared with the log sheet in Epic 56).
 */
export function newClientLogId(): string {
  return typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}
