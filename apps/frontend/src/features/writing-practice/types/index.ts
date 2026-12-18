/**
 * @file types/index.ts
 * @description Types for the trace-and-self-grade canvas (Epic 36 / Story 36-3).
 */
import type { HandwritingRateRequest } from "@mandarin/shared-types";

export type TraceStep = "watch" | "trace" | "reveal" | "grade";

/** A point in the overlay's 0-100 viewBox space. Drawing only; never compared to stroke data. */
export type TracePoint = { x: number; y: number };

export type TraceStroke = TracePoint[];

export type SelfGrade = HandwritingRateRequest["self_grade"];

export type GradeStatus = "idle" | "submitting" | "error" | "done";
