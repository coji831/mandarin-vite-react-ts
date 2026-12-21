/**
 * @file apps/backend/src/modules/assistant/index.ts
 * @description Assistant module barrel: the framework-agnostic surface other modules may import. Exam-prep (Epic 46 /
 *   Story 46-8) reuses the summary Guardian check and the quota headroom and reset helpers instead of redeclaring them.
 */
export { checkDailyPlanSummaryText as checkSummaryText } from "./types/daily-plan.js";
export { nextUtcMidnightIso } from "./types/generate-content.js";
export { hasQuotaHeadroom } from "./services/ExplainService.js";
