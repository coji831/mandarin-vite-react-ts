/**
 * @file features/exam-prep/components/ExamPartPicker.tsx
 * @description Presentational part picker body (Epic 46 / Story 46-7; `list` archetype). A Card per authored part
 * (level Badge, open action), plus the loading Skeleton, empty Empty, error Alert with retry and offline Alert warn.
 * Props only: no fetch, no store. The page owns the single primary "Start mock" Button in the PageHeader. No list
 * toolbar (owner recommendation 4): two parts need no search or filter.
 */
import { useEffect, useRef } from "react";
import { Alert, Card, Empty, Skeleton, Stack } from "@coji831/spine-react";
import { PageGrid } from "shared/components";
import {
  EXAM_ERROR_MESSAGE,
  EXAM_OFFLINE_MESSAGE,
  EXAM_PART_DESCRIPTION,
  EXAM_PART_LABEL,
} from "../constants";
import type { ExamPart, ExamPickerStatus } from "../types";

export interface ExamPartPickerProps {
  status: ExamPickerStatus;
  parts: readonly ExamPart[];
  level: number;
  /** Opens one part: starts a mock for it. */
  onOpen: (part: ExamPart) => void;
  /** Repeats the failed start. */
  onRetry: () => void;
}

export function ExamPartPicker({ status, parts, level, onOpen, onRetry }: ExamPartPickerProps) {
  const errorRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (status === "error") errorRef.current?.focus();
  }, [status]);

  const busy = status === "loading";

  return (
    <Stack gap="md">
      {status === "error" ? (
        <div ref={errorRef} tabIndex={-1}>
          <Alert
            tone="error"
            title={EXAM_ERROR_MESSAGE}
            action={{ label: "Try again", onClick: onRetry }}
          />
        </div>
      ) : null}
      {status === "offline" ? <Alert tone="warn" title={EXAM_OFFLINE_MESSAGE} /> : null}

      {busy ? (
        <div role="status" aria-label="Preparing your mock">
          <Skeleton variant="card" count={parts.length} hidden />
          <span className="sr-only">Preparing your mock.</span>
        </div>
      ) : parts.length === 0 || status === "empty" ? (
        <Empty
          title="No mock exams yet"
          description="This part has no authored items yet. Check back soon."
        />
      ) : (
        <PageGrid columns={2} aria-label="Exam parts">
          {parts.map((part) => (
            <div role="listitem" key={part} className="flex min-w-0">
              <Card
                title={EXAM_PART_LABEL[part]}
                supportingText={EXAM_PART_DESCRIPTION[part]}
                badge={`HSK ${level}`}
                onClick={() => onOpen(part)}
              />
            </div>
          ))}
        </PageGrid>
      )}
    </Stack>
  );
}
