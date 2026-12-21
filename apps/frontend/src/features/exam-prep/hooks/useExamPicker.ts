/**
 * @file features/exam-prep/hooks/useExamPicker.ts
 * @description Part-picker state machine (Epic 46 / Story 46-7). `start(part)` sends `POST mocks/start` through the
 * service (never `apiClient`):
 *   - browser offline -> `offline`, no request sent;
 *   - in flight -> `loading`;
 *   - success -> the mock goes into the session store and `onStarted` runs (the page navigates);
 *   - 404 (no authored items for the part) -> `empty`;
 *   - any other failure -> `error`, retried by calling `start` again.
 */
import { useCallback, useState } from "react";
import { useOnlineStatus } from "features/audio-first";
import { AUTHORED_EXAM_PARTS, EXAM_PICKER_LEVEL } from "../constants";
import { isNotFound, startMock } from "../services";
import { useExamSessionStore } from "../stores";
import type { ExamPart, ExamPickerStatus } from "../types";

export interface UseExamPickerResult {
  status: ExamPickerStatus;
  parts: readonly ExamPart[];
  level: number;
  /** The part last asked for, so the error retry repeats it. */
  lastPart: ExamPart | null;
  start: (part: ExamPart) => void;
}

export function useExamPicker(onStarted: () => void): UseExamPickerResult {
  const online = useOnlineStatus();
  const begin = useExamSessionStore((s) => s.begin);
  const [status, setStatus] = useState<ExamPickerStatus>("idle");
  const [lastPart, setLastPart] = useState<ExamPart | null>(null);

  const start = useCallback(
    async (part: ExamPart) => {
      setLastPart(part);
      if (!online) {
        setStatus("offline");
        return;
      }
      setStatus("loading");
      try {
        const mock = await startMock(EXAM_PICKER_LEVEL, part);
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
    },
    [online, begin, onStarted],
  );

  const shownStatus: ExamPickerStatus = !online && status !== "loading" ? "offline" : status;

  return {
    status: shownStatus,
    parts: AUTHORED_EXAM_PARTS,
    level: EXAM_PICKER_LEVEL,
    lastPart,
    start,
  };
}
