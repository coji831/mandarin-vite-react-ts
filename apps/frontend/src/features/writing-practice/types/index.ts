/**
 * @file types/index.ts
 * @description Types for the writing practice (Epic 36 / Story 36-3; Epic 55 / Story 55-11).
 */
import type { HandwritingRateRequest } from "@mandarin/shared-types";

export type TraceStep = "watch" | "trace" | "reveal" | "grade";

/** A point in the overlay's 0-100 viewBox space. Drawing only; never compared to stroke data. */
export type TracePoint = { x: number; y: number };

export type TraceStroke = TracePoint[];

export type SelfGrade = HandwritingRateRequest["self_grade"];

export type GradeStatus = "idle" | "submitting" | "error" | "done";

/** Whether the shared stroke player found stroke data for the character on screen. */
export type StrokeDataStatus = "loading" | "ready" | "missing";

/** The result of one write attempt: a stroke check when stroke data exists, otherwise the learner's self-grade. */
export type WriteOutcome =
  { kind: "strokes"; correct: number; total: number } | { kind: "self"; grade: SelfGrade };

/** What `useStrokeQuiz` knows about the attempt when the learner presses Check. */
export type StrokeAttempt = { written: number; total: number; mistakes: number; shown: boolean };

/** The pinyin and short meaning of one character. */
export type CharacterFacts = { pinyin: string; meaning: string };
