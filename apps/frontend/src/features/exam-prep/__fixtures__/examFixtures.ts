/**
 * @file features/exam-prep/__fixtures__/examFixtures.ts
 * @description Shared test and story fixtures for the exam-prep surface (Epic 46 / Story 46-7; whole-mock shape Epic 55
 * / Story 55-12). The mock is trimmed to two items (one listening, one reading) on the contract's 1200-second clock.
 */
import type { ExamAttempt, MockExam, MockScore, ScorePrediction } from "../types";

export const MOCK: MockExam = {
  mockId: "m-1",
  level: 1,
  seed: 7,
  levelLabel: { level: 1, syllabus: "2025", cumulativeWords: 300 },
  timeLimitSeconds: 1200,
  items: [
    {
      itemId: "i-1",
      part: "listening",
      prompt: { kind: "audio", text: "谢谢" },
      options: [
        { id: "c", text: "thanks" },
        { id: "d", text: "sorry" },
      ],
    },
    {
      itemId: "i-2",
      part: "reading",
      prompt: { kind: "text", text: "你好" },
      options: [
        { id: "a", text: "hello" },
        { id: "b", text: "goodbye" },
      ],
    },
  ],
};

export const SCORE: MockScore = {
  mockId: "m-1",
  level: 1,
  seed: 7,
  total: 2,
  correct: 1,
  unanswered: 0,
  scaledScore: 50,
  parts: [
    { part: "listening", correct: 1, total: 1 },
    { part: "reading", correct: 0, total: 1 },
  ],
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
