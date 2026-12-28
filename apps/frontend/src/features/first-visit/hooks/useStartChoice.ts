/**
 * @file features/first-visit/hooks/useStartChoice.ts
 * @description State and writes of the start screen (Epic 52 / Story 52-2).
 *
 * The choice is preset to the saved focus and the learner may change it. Continue saves the focus, then the goal
 * decision, then opens the listening practice (or returns to the page that linked here via `location.state.from`).
 * A failed save keeps the choice and sets `saveFailed`. Skip records the skip and opens Today; a failed skip write
 * still opens Today. Services only: this hook never calls `apiClient`.
 */
import { useCallback, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { putFocus, useFocus } from "features/focus";
import { submitGoalDecision } from "features/goal-router";
import { auth_page, dashboard_page, start_page, start_tone } from "shared/constants";
import { putFirstRunSkip } from "../services/firstRunService";
import {
  START_CHOICE_ANSWERS,
  START_CHOICE_FOCUS,
  choiceForFocus,
  type StartChoice,
} from "../constants";

type PendingAction = "continue" | "skip" | null;

/** Same-origin relative path from `location.state.from`; never the start screen, the auth pages or another host. */
function resolveReturnPath(state: unknown): string | null {
  const candidate = (state as { from?: unknown } | null)?.from;
  if (
    typeof candidate === "string" &&
    candidate.startsWith("/") &&
    !candidate.startsWith("//") &&
    !candidate.startsWith(auth_page) &&
    !candidate.startsWith(start_page)
  ) {
    return candidate;
  }
  return null;
}

export interface UseStartChoiceResult {
  choice: StartChoice;
  /** The saved focus has loaded, so the choice is final enough to save. */
  ready: boolean;
  pending: PendingAction;
  saveFailed: boolean;
  setChoice: (next: StartChoice) => void;
  handleContinue: () => Promise<void>;
  handleSkip: () => Promise<void>;
}

export function useStartChoice(): UseStartChoiceResult {
  const navigate = useNavigate();
  const location = useLocation();
  const { focus, isLoading: focusLoading } = useFocus(false);
  const [picked, setPicked] = useState<StartChoice | null>(null);
  const [pending, setPending] = useState<PendingAction>(null);
  const [saveFailed, setSaveFailed] = useState(false);

  const choice = picked ?? choiceForFocus(focus);
  const ready = !focusLoading;
  const returnTo = resolveReturnPath(location.state);

  const handleContinue = useCallback(async () => {
    if (pending !== null || !ready) return;
    setPending("continue");
    setSaveFailed(false);
    try {
      await putFocus(START_CHOICE_FOCUS[choice]);
      await submitGoalDecision(START_CHOICE_ANSWERS[choice]);
      navigate(returnTo ?? start_tone);
    } catch {
      setSaveFailed(true);
    } finally {
      setPending(null);
    }
  }, [choice, navigate, pending, ready, returnTo]);

  const handleSkip = useCallback(async () => {
    if (pending !== null) return;
    setPending("skip");
    try {
      await putFirstRunSkip("start", true);
    } catch {
      // A failed skip write still opens Today (the story's rule), so the failure is not shown here.
    }
    navigate(dashboard_page);
  }, [navigate, pending]);

  return {
    choice,
    ready,
    pending,
    saveFailed,
    setChoice: setPicked,
    handleContinue,
    handleSkip,
  };
}
