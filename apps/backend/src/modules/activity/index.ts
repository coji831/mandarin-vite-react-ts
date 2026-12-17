/**
 * @file apps/backend/src/modules/activity/index.ts
 * @description Activity module barrel exports (framework-agnostic surface only).
 *   `ActivityEventRepository` is intentionally NOT exported — consumers write
 *   only through `ActivityService.record`.
 */
export { ActivityService } from "./services/ActivityService.js";
export {
  ActivityRetentionService,
  addMonthsUtc,
  monthStartUtc,
} from "./services/ActivityRetentionService.js";
export type { PurgeExpiredResult } from "./services/ActivityRetentionService.js";
export {
  activityEventSchema,
  CLOSED_EPIC_ACTIVITY_EVENT_TYPES,
  findPiiKeys,
  isPiiKey,
  normalizeActivityEventKey,
  parseActivityEvent,
  PII_KEY_DENYLIST,
} from "./schemas/activity-event.schema.js";
export type {
  ActivityEventParseResult,
  ClosedEpicActivityEventInput,
} from "./schemas/activity-event.schema.js";
export type { ActivityEventInput, ActivityEventRecord } from "@mandarin/shared-types";
