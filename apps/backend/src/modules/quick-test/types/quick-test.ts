/**
 * @file apps/backend/src/modules/quick-test/types/quick-test.ts
 * @description Types for the quick test (Epic 55 / Story 55-6): the server-side question with its answer key, the
 *   marks a submit writes, and the store port the service depends on.
 */
import type { QuickTestOption } from "@mandarin/shared-types";

/** A quick test question with its answer key. The key stays on the server. */
export interface QuickTestQuestionRecord {
  id: string;
  position: number;
  wordId: string;
  chinese: string;
  pinyin: string;
  options: QuickTestOption[];
  correctOptionId: string;
}

/**
 * One word a submit marked known. `created` is true when the mark created the progress row (undo deletes it unless
 * the word was studied since). `priorNextReview` is the row's review date before the mark (ISO), so undo can put a
 * pre-existing row back into the review queue; null or absent when the mark created the row or predates this field.
 * A retake of a word that is still marked carries both values forward from the earlier submit.
 */
export interface QuickTestMark {
  wordId: string;
  created: boolean;
  priorNextReview?: string | null;
}

/** The learner's most recent submit, with whether it has been undone. */
export interface QuickTestSubmitRecord {
  id: string;
  marks: QuickTestMark[];
  undone: boolean;
}

/** Persistence port for the quick test. The Prisma repository implements it; the service never touches Prisma. */
export interface QuickTestStore {
  listQuestions(): Promise<QuickTestQuestionRecord[]>;
  /** Marks the words known and records the submit in one transaction; returns the submit id and the marks. */
  recordSubmit(userId: string, wordIds: readonly string[]): Promise<QuickTestSubmitRecord>;
  findLatestSubmit(userId: string): Promise<QuickTestSubmitRecord | null>;
  /** Reverses the marks of one submit, keeping any study since, and flags it undone, in one transaction. */
  undoSubmit(userId: string, submit: QuickTestSubmitRecord): Promise<void>;
}

/** Raised when a submit does not match the authored question set. The controller maps it to a 400. */
export class QuickTestInputError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "QuickTestInputError";
  }
}

/** Raised when an undo has no submit that can be undone. The controller maps it to a 404. */
export class QuickTestNothingToUndoError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "QuickTestNothingToUndoError";
  }
}
