/**
 * @file pages/learn/exam-prep/ExamPrepPage.tsx
 * @description Route container for `/learn/exam-prep` (Epic 46 Story 46-7; `list` archetype, Browse). Composes
 * PageShell (list measure) -> PageHeader (the one primary "Start mock") -> PageStack -> the part picker. State lives
 * in `useExamPicker`; starting a mock navigates to the timed mock.
 */
import { Button } from "@coji831/spine-react";
import { useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { ExamPartPicker, useExamPicker } from "features/exam-prep";
import { PageHeader, PageShell, PageStack } from "shared/components";
import { learn_exam_prep_mock } from "shared/constants";

export function ExamPrepPage() {
  const navigate = useNavigate();
  const onStarted = useCallback(() => navigate(learn_exam_prep_mock), [navigate]);
  const picker = useExamPicker(onStarted);
  const busy = picker.status === "loading";
  const defaultPart = picker.lastPart ?? picker.parts[0];

  return (
    <PageShell archetype="list" aria-busy={busy}>
      <PageStack>
        <PageHeader
          title="Exam prep"
          description="Pick a part, take a timed mock and see your score and prediction."
        >
          <Button
            variant="primary"
            loading={busy}
            disabled={busy || picker.status === "offline" || !defaultPart}
            onClick={() => defaultPart && picker.start(defaultPart)}
          >
            Start mock
          </Button>
        </PageHeader>
        <ExamPartPicker
          status={picker.status}
          parts={picker.parts}
          level={picker.level}
          onOpen={picker.start}
          onRetry={() => defaultPart && picker.start(defaultPart)}
        />
      </PageStack>
    </PageShell>
  );
}
