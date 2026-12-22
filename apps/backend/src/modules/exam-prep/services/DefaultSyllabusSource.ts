/**
 * @file apps/backend/src/modules/exam-prep/services/DefaultSyllabusSource.ts
 * @description Syllabus seam for Epic 46 / Story 46-4. `PhaseGate.syllabusPreference` has one
 *   selectable value, `"2025"` (owner decision Q3), and the 2021 draft must never label a mock, so
 *   every learner resolves to the 2025 series. The seam keeps a second syllabus a one-class change;
 *   reading the gate here would only add `getOrCreatePhaseGate`'s row-creating side effect to a
 *   read that cannot change the answer.
 */
import { DEFAULT_HSK_SYLLABUS, type HskSyllabus } from "@mandarin/shared-constants";
import type { SyllabusSource } from "../types/index.js";

export class DefaultSyllabusSource implements SyllabusSource {
  async resolve(): Promise<HskSyllabus> {
    return DEFAULT_HSK_SYLLABUS;
  }
}
