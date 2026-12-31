/**
 * @file pages/learn/exam-prep/ExamResultsPage.tsx
 * @description Route container for `/test/results` and `/test/results/:sittingId` (Epic 46 Story 46-7; Epic 55 /
 * Story 55-13; `reports` archetype). PageShell (reports measure) -> PageHeader -> PageStack -> the results view.
 * Without a scored mock in the session, and with no sitting id, the page shows the empty state with a link to the mock.
 * "Study the misses" opens the daily session; "Skip words I got right" and "Back to HSK" open the HSK page.
 */
import { Empty, TextLink } from "@coji831/spine-react";
import { useNavigate, useParams } from "react-router-dom";
import { ExamResultsView, useExamResults } from "features/exam-prep";
import { PageHeader, PageShell, PageStack } from "shared/components";
import { hsk_page, login_page, session_page, test_mock } from "shared/constants";

export function ExamResultsPage() {
  const navigate = useNavigate();
  const { sittingId } = useParams<{ sittingId: string }>();
  const results = useExamResults(sittingId);
  const showView = results.results !== null || results.status !== "ready";

  return (
    <PageShell archetype="reports">
      <PageStack>
        <PageHeader
          title="Mock results"
          description="Your score by part and the topics you missed."
        />
        {showView ? (
          <ExamResultsView
            results={results.results}
            status={results.status}
            isGuest={results.isGuest}
            offline={results.offline}
            onRetry={results.retry}
            onStudy={() => navigate(session_page)}
            onBackToHsk={() => navigate(hsk_page)}
            onSignIn={() => navigate(login_page)}
          />
        ) : (
          <Empty
            title="No results yet"
            description="Finish a mock to see your score here."
            action={<TextLink onClick={() => navigate(test_mock)}>Take a mock</TextLink>}
          />
        )}
      </PageStack>
    </PageShell>
  );
}
