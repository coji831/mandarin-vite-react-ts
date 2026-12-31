/**
 * @file features/exam-prep/hooks/useExamIntro.ts
 * @description Mock-intro state machine (Epic 55 / Story 55-12). `begin()` sends `POST mocks/start` for the whole mock
 * through the service (never `apiClient`):
 *   - browser offline -> `offline`, no request sent;
 *   - in flight -> `loading`;
 *   - success -> the mock goes into the session store and `onStarted` runs (the page navigates to the question);
 *   - 404 (no authored items) -> `empty`;
 *   - any other failure -> `error`, retried by calling `begin` again.
 */
import { useCallback, useState } from "react";
import { useOnlineStatus } from "features/audio-first";
import { EXAM_MOCK_LEVEL } from "../constants";
import { isNotFound, startMock } from "../services";
import { useExamSessionStore } from "../stores";
import type { ExamStartStatus } from "../types";

export interface UseExamIntroResult {
  status: ExamStartStatus;
  level: number;
  begin: () => void;
}

export function useExamIntro(onStarted: () => void): UseExamIntroResult {
  const online = useOnlineStatus();
  const begin = useExamSessionStore((s) => s.begin);
  const [status, setStatus] = useState<ExamStartStatus>("idle");

  const start = useCallback(async () => {
    if (!online) {
      setStatus("offline");
      return;
    }
    setStatus("loading");
    try {
      const mock = await startMock(EXAM_MOCK_LEVEL);
      if (mock.items.length === 0) {
        setStatus("empty");
        return;
      }
      begin(mock, Date.now());
      setStatus("idle");
      onStarted();
    } catch (error) {
      setStatus(isNotFound(error) ? "empty" : "error");
    }
  }, [online, begin, onStarted]);

  const shownStatus: ExamStartStatus = !online && status !== "loading" ? "offline" : status;

  return { status: shownStatus, level: EXAM_MOCK_LEVEL, begin: () => void start() };
}
