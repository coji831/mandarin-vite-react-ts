/**
 * @file hooks/useGoalRouter.ts
 * @description Goal-router wizard state and commit orchestration
 * (Epic 30 Stories 30-4, 30-5).
 *
 * Owns the four-step state machine, the display-only decision (shared matrix
 * for display/prefill only — the server response is authoritative), the
 * registered read via the existing `usePhaseGate`, the guest session-local
 * commit, and the authenticated sign-in handoff. No component calls the API
 * directly: this hook talks to the goal-router services.
 *
 * Handoff semantics: the authenticated handoff (card + "Save my choice" CTA)
 * is surfaced only while the current draft still matches the device-local
 * guest choice. If the learner edits any answer after sign-in, the wizard
 * treats it as a normal registered commit and POSTs the edited draft. An
 * authenticated visitor returning with a local choice lands on step 4 (the
 * preview/handoff step) immediately. Any successful server write clears the
 * device-local key so a stale guest choice can never outlive the server row.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import type { RefObject } from "react";
import {
  DEFAULT_GOAL_ROUTER_SYLLABUS,
  GOAL_OBJECTIVES,
  decideGoal,
} from "@mandarin/shared-constants";
import type {
  GoalAnswers,
  GoalDecision,
  GoalDecisionResponse,
  GoalHorizon,
  GoalObjective,
  HandwritingTolerance,
  LearningTrack,
} from "@mandarin/shared-types";
import { useAuth } from "features/auth";
import { usePhaseGate } from "shared/hooks";
import { CHOOSE_ONE_VALIDATION } from "../constants";
import type {
  GoalAnswersDraft,
  GoalRouterCommitErrorTarget,
  GoalRouterOutcome,
  GoalRouterStep,
  GuestGoalChoice,
} from "../types";
import { persistGuestGoalChoice, submitGoalDecision } from "../services/goalRouterService";
import {
  clearGuestGoalChoice,
  normalizeSyllabusPreference,
  readGuestGoalChoice,
  saveGuestGoalChoice,
} from "../services/goalRouterStorage";

const EMPTY_DRAFT: GoalAnswersDraft = {
  objective: null,
  horizon: null,
  handwriting: null,
};

function draftFromAnswers(answers: GoalAnswers): GoalAnswersDraft {
  return {
    objective: answers.objective,
    horizon: answers.horizon,
    handwriting: answers.handwriting,
  };
}

function isDraftComplete(
  draft: GoalAnswersDraft,
): draft is { objective: GoalObjective; horizon: GoalHorizon; handwriting: HandwritingTolerance } {
  return draft.objective !== null && draft.horizon !== null && draft.handwriting !== null;
}

/** Build the answer payload; syllabus is derived (only certification, default "2025"). */
function toGoalAnswers(draft: {
  objective: GoalObjective;
  horizon: GoalHorizon;
  handwriting: HandwritingTolerance;
}): GoalAnswers {
  const answers: GoalAnswers = {
    objective: draft.objective,
    horizon: draft.horizon,
    handwriting: draft.handwriting,
  };
  if (draft.objective === GOAL_OBJECTIVES.CERTIFICATION) {
    answers.syllabusPreference = DEFAULT_GOAL_ROUTER_SYLLABUS;
  }
  return answers;
}

function draftMatchesChoice(draft: GoalAnswersDraft, choice: GuestGoalChoice): boolean {
  return (
    draft.objective === choice.answers.objective &&
    draft.horizon === choice.answers.horizon &&
    draft.handwriting === choice.answers.handwriting
  );
}

export type UseGoalRouterResult = {
  step: GoalRouterStep;
  draft: GoalAnswersDraft;
  decision: GoalDecision | null;
  currentTrack: LearningTrack | null;
  /** Device-local choice eligible for handoff (authenticated and draft still matches). */
  handoffChoice: GuestGoalChoice | null;
  outcome: GoalRouterOutcome;
  submitting: boolean;
  validationError: string | null;
  canContinue: boolean;
  focusAnchorRef: RefObject<HTMLSpanElement | null>;
  outcomeRef: RefObject<HTMLDivElement | null>;
  selectObjective: (value: GoalObjective) => void;
  selectHorizon: (value: GoalHorizon) => void;
  selectHandwriting: (value: HandwritingTolerance) => void;
  handleContinue: () => void;
  handleBack: () => void;
  handleCommit: () => void;
  handleHandoffSave: () => void;
  handleRetry: () => void;
};

export function useGoalRouter(): UseGoalRouterResult {
  const { isAuthenticated } = useAuth();
  const { phaseGate } = usePhaseGate();

  const [localChoice, setLocalChoice] = useState<GuestGoalChoice | null>(() =>
    readGuestGoalChoice(),
  );
  const [draft, setDraft] = useState<GoalAnswersDraft>(() =>
    localChoice ? draftFromAnswers(localChoice.answers) : EMPTY_DRAFT,
  );
  const [step, setStep] = useState<GoalRouterStep>(() =>
    isAuthenticated && localChoice !== null && draftMatchesChoice(draft, localChoice) ? 4 : 1,
  );
  const [rawOutcome, setRawOutcome] = useState<GoalRouterOutcome>({ kind: "idle" });
  const [validationError, setValidationError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const submittingRef = useRef(false);
  const focusAnchorRef = useRef<HTMLSpanElement>(null);
  const outcomeRef = useRef<HTMLDivElement>(null);
  const previousStepRef = useRef<GoalRouterStep>(step);
  // Auth bootstrap may resolve isAuthenticated after mount; offer the handoff
  // once when the identity transition lands and the draft still matches.
  const handoffOfferResolvedRef = useRef(isAuthenticated);

  useEffect(() => {
    if (handoffOfferResolvedRef.current) return;
    if (!isAuthenticated) return;
    handoffOfferResolvedRef.current = true;
    if (step === 1 && localChoice && draftMatchesChoice(draft, localChoice)) {
      setStep(4);
    }
  }, [draft, isAuthenticated, localChoice, step]);

  // Registered re-run prefill: the existing phase-gate read supplies the raw
  // answers when present; user input (and an existing guest choice) wins.
  useEffect(() => {
    if (!phaseGate) return;
    const gateObjective = phaseGate.goalObjective ?? null;
    const gateHorizon = phaseGate.goalHorizon ?? null;
    const gateHandwriting = phaseGate.handwritingTolerance ?? null;
    if (!gateObjective && !gateHorizon && !gateHandwriting) return;
    setDraft((previous) => ({
      objective: previous.objective ?? gateObjective,
      horizon: previous.horizon ?? gateHorizon,
      handwriting: previous.handwriting ?? gateHandwriting,
    }));
  }, [phaseGate]);

  // Move focus to the step's hidden anchor only when the step changes —
  // never on initial mount (and safe under StrictMode's double effect run).
  useEffect(() => {
    if (previousStepRef.current === step) return;
    previousStepRef.current = step;
    focusAnchorRef.current?.focus();
  }, [step]);

  // When the commit CTA is replaced by an outcome container, move focus there
  // so focus is not lost when the button unmounts.
  useEffect(() => {
    if (rawOutcome.kind === "committed" || rawOutcome.kind === "guest_saved") {
      outcomeRef.current?.focus();
    }
  }, [rawOutcome]);

  const resetTransientOutcome = useCallback(() => {
    setRawOutcome((previous) =>
      previous.kind === "error" || previous.kind === "guest_saved" ? { kind: "idle" } : previous,
    );
  }, []);

  const selectObjective = useCallback(
    (value: GoalObjective) => {
      setDraft((previous) => ({ ...previous, objective: value }));
      setValidationError(null);
      resetTransientOutcome();
    },
    [resetTransientOutcome],
  );

  const selectHorizon = useCallback(
    (value: GoalHorizon) => {
      setDraft((previous) => ({ ...previous, horizon: value }));
      setValidationError(null);
      resetTransientOutcome();
    },
    [resetTransientOutcome],
  );

  const selectHandwriting = useCallback(
    (value: HandwritingTolerance) => {
      setDraft((previous) => ({ ...previous, handwriting: value }));
      setValidationError(null);
      resetTransientOutcome();
    },
    [resetTransientOutcome],
  );

  const canContinue =
    step === 1
      ? draft.objective !== null
      : step === 2
        ? draft.horizon !== null
        : step === 3
          ? draft.handwriting !== null
          : false;

  const handleContinue = useCallback(() => {
    if (step === 4) return;
    if (!canContinue) {
      setValidationError(CHOOSE_ONE_VALIDATION);
      return;
    }
    setValidationError(null);
    setStep((step + 1) as GoalRouterStep);
  }, [canContinue, step]);

  const handleBack = useCallback(() => {
    if (step <= 1) return;
    setValidationError(null);
    resetTransientOutcome();
    setStep((step - 1) as GoalRouterStep);
  }, [resetTransientOutcome, step]);

  const runRegisteredSubmit = useCallback(
    async (task: () => Promise<GoalDecisionResponse>, target: GoalRouterCommitErrorTarget) => {
      if (submittingRef.current) return;
      submittingRef.current = true;
      setSubmitting(true);
      try {
        const response = await task();
        // The server now holds the learner's decision — clear the device-local
        // guest key for handoff and normal registered commits alike.
        clearGuestGoalChoice();
        setLocalChoice(null);
        setRawOutcome({ kind: "committed", response });
      } catch {
        setRawOutcome({ kind: "error", target });
      } finally {
        submittingRef.current = false;
        setSubmitting(false);
      }
    },
    [],
  );

  const commitAsGuest = useCallback(() => {
    if (submittingRef.current || !isDraftComplete(draft)) return;
    submittingRef.current = true;
    setSubmitting(true);
    try {
      const choice = saveGuestGoalChoice(toGoalAnswers(draft));
      setLocalChoice(choice);
      setRawOutcome({ kind: "guest_saved", choice });
    } catch {
      setRawOutcome({ kind: "error", target: "commit" });
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  }, [draft]);

  const submitRegisteredCurrent = useCallback(() => {
    if (!isDraftComplete(draft)) return;
    const answers = toGoalAnswers(draft);
    void runRegisteredSubmit(() => submitGoalDecision(answers), "commit");
  }, [draft, runRegisteredSubmit]);

  const handleCommit = useCallback(() => {
    if (isAuthenticated) {
      submitRegisteredCurrent();
    } else {
      commitAsGuest();
    }
  }, [commitAsGuest, isAuthenticated, submitRegisteredCurrent]);

  const handoffChoice: GuestGoalChoice | null =
    isAuthenticated && localChoice !== null && draftMatchesChoice(draft, localChoice)
      ? localChoice
      : null;

  const handleHandoffSave = useCallback(() => {
    if (!handoffChoice) return;
    void runRegisteredSubmit(() => persistGuestGoalChoice(handoffChoice), "handoff");
  }, [handoffChoice, runRegisteredSubmit]);

  const handleRetry = useCallback(() => {
    if (rawOutcome.kind !== "error") return;
    if (rawOutcome.target === "handoff" && handoffChoice) {
      void runRegisteredSubmit(() => persistGuestGoalChoice(handoffChoice), "handoff");
      return;
    }
    if (isAuthenticated) {
      submitRegisteredCurrent();
    } else {
      commitAsGuest();
    }
  }, [
    commitAsGuest,
    handoffChoice,
    isAuthenticated,
    rawOutcome,
    runRegisteredSubmit,
    submitRegisteredCurrent,
  ]);

  const rawDecision = isDraftComplete(draft) ? decideGoal(toGoalAnswers(draft)) : null;
  const decision: GoalDecision | null = rawDecision
    ? {
        track: rawDecision.track,
        weeklyStudyHours: rawDecision.weeklyStudyHours,
        syllabusPreference: normalizeSyllabusPreference(rawDecision.syllabusPreference),
        goalObjective: rawDecision.goalObjective,
      }
    : null;

  const guestSavedMatch =
    !isAuthenticated && localChoice !== null && draftMatchesChoice(draft, localChoice);
  const outcome: GoalRouterOutcome =
    rawOutcome.kind === "idle" && guestSavedMatch
      ? { kind: "guest_saved", choice: localChoice }
      : rawOutcome;

  return {
    step,
    draft,
    decision,
    currentTrack: phaseGate?.track ?? null,
    handoffChoice,
    outcome,
    submitting,
    validationError,
    canContinue,
    focusAnchorRef,
    outcomeRef,
    selectObjective,
    selectHorizon,
    selectHandwriting,
    handleContinue,
    handleBack,
    handleCommit,
    handleHandoffSave,
    handleRetry,
  };
}
