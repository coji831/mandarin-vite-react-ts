/**
 * @file features/quick-test/components/QuickTestIntroView.tsx
 * @description Presentational quick test intro (Epic 55 / Story 55-14; `quick-intro` frame, Focus `detail`). Copy:
 * "10 questions, about 3 minutes. It only marks words you already know." Begin starts the test; Close returns to HSK
 * (the page owns the navigation). States: loading (Begin disabled), ready, error (Alert with a retry), offline (Alert).
 */
import { useEffect, useRef } from "react";
import { Alert, Button, Stack } from "@coji831/spine-react";
import { QUICK_TEST_INTRO_COPY, QUICK_TEST_LOAD_ERROR, QUICK_TEST_OFFLINE } from "../constants";
import type { QuickTestIntroStatus } from "../hooks";

export interface QuickTestIntroViewProps {
  status: QuickTestIntroStatus;
  onBegin: () => void;
  onRetry: () => void;
}

export function QuickTestIntroView({ status, onBegin, onRetry }: QuickTestIntroViewProps) {
  const errorRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (status === "error") errorRef.current?.focus();
  }, [status]);

  const ready = status === "ready";

  return (
    <Stack gap="md">
      {status === "error" ? (
        <div ref={errorRef} tabIndex={-1}>
          <Alert
            tone="error"
            title={QUICK_TEST_LOAD_ERROR}
            action={{ label: "Try again", onClick: onRetry }}
          />
        </div>
      ) : null}
      {status === "offline" ? <Alert tone="warn" title={QUICK_TEST_OFFLINE} /> : null}

      <p className="m-0">{QUICK_TEST_INTRO_COPY}</p>

      <Stack direction="row" gap="sm" justify="end" wrap>
        <Button
          variant="primary"
          onClick={onBegin}
          disabled={!ready}
          loading={status === "loading"}
        >
          Begin
        </Button>
      </Stack>
    </Stack>
  );
}
