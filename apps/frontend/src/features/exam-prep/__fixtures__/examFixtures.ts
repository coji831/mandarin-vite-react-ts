/**
 * @file features/exam-prep/__fixtures__/examFixtures.ts
 * @description Shared test and story fixtures for the exam-prep surface (Epic 46 / Story 46-7).
 */
import type { ExamAttempt, MockExam, MockScore, ScorePrediction } from "../types";

export const MOCK: MockExam = {
  mockId: "m-1",
  level: 1,
  part: "reading",
  seed: 7,
  levelLabel: { level: 1, syllabus: "2025", cumulativeWords: 300 },
  timeLimitSeconds: 120,
  items: [
    {
      itemId: "i-1",
      prompt: { kind: "text", text: "你好" },
      options: [
        { id: "a", text: "hello" },
        { id: "b", text: "goodbye" },
      ],
    },
    {
      itemId: "i-2",
      prompt: { kind: "audio", text: "谢谢" },
      options: [
        { id: "c", text: "thanks" },
        { id: "d", text: "sorry" },
      ],
    },
  ],
};

export const SCORE: MockScore = {
  mockId: "m-1",
  level: 1,
  part: "reading",
  seed: 7,
  total: 2,
  correct: 1,
  unanswered: 0,
  scaledScore: 50,
  results: [],
  persistence: { saved: true, retryable: false },
};

export const HISTORY: ExamAttempt[] = [
  {
    id: "h-1",
    level: 1,
    part: "reading",
    score: 15,
    total: 20,
    scaledScore: 75,
    completedAt: "2026-12-20T10:00:00.000Z",
  },
];

export const PREDICTION: ScorePrediction = {
  level: 1,
  parts: [
    { part: "listening", status: "none" },
    { part: "reading", status: "predicted", predictedScore: 75, band: "pass" },
  ],
};
