/**
 * @file apps/backend/src/modules/audit/index.ts
 * @description Epic 48 / Story 48-2: public surface of the audit module.
 */

export {
  AUDIT_ACTIONS,
  isAuditAction,
  type AuditAction,
  type AuditDetails,
  type AuditRecord,
  type AuditRecordInput,
} from "./types/audit-record.js";
export { buildAuditRecord } from "./services/build-audit-record.js";
