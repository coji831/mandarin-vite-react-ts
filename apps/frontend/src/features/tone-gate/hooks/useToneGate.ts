/**
 * @file features/tone-gate/hooks/useToneGate.ts
 * @description Tone-gate wizard state and scoring orchestration (Epic 31
 * Story 31-8; moved Epic 29 Story 29-6).
 *
 * Owns the four-step state machine, the server-driven status/drills reads, the
 * resumable device-local progress, the per-drill scoring POST (idempotency key
 * = take id, UI-FIX-07 retry), the server-outcome step 4, and the pass CTA
 * route choice from the learner's track (`usePhaseGate`).
 *
 * Nothing here computes a pass: the pass state is read from
 * `GET /v1/tone-gate/status`; fail guidance, the guest self-check next step and
 * the per-drill verdict all come from the server. No component calls the API
 * directly — this hook talks to `toneGateService` only.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { RefObject } from "react";
import { useNavigate } from "react-router-dom";
import type { LearningTrack } from "@mandarin/shared-types";
import type {
  PitchContourPoint,
  PitchRecorderError,
  PitchTake,
  PitchVerdict,
} from "shared/components";
import { dashboard_page, learn_goal_router } from "shared/constants";
import { usePhaseGate } from "shared/hooks";
import { toNormalizedError } from "shared/api";
import {
  CONFIRM_PASS_FALLBACK,
  FAIL_TITLE,
  IN_PROGRESS_TITLE,
  LOAD_ERROR_FALLBACK,
  NEXT_DRILL_LABEL,
  PASS_CTA_CHOOSE_TRACK,
  PASS_CTA_DASHBOARD,
  PASS_TITLE,
  SCORING_STATUS,
  SEE_RESULT_LABEL,
  SELF_CHECK_TITLE,
  drillPositionLabel,
  drillTargetContour,
  toneGateStepAnnouncement,
  toneGateStepCopy,
  toneGateStepEyebrow,
} from "../constants";
import type { ToneGateStepCopy } from "../constants";
import {
  getToneGateDrills,
  getToneGateStatus,
  mapToneGateError,
  submitToneGateAttempt,
} from "../services/toneGateService";
import {
  clearToneGateProgress,
  readToneGateProgress,
  saveToneGateProgress,
} from "../services/toneGateStorage";
import type { ToneGateDrill, ToneGateOutcome, ToneGateStep } from "../types";

type LoadState = "loading" | "ready" | "error";

export type UseToneGateResult = {
  loadState: LoadState;
  loadError: string | null;
  step: ToneGateStep;
  eyebrow: string;
  stepCopy: ToneGateStepCopy;
  announcement: string;
  drills: ToneGateDrill[];
  drillIndex: number;
  currentDrill: ToneGateDrill | null;
  drillPosition: string | null;
  drillProgress: number | null;
  target: PitchContourPoint[];
  take: PitchTake | null;
  evaluating: boolean;
  verdict: PitchVerdict | null;
  recorderError: PitchRecorderError | null;
  outcome: ToneGateOutcome | null;
  quotaExhausted: boolean;
  confirming: boolean;
  selfCheckNextStep: string | null;
  canNext: boolean;
  nextCtaLabel: string;
  track: LearningTrack | null;
  passCtaLabel: string;
  focusAnchorRef: RefObject<HTMLSpanElement | null>;
  handleReload: () => void;
  handleContinue: () => void;
  handleBack: () => void;
  handleTake: (take: PitchTake) => void;
  handleRetryScoring: () => void;
  handleDiscard: () => void;
  handleNextDrill: () => void;
  handleRetryDrills: () => void;
  handleReviewTonePairs: () => void;
  handleConfirmPass: () => void;
  handlePassCta: () => void;
};

function buildAnnouncement(input: {
  step: ToneGateStep;
  drillPosition: string | null;
  evaluating: boolean;
  verdict: PitchVerdict | null;
  outcome: ToneGateOutcome | null;
  quotaExhausted: boolean;
}): string {
  const base = toneGateStepAnnouncement(input.step);
  if (input.step === 3) {
    const parts = [base];
    if (input.drillPosition) parts.push(input.drillPosition);
    if (input.evaluating) parts.push(SCORING_STATUS);
    if (input.verdict) parts.push(input.verdict.summary);
    if (input.quotaExhausted) parts.push(SELF_CHECK_TITLE);
    return parts.join(". ");
  }
  if (input.step === 4 && input.outcome) {
    if (input.outcome.status === "passed") return `${base}. ${PASS_TITLE}`;
    if (input.outcome.status === "retry") return `${base}. ${FAIL_TITLE}`;
    if (input.outcome.status === "in_progress") return `${base}. ${IN_PROGRESS_TITLE}`;
    if (input.outcome.status === "self_check") return `${base}. ${SELF_CHECK_TITLE}`;
    if (input.outcome.status === "error") return `${base}. ${input.outcome.message}`;
  }
  return base;
}

function defaultNextCtaLabel(drillIndex: number, total: number): string {
  return total > 0 && drillIndex >= total - 1 ? SEE_RESULT_LABEL : NEXT_DRILL_LABEL;
}

export function useToneGate(): UseToneGateResult {
  const navigate = useNavigate();
  const { phaseGate } = usePhaseGate();

  const [loadState, setLoadState] = useState<LoadState>("loading");
  const [loadError, setLoadError] = useState<string | null>(null);
  const [drills, setDrills] = useState<ToneGateDrill[]>([]);
  const [step, setStep] = useState<ToneGateStep>(1);
  const [drillIndex, setDrillIndex] = useState(0);
  const [take, setTake] = useState<PitchTake | null>(null);
  const [evaluating, setEvaluating] = useState(false);
  const [verdict, setVerdict] = useState<PitchVerdict | null>(null);
  const [recorderError, setRecorderError] = useState<PitchRecorderError | null>(null);
  const [outcome, setOutcome] = useState<ToneGateOutcome | null>(null);
  const [quotaExhausted, setQuotaExhausted] = useState(false);
  const [confirming, setConfirming] = useState(false);

  const loadGenerationRef = useRef(0);
  const submittingRef = useRef(false);
  const focusAnchorRef = useRef<HTMLSpanElement>(null);
  const previousStepRef = useRef<ToneGateStep>(step);
  const drillsRef = useRef(drills);
  drillsRef.current = drills;
  const drillIndexRef = useRef(drillIndex);
  drillIndexRef.current = drillIndex;

  const persistProgress = useCallback((nextStep: ToneGateStep, nextDrillIndex: number) => {
    if (nextStep === 4) return;
    saveToneGateProgress({ step: nextStep, drillIndex: nextDrillIndex });
  }, []);

  const clearTransientTake = useCallback(() => {
    setTake(null);
    setVerdict(null);
    setRecorderError(null);
    setOutcome(null);
  }, []);

  const load = useCallback(async () => {
    const generation = loadGenerationRef.current + 1;
    loadGenerationRef.current = generation;
    setLoadState("loading");
    setLoadError(null);
    try {
      const [status, fetchedDrills] = await Promise.all([getToneGateStatus(), getToneGateDrills()]);
      if (generation !== loadGenerationRef.current) return;
      setDrills(fetchedDrills);
      if (status.passed) {
        // Server-confirmed pass: the gate is done and the resumable state clears.
        clearToneGateProgress();
        clearTransientTake();
        setQuotaExhausted(false);
        setOutcome({ status: "passed" });
        setStep(4);
      } else {
        const saved = readToneGateProgress();
        if (saved) {
          setStep(saved.step);
          setDrillIndex(
            fetchedDrills.length > 0 ? Math.min(saved.drillIndex, fetchedDrills.length - 1) : 0,
          );
        } else {
          setStep(1);
          setDrillIndex(0);
        }
      }
      setLoadState("ready");
    } catch (err) {
      if (generation !== loadGenerationRef.current) return;
      const normalized = toNormalizedError(err, LOAD_ERROR_FALLBACK);
      setLoadError(normalized.message || LOAD_ERROR_FALLBACK);
      setLoadState("error");
    }
  }, [clearTransientTake]);

  useEffect(() => {
    void load();
  }, [load]);

  // Focus moves to the step's hidden anchor only on a step change — never on
  // initial mount (same pattern as `GoalRouterWizard`).
  useEffect(() => {
    if (previousStepRef.current === step) return;
    previousStepRef.current = step;
    focusAnchorRef.current?.focus();
  }, [step]);

  const runAttempt = useCallback(async (attemptTake: PitchTake, idempotencyKey: string) => {
    if (submittingRef.current) return;
    const list = drillsRef.current;
    const index = drillIndexRef.current;
    const drill = list[index];
    if (!drill) return;
    submittingRef.current = true;
    setEvaluating(true);
    setRecorderError(null);
    try {
      const response = await submitToneGateAttempt({
        drillId: drill.id,
        drillIndex: index,
        totalDrills: list.length,
        take: attemptTake,
        idempotencyKey,
      });
      if (response.status === "self_check") {
        // Guest 4th attempt / quota exhausted: 0 scoring calls, never a pass.
        // The result screen shows no recording control: drop the take here (F-02).
        setTake(null);
        setOutcome({ status: "self_check", nextStep: response.nextStep });
        setQuotaExhausted(true);
        setVerdict(response.verdict ?? null);
        setStep(4);
        return;
      }
      setVerdict(response.verdict);
      if (response.status === "in_progress") {
        setOutcome({ status: "in_progress" });
      } else if (response.status === "passed") {
        setOutcome({ status: "passed" });
      } else {
        setOutcome({ status: "retry", failingPairs: response.failingPairs });
      }
    } catch (err) {
      setRecorderError(mapToneGateError(err));
    } finally {
      submittingRef.current = false;
      setEvaluating(false);
    }
  }, []);

  const handleTake = useCallback(
    (nextTake: PitchTake) => {
      setTake(nextTake);
      setVerdict(null);
      setRecorderError(null);
      setOutcome(null);
      void runAttempt(nextTake, nextTake.takeId);
    },
    [runAttempt],
  );

  /** UI-FIX-07 retry: re-POST the same take with the same Idempotency-Key (F-08). */
  const handleRetryScoring = useCallback(() => {
    if (!take) return;
    void runAttempt(take, take.takeId);
  }, [runAttempt, take]);

  const handleDiscard = useCallback(() => {
    setTake(null);
    setVerdict(null);
    setRecorderError(null);
    setOutcome(null);
  }, []);

  const handleContinue = useCallback(() => {
    if (step === 1) {
      setStep(2);
      persistProgress(2, drillIndex);
    } else if (step === 2) {
      setStep(3);
      persistProgress(3, drillIndex);
    }
  }, [drillIndex, persistProgress, step]);

  const handleBack = useCallback(() => {
    if (evaluating) return;
    if (step === 3) {
      clearTransientTake();
      setStep(2);
      persistProgress(2, drillIndex);
    } else if (step === 2) {
      setStep(1);
      persistProgress(1, drillIndex);
    }
  }, [clearTransientTake, drillIndex, evaluating, persistProgress, step]);

  const confirmPass = useCallback(async () => {
    // Entering the result screen drops the ephemeral take (F-02).
    setTake(null);
    setConfirming(true);
    try {
      const status = await getToneGateStatus();
      if (status.passed) {
        clearToneGateProgress();
        setOutcome({ status: "passed" });
        setStep(4);
      } else {
        setOutcome({ status: "error", message: CONFIRM_PASS_FALLBACK });
        setStep(4);
      }
    } catch (err) {
      const normalized = toNormalizedError(err, CONFIRM_PASS_FALLBACK);
      setOutcome({ status: "error", message: normalized.message || CONFIRM_PASS_FALLBACK });
      setStep(4);
    } finally {
      setConfirming(false);
    }
  }, []);

  const handleNextDrill = useCallback(() => {
    if (!verdict || evaluating || confirming || quotaExhausted) return;
    const isLast = drills.length === 0 || drillIndex >= drills.length - 1;
    if (!isLast) {
      const nextIndex = drillIndex + 1;
      setDrillIndex(nextIndex);
      clearTransientTake();
      persistProgress(3, nextIndex);
      return;
    }
    if (outcome?.status === "passed") {
      // Never render a pass until `GET /v1/tone-gate/status` confirms it.
      void confirmPass();
      return;
    }
    if (outcome?.status === "retry") {
      setTake(null);
      setStep(4);
      return;
    }
    if (outcome?.status === "in_progress") {
      // The final drill completed without a pass or a below-threshold retry:
      // never route this to `confirmPass` (a status read would only dead-end).
      // Show a retryable result that returns the learner to the last drill.
      clearTransientTake();
      setOutcome({ status: "in_progress" });
      setStep(4);
      return;
    }
    clearTransientTake();
    setOutcome({ status: "error", message: CONFIRM_PASS_FALLBACK });
    setStep(4);
  }, [
    clearTransientTake,
    confirming,
    confirmPass,
    drillIndex,
    drills.length,
    evaluating,
    outcome,
    persistProgress,
    quotaExhausted,
    verdict,
  ]);

  const handleRetryDrills = useCallback(() => {
    let index = 0;
    if (outcome?.status === "in_progress") {
      // In-progress on the final drill: return the learner to that last drill.
      const list = drillsRef.current;
      index = list.length > 0 ? list.length - 1 : 0;
    } else {
      const failingIds =
        outcome?.status === "retry" ? outcome.failingPairs.map((pair) => pair.id) : [];
      for (const id of failingIds) {
        const found = drillsRef.current.findIndex((drill) => drill.id === id);
        if (found >= 0) {
          index = found;
          break;
        }
      }
    }
    clearTransientTake();
    setQuotaExhausted(false);
    setDrillIndex(index);
    setStep(3);
    persistProgress(3, index);
  }, [clearTransientTake, outcome, persistProgress]);

  const handleReviewTonePairs = useCallback(() => {
    setStep(1);
    persistProgress(1, drillIndex);
  }, [drillIndex, persistProgress]);

  const track: LearningTrack | null = phaseGate?.track ?? null;
  const passCtaLabel = track === null ? PASS_CTA_CHOOSE_TRACK : PASS_CTA_DASHBOARD;

  const handlePassCta = useCallback(() => {
    navigate(track === null ? learn_goal_router : dashboard_page);
  }, [navigate, track]);

  const currentDrill = drills[drillIndex] ?? null;
  const target = useMemo<PitchContourPoint[]>(
    () => (currentDrill ? drillTargetContour(currentDrill.firstTone, currentDrill.secondTone) : []),
    [currentDrill],
  );

  const stepCopy = toneGateStepCopy(step);
  const eyebrow = toneGateStepEyebrow(step);
  const drillPosition = drills.length > 0 ? drillPositionLabel(drillIndex, drills.length) : null;
  const drillProgress = drills.length > 0 ? ((drillIndex + 1) / drills.length) * 100 : null;
  const announcement = buildAnnouncement({
    step,
    drillPosition,
    evaluating,
    verdict,
    outcome,
    quotaExhausted,
  });
  const canNext =
    verdict !== null && !evaluating && !confirming && !quotaExhausted && currentDrill !== null;
  const nextCtaLabel = defaultNextCtaLabel(drillIndex, drills.length);
  const selfCheckNextStep = outcome?.status === "self_check" ? outcome.nextStep : null;

  return {
    loadState,
    loadError,
    step,
    eyebrow,
    stepCopy,
    announcement,
    drills,
    drillIndex,
    currentDrill,
    drillPosition,
    drillProgress,
    target,
    take,
    evaluating,
    verdict,
    recorderError,
    outcome,
    quotaExhausted,
    confirming,
    selfCheckNextStep,
    canNext,
    nextCtaLabel,
    track,
    passCtaLabel,
    focusAnchorRef,
    handleReload: () => void load(),
    handleContinue,
    handleBack,
    handleTake,
    handleRetryScoring,
    handleDiscard,
    handleNextDrill,
    handleRetryDrills,
    handleReviewTonePairs,
    handleConfirmPass: () => void confirmPass(),
    handlePassCta,
  };
}
