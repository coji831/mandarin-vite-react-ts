/**
 * @file apps/backend/src/modules/exam-prep/services/__tests__/test-pool.ts
 * @description Synthetic authored-word pool shared by the exam-prep unit tests.
 */
import type { ExamItemRecord } from "../../types/index.js";

export function makePool(size: number): ExamItemRecord[] {
  return Array.from({ length: size }, (_, index) => {
    const n = String(index + 1).padStart(5, "0");
    return {
      id: `w_${n}`,
      simplified: `词${n}`,
      pinyin: `ci${index + 1}`,
      meaning: `meaning ${index + 1}; second sense ${index + 1}; third sense ${index + 1}`,
      topic: null,
    };
  });
}
