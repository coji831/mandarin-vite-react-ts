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
import { readGuestGoalChoice, saveGuestGoalChoice } from "../services/goalRouterStorage";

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
  isAuthenticated: boolean;
  localChoice: GuestGoalChoice | null;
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

  const [step, setStep] = useState<GoalRouterStep>(1);
  const [draft, setDraft] = useState<GoalAnswersDraft>(() => {
    const local = readGuestGoalChoice();
    return local ? draftFromAnswers(local.answers) : EMPTY_DRAFT;
  });
  const [localChoice, setLocalChoice] = useState<GuestGoalChoice | null>(() =>
    readGuestGoalChoice(),
  );
  const [rawOutcome, setRawOutcome] = useState<GoalRouterOutcome>({ kind: "idle" });
  const [validationError, setValidationError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const submittingRef = useRef(false);
  const focusAnchorRef = useRef<HTMLSpanElement>(null);
  const outcomeRef = useRef<HTMLDivElement>(null);
  const previousStepRef = useRef<GoalRouterStep>(step);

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

  const handleHandoffSave = useCallback(() => {
    const choice = localChoice;
    if (!choice) return;
    void runRegisteredSubmit(() => persistGuestGoalChoice(choice), "handoff");
  }, [localChoice, runRegisteredSubmit]);

  const handleRetry = useCallback(() => {
    if (rawOutcome.kind !== "error") return;
    if (rawOutcome.target === "handoff" && localChoice) {
      const choice = localChoice;
      void runRegisteredSubmit(() => persistGuestGoalChoice(choice), "handoff");
      return;
    }
    if (isAuthenticated) {
      submitRegisteredCurrent();
    } else {
      commitAsGuest();
    }
  }, [
    commitAsGuest,
    isAuthenticated,
    localChoice,
    rawOutcome,
    runRegisteredSubmit,
    submitRegisteredCurrent,
  ]);

  const decision: GoalDecision | null = isDraftComplete(draft)
    ? decideGoal(toGoalAnswers(draft))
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
    isAuthenticated,
    localChoice,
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
