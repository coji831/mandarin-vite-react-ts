/**
 * @file apps/backend/src/modules/quick-test/services/QuickTestService.ts
 * @description Quick test use cases (Epic 55 / Story 55-6): the public question set, a signed-in submit that grades the
 *   answers and marks the correct words known, and an undo of the learner's last submit only. Input shape is validated
 *   at the controller; this service checks the answers against the authored set.
 */
import type {
  QuickTestAnswer,
  QuickTestLastData,
  QuickTestQuestion,
  QuickTestQuestionsData,
  QuickTestSubmitData,
  QuickTestUndoData,
} from "@mandarin/shared-types";
import {
  QuickTestInputError,
  QuickTestNothingToUndoError,
  type QuickTestStore,
} from "../types/quick-test.js";

export class QuickTestService {
  constructor(private readonly store: QuickTestStore) {}

  /** The ten questions in order, without the answer key. Guests may read these. */
  async listQuestions(): Promise<QuickTestQuestionsData> {
    const records = await this.store.listQuestions();
    const questions: QuickTestQuestion[] = records.map((record) => ({
      id: record.id,
      position: record.position,
      chinese: record.chinese,
      pinyin: record.pinyin,
      options: record.options,
    }));
    return { questions };
  }

  /**
   * Grades a submit and marks the words answered correctly as known. The answers must cover every authored question
   * exactly once, and each chosen option must exist on its question.
   */
  async submit(userId: string, answers: readonly QuickTestAnswer[]): Promise<QuickTestSubmitData> {
    assertUserId(userId);
    const records = await this.store.listQuestions();
    const byId = new Map(records.map((record) => [record.id, record]));

    const seen = new Set<string>();
    for (const answer of answers) {
      const record = byId.get(answer.questionId);
      if (!record) {
        throw new QuickTestInputError(
          `Failed to submit quick test: unknown question ${answer.questionId}`,
        );
      }
      if (seen.has(answer.questionId)) {
        throw new QuickTestInputError(
          `Failed to submit quick test: question ${answer.questionId} answered twice`,
        );
      }
      if (!record.options.some((option) => option.id === answer.optionId)) {
        throw new QuickTestInputError(
          `Failed to submit quick test: option ${answer.optionId} is not on question ${answer.questionId}`,
        );
      }
      seen.add(answer.questionId);
    }
    if (seen.size !== records.length) {
      throw new QuickTestInputError(
        `Failed to submit quick test: expected ${records.length} answers, received ${seen.size}`,
      );
    }

    const correctWordIds = answers
      .filter((answer) => byId.get(answer.questionId)?.correctOptionId === answer.optionId)
      .map((answer) => byId.get(answer.questionId)!.wordId);

    const submit = await this.store.recordSubmit(userId, correctWordIds);
    return {
      submitId: submit.id,
      total: records.length,
      markedWordIds: submit.marks.map((mark) => mark.wordId),
    };
  }

  /** How many words an undo would unmark now: 0 when nothing was submitted or the last submit is already undone. */
  async lastSubmit(userId: string): Promise<QuickTestLastData> {
    assertUserId(userId);
    const latest = await this.store.findLatestSubmit(userId);
    return { markedCount: !latest || latest.undone ? 0 : latest.marks.length };
  }

  /** Reverses the marks of the learner's most recent submit. Earlier submits are never touched. */
  async undoLast(userId: string): Promise<QuickTestUndoData> {
    assertUserId(userId);
    const latest = await this.store.findLatestSubmit(userId);
    if (!latest || latest.undone) {
      throw new QuickTestNothingToUndoError("Failed to undo quick test: no submit to undo");
    }
    await this.store.undoSubmit(userId, latest);
    return {
      submitId: latest.id,
      unmarkedWordIds: latest.marks.map((mark) => mark.wordId),
    };
  }
}

function assertUserId(userId: string): void {
  if (typeof userId !== "string" || userId === "") {
    throw new Error("Failed to access quick test: userId is required");
  }
}
