/**
 * @file features/tone-gate/types/index.ts
 * @description Public types for the tone-gate feature (Epic 31 Story 31-8,
 * moved Epic 29 Story 29-6).
 *
 * The scoring seam (`POST /v1/tone-gate/attempts`) is declared but its backend
 * orchestrator lands in Story 31-4; `ToneGateFailingPair` and
 * `ToneGateAttemptResponse` are imported from the shared scoring seam contract
 * (`@mandarin/shared-types`, Story 31-2) and re-exported here so consumers
 * keep the same names.
 */
import type { ReactNode } from "react";
import type { ToneGateFailingPair } from "@mandarin/shared-types";
import type {
  PitchContourPoint,
  PitchRecorderError,
  PitchTake,
  PitchVerdict,
} from "shared/components";

export type { ToneGateAttemptResponse, ToneGateFailingPair } from "@mandarin/shared-types";

/** The wizard's four steps: two reference steps, the drills, the result. */
export type ToneGateStep = 1 | 2 | 3 | 4;

/**
 * Wire shape of one inert minimal-pair drill (`GET /v1/tone-gate/drills`).
 * Mirrors `apps/backend/src/modules/tone-gate/types/index.ts` `ToneGateDrillDto`.
 */
export type ToneGateDrill = {
  /** Stable drill id, "gate-01" … "gate-20". */
  id: string;
  /** Two-syllable minimal-pair text. */
  chinese: string;
  /** Dictionary pinyin for the first syllable (tone-marked). */
  firstPinyin: string;
  /** Dictionary pinyin for the second syllable (tone-marked). */
  secondPinyin: string;
  /** Tone number (1–4) of the first syllable. */
  firstTone: number;
  /** Tone number (1–4) of the second syllable. */
  secondTone: number;
  /** The drilled tone contrast, e.g. "1+2". */
  tonePattern: string;
  /** Reference audio for the prompt. */
  audioRef: string;
};

/** `GET /v1/tone-gate/status` response — no scores exposed. */
export type ToneGateStatus = {
  passed: boolean;
};

/**
 * Server-driven step-4 outcome. Never computed here: pass, fail guidance and
 * the guest self-check next step all come from the server response.
 */
export type ToneGateOutcome =
  | { status: "in_progress" }
  | { status: "passed" }
  | { status: "retry"; failingPairs: ToneGateFailingPair[] }
  | { status: "self_check"; nextStep: string }
  | { status: "error"; message: string };

/*
 * `ToneGateAttemptResponse` (the `POST /v1/tone-gate/attempts` and
 * `POST /v1/speaking/attempts` scoring response, idempotent on the
 * `Idempotency-Key` header) is the shared scoring seam contract from
 * `@mandarin/shared-types` (Epic 31 / Story 31-2). It is re-exported above so
 * existing consumers keep the same import path.
 */

/** Resumable device-local wizard progress (steps 1–3; cleared on pass). */
export type ToneGateProgress = {
  step: 1 | 2 | 3;
  drillIndex: number;
};

/**
 * Step-3 provider slot contract (Epic 31 README Design note §4).
 *
 * The gate wizard owns this contract and takes a required `DrillRecorderSlot`
 * prop; it never imports `PitchRecorder`. `ToneGatePage` fills the slot with
 * the thin `PitchRecorderSlot` adapter.
 */
export type DrillRecorderSlotProps = {
  drill: { id: string; pairText: string; pinyin: string; tonePattern: string };
  /** The drill's reference contour. */
  target: PitchContourPoint[];
  take: PitchTake | null;
  /** UI-FIX-07: the scoring POST is in flight (< 1.5 s). */
  evaluating: boolean;
  verdict: PitchVerdict | null;
  /** `SPEECH_API_LATENCY_EXCEEDED` → the slot's retry-self-check fallback. */
  error: PitchRecorderError | null;
  disabled: boolean;
  /** Wizard stores the take and owns submit + idempotency key. */
  onTake: (take: PitchTake) => void;
  /** Re-POST the same take with the same Idempotency-Key (F-08). */
  onRetry: () => void;
  /** Drop the take and re-record (audio discarded, F-02). */
  onDiscard: () => void;
};

export type DrillRecorderSlot = (props: DrillRecorderSlotProps) => ReactNode;
