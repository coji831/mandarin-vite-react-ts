/**
 * @file apps/backend/src/modules/progress/index.ts
 * @description Progress module barrel (Epic 53). The study-activity reader is read by Today's daily steps and by the
 *   speaking guardrail.
 */
export { StudyActivityReader } from "./services/StudyActivityReader.js";
export type { StudyActivityReaderDeps } from "./services/StudyActivityReader.js";
export { STUDY_ACTIVITY_EVENT_TYPES } from "./types/study-activity.js";
