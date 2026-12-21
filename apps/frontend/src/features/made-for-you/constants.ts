/**
 * @file features/made-for-you/constants.ts
 * @description Request constants for the Made-for-You lesson (Epic 44 / Story 44-07). The target count is the size of
 * the lesson the learner asks for, sent in the request body (the server accepts 1 to 10). Quota figures are never
 * here: they come from the server response only.
 */
export const MADE_FOR_YOU_TARGET_COUNT = 5;

/** Shown when a build is refused for a reason the learner can retry (Guardian, gateway, unknown). */
export const MADE_FOR_YOU_ERROR_MESSAGE = "We could not build this lesson";
