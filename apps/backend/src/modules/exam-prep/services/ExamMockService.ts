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
  EXAM_PARTS,
  ExamPartEmptyError,
  ExamPoolShortError,
  MOCK_ITEMS_PER_PART,
  type AssembledMock,
  type ExamItemSource,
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

  /**
   * Assemble the whole mock (both parts). Throws `ExamPoolShortError` (an `ExamPartEmptyError`) when
   * either part's pool holds fewer than `MOCK_ITEMS_PER_PART` authored items.
   */
  async startMock(input: { level: number; seed?: number }): Promise<MockExamView> {
    const syllabus = await this.syllabusSource.resolve();
    const mock = await this.assemble(input.level, input.seed ?? this.generateSeed());
    return toMockView(mock, levelLabelFor(input.level, syllabus));
  }

  /** Score the answers against the whole mock re-assembled from `{level, seed}`. */
  async submitMock(input: {
    level: number;
    seed: number;
    answers: readonly MockAnswer[];
  }): Promise<MockScore> {
    const mock = await this.assemble(input.level, input.seed);
    return scoreMock(mock, input.answers);
  }

  private async assemble(level: number, seed: number): Promise<AssembledMock> {
    const pool = await this.items.findAuthoredWords(level);
    for (const part of EXAM_PARTS) {
      const available = countAuthoredItems(pool, part);
      if (available < MOCK_ITEMS_PER_PART) {
        throw new ExamPoolShortError(level, part, available, MOCK_ITEMS_PER_PART);
      }
    }
    const mock = assembleMock(pool, { level, seed });
    if (!mock) throw new ExamPartEmptyError(level, EXAM_PARTS[0]);
    return mock;
  }
}
