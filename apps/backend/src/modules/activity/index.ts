/**
 * @file apps/backend/src/modules/activity/index.ts
 * @description Activity module barrel exports. The service surface is framework-agnostic;
 *   `ActivityModule` is exported so consumers can import the Nest module through the barrel.
 *   `ActivityEventRepository` is intentionally NOT exported — consumers write
 *   only through `ActivityService.record`.
 */
export { ActivityModule } from "./nest/activity.module.js";
export { ActivityService } from "./services/ActivityService.js";
export { conversationActivityEvents } from "./services/conversation-activity-events.js";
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
  TAXONOMY_ONLY_ACTIVITY_EVENT_TYPES,
} from "./schemas/activity-event.schema.js";
export type { ActivityEventParseResult } from "./schemas/activity-event.schema.js";
export type { ActivityEventInput, ActivityEventRecord } from "@mandarin/shared-types";
export { ActivityStudyReads } from "./services/ActivityStudyReads.js";
