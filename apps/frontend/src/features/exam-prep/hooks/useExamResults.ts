/**
 * @file features/exam-prep/hooks/useExamResults.ts
 * @description Results state (Epic 46 / Story 46-7). The scored result comes from the session store.
 *   - Signed-in learner: loads the attempt history (`GET attempts`) and the prediction (`POST predictions`, server
 *     reads the stored attempts).
 *   - Guest: no history call. The prediction is sent the session-local attempts; the score is session-only and the
 *     page shows a sign-in prompt.
 *   - Offline: no request is sent and `offline` is true; the session score still shows.
 * `retry` reloads both blocks after an error.
 */
import { useCallback, useEffect, useState } from "react";
import { useAuth } from "features/auth";
import { useOnlineStatus } from "features/audio-first";
import { fetchAttempts, fetchPrediction } from "../services";
import { useExamSessionStore } from "../stores";
import type { ExamAttempt, ExamLoadStatus, MockScore, ScorePrediction } from "../types";

export interface UseExamResultsResult {
  score: MockScore | null;
  isGuest: boolean;
  offline: boolean;
  history: ExamAttempt[];
  historyStatus: ExamLoadStatus;
  prediction: ScorePrediction | null;
  predictionStatus: ExamLoadStatus;
  retry: () => void;
}

export function useExamResults(): UseExamResultsResult {
  const { isAuthenticated } = useAuth();
  const online = useOnlineStatus();
  const score = useExamSessionStore((s) => s.score);
  const guestAttempts = useExamSessionStore((s) => s.guestAttempts);
  const [history, setHistory] = useState<ExamAttempt[]>([]);
  const [historyStatus, setHistoryStatus] = useState<ExamLoadStatus>("loading");
  const [prediction, setPrediction] = useState<ScorePrediction | null>(null);
  const [predictionStatus, setPredictionStatus] = useState<ExamLoadStatus>("loading");
  const [attempt, setAttempt] = useState(0);

  const level = score?.level ?? null;
  const hasScore = score !== null;

  useEffect(() => {
    if (!hasScore || level === null || !online) return;
    let cancelled = false;
    setPredictionStatus("loading");
    fetchPrediction(level, isAuthenticated ? undefined : guestAttempts)
      .then((data) => {
        if (cancelled) return;
        setPrediction(data);
        setPredictionStatus("ready");
      })
      .catch(() => {
        if (!cancelled) setPredictionStatus("error");
      });
    if (isAuthenticated) {
      setHistoryStatus("loading");
      fetchAttempts()
        .then((rows) => {
          if (cancelled) return;
          setHistory(rows);
          setHistoryStatus("ready");
        })
        .catch(() => {
          if (!cancelled) setHistoryStatus("error");
        });
    }
    return () => {
      cancelled = true;
    };
  }, [hasScore, level, online, isAuthenticated, guestAttempts, attempt]);

  const retry = useCallback(() => setAttempt((n) => n + 1), []);

  return {
    score,
    isGuest: !isAuthenticated,
    offline: !online,
    history,
    historyStatus,
    prediction,
    predictionStatus,
    retry,
  };
}
