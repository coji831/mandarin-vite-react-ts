/**
 * @file features/exam-prep/components/ExamIntroView.tsx
 * @description Presentational mock intro (Epic 55 / Story 55-12; `detail` archetype, Focus). The copy says the mock is
 * 40 questions, about 20 minutes, optional, and locks nothing. "Begin" starts the whole mock; "Not now" returns to HSK.
 * Props only: the start request lives in `useExamIntro`.
 *
 * States: idle, loading (Begin shows progress and is disabled), empty (no authored items), error (Alert with a retry
 * that repeats the start), offline (Alert warn; Begin is disabled).
 */
import { useEffect, useRef } from "react";
import { Alert, Button, Empty, Stack } from "@coji831/spine-react";
import { EXAM_ERROR_MESSAGE, EXAM_INTRO_COPY, EXAM_OFFLINE_MESSAGE } from "../constants";
import type { ExamStartStatus } from "../types";

export interface ExamIntroViewProps {
  status: ExamStartStatus;
  /** Starts the mock, and repeats a failed start. */
  onBegin: () => void;
  /** Leaves the intro for HSK without starting. */
  onNotNow: () => void;
}

export function ExamIntroView({ status, onBegin, onNotNow }: ExamIntroViewProps) {
  const errorRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (status === "error") errorRef.current?.focus();
  }, [status]);

  const busy = status === "loading";
  const blocked = busy || status === "offline";

  return (
    <Stack gap="md">
      {status === "error" ? (
        <div ref={errorRef} tabIndex={-1}>
          <Alert
            tone="error"
            title={EXAM_ERROR_MESSAGE}
            action={{ label: "Try again", onClick: onBegin }}
          />
        </div>
      ) : null}
      {status === "offline" ? <Alert tone="warn" title={EXAM_OFFLINE_MESSAGE} /> : null}
      {status === "empty" ? (
        <Empty
          title="No mock exam yet"
          description="This mock has no authored items yet. Check back soon."
        />
      ) : null}

      <p className="m-0">{EXAM_INTRO_COPY}</p>

      <Stack direction="row" gap="sm" justify="between" wrap>
        <Button variant="secondary" onClick={onNotNow}>
          Not now
        </Button>
        <Button variant="primary" onClick={onBegin} disabled={blocked} loading={busy}>
          Begin
        </Button>
      </Stack>
    </Stack>
  );
}
