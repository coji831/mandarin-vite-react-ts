/**
 * @file apps/backend/src/modules/exam-prep/services/ExamMockService.ts
 * @description Mock exam start and submit (Epic 46 / Story 46-4). Stateless: nothing is persisted
 *   (46-5 owns scores). Submit re-assembles the mock from `{level, part, seed}` and scores it, so
 *   no answer key ever leaves the server.
 */
import {
  getCumulativeCharCount,
  getCumulativeWordCount,
  getNewWordCount,
  type HskSyllabus,
} from "@mandarin/shared-constants";
import {
  ExamPartEmptyError,
  ExamPoolShortError,
  MOCK_ITEM_COUNT,
  type AssembledMock,
  type ExamItemSource,
  type ExamPart,
  type LevelLabel,
  type MockAnswer,
  type MockExamView,
  type MockScore,
  type SeedGenerator,
  type SyllabusSource,
} from "../types/index.js";
import { assembleMock, countAuthoredItems, toMockView } from "./mock-assembly.js";
import { scoreMock } from "./mock-scoring.js";

/** Level label read from the 2025 count series, never re-measured. */
export function levelLabelFor(level: number, syllabus: HskSyllabus): LevelLabel {
  return {
    level,
    syllabus,
    cumulativeWords: getCumulativeWordCount(level, syllabus),
    newWords: getNewWordCount(level, syllabus),
    recognitionCharacters: getCumulativeCharCount(level, syllabus),
  };
}

export class ExamMockService {
  constructor(
    private readonly items: ExamItemSource,
    private readonly syllabusSource: SyllabusSource,
    private readonly generateSeed: SeedGenerator,
  ) {}

  /** Assemble a mock. Throws `ExamPoolShortError` (an `ExamPartEmptyError`) when the pool cannot supply the mock. */
  async startMock(input: { level: number; part: ExamPart; seed?: number }): Promise<MockExamView> {
    const syllabus = await this.syllabusSource.resolve();
    const mock = await this.assemble(input.level, input.part, input.seed ?? this.generateSeed());
    return toMockView(mock, levelLabelFor(input.level, syllabus));
  }

  /** Score answers against the mock re-assembled from `{level, part, seed}`. */
  async submitMock(input: {
    level: number;
    part: ExamPart;
    seed: number;
    answers: readonly MockAnswer[];
  }): Promise<MockScore> {
    const mock = await this.assemble(input.level, input.part, input.seed);
    return scoreMock(mock, input.answers);
  }

  private async assemble(level: number, part: ExamPart, seed: number): Promise<AssembledMock> {
    const pool = await this.items.findAuthoredWords(level);
    const available = countAuthoredItems(pool, part);
    if (available < MOCK_ITEM_COUNT) {
      throw new ExamPoolShortError(level, part, available, MOCK_ITEM_COUNT);
    }
    const mock = assembleMock(pool, { level, part, seed });
    if (!mock) throw new ExamPartEmptyError(level, part);
    return mock;
  }
}
