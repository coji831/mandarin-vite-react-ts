/**
 * @file pages/learn/exam-prep/ExamResultsPage.tsx
 * @description Route container for `/learn/exam-prep/results` (Epic 46 Story 46-7; `reports` archetype, Browse).
 * PageShell (reports measure) -> PageHeader (the one primary "Take another mock") -> PageStack -> the results view.
 * Without a scored mock in the session the page shows an empty state that leads back to the picker.
 */
import { Button, Empty } from "@coji831/spine-react";
import { useNavigate } from "react-router-dom";
import { ExamResultsView, useExamResults, useExamSessionStore } from "features/exam-prep";
import { PageHeader, PageShell, PageStack } from "shared/components";
import { learn_exam_prep, login_page } from "shared/constants";

export function ExamResultsPage() {
  const navigate = useNavigate();
  const results = useExamResults();
  const reset = useExamSessionStore((s) => s.reset);

  const takeAnother = () => {
    reset();
    navigate(learn_exam_prep);
  };

  return (
    <PageShell archetype="reports">
      <PageStack>
        <PageHeader title="Exam results" description="Your score, prediction and history.">
          <Button variant="primary" onClick={takeAnother}>
            Take another mock
          </Button>
        </PageHeader>
        {results.score ? (
          <ExamResultsView
            score={results.score}
            isGuest={results.isGuest}
            offline={results.offline}
            history={results.history}
            historyStatus={results.historyStatus}
            prediction={results.prediction}
            predictionStatus={results.predictionStatus}
            onRetry={results.retry}
            onSignIn={() => navigate(login_page)}
          />
        ) : (
          <Empty
            title="No results yet"
            description="Finish a mock to see your score here."
            action={
              <Button variant="secondary" onClick={() => navigate(learn_exam_prep)}>
                Choose a part
              </Button>
            }
          />
        )}
      </PageStack>
    </PageShell>
  );
}
