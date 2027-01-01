/**
 * @file hooks/useHubActions.ts
 * @description Save-to-review and mark-learned state for HubActions: loading and success
 * transitions, the error message, and retry of the failed action. Calls go through useReview.
 * Story 18.5: Character Detail Hub (Phase 1 Minimal)
 */

import { useState } from "react";
import { useReview } from "shared/hooks";

export type FailedAction = "save" | "mark" | null;

export interface UseHubActionsResult {
  isSaving: boolean;
  saved: boolean;
  isMarking: boolean;
  marked: boolean;
  error: string | null;
  handleSaveToReview: () => Promise<void>;
  handleMarkLearned: () => Promise<void>;
  handleRetry: () => void;
}

export function useHubActions(character: string): UseHubActionsResult {
  const { saveToReview, markLearned } = useReview();
  const [isSaving, setIsSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [isMarking, setIsMarking] = useState(false);
  const [marked, setMarked] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [failedAction, setFailedAction] = useState<FailedAction>(null);

  const handleSaveToReview = async () => {
    if (saved || isSaving) return;
    setError(null);
    setFailedAction(null);
    setIsSaving(true);
    try {
      await saveToReview(character);
      setSaved(true);
    } catch {
      setError("Failed to save. Please try again.");
      setFailedAction("save");
    } finally {
      setIsSaving(false);
    }
  };

  const handleMarkLearned = async () => {
    if (marked || isMarking) return;
    setError(null);
    setFailedAction(null);
    setIsMarking(true);
    try {
      await markLearned(character);
      setMarked(true);
    } catch {
      setError("Failed to mark as learned. Please try again.");
      setFailedAction("mark");
    } finally {
      setIsMarking(false);
    }
  };

  const handleRetry = () => {
    if (!failedAction) return;
    setError(null);
    setFailedAction(null);
    if (failedAction === "save") {
      handleSaveToReview();
    } else {
      handleMarkLearned();
    }
  };

  return {
    isSaving,
    saved,
    isMarking,
    marked,
    error,
    handleSaveToReview,
    handleMarkLearned,
    handleRetry,
  };
}
