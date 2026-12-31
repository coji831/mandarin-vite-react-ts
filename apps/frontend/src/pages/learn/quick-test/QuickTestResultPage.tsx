/**
 * @file pages/learn/quick-test/QuickTestResultPage.tsx
 * @description Route container for `/hsk/quick-test/result` (Epic 55 Story 55-14; `detail` archetype, Focus). A
 * signed-in learner sees "N of 10" and the marked-word count, with a link to Progress for the undo. A guest is asked to
 * sign in. With no completed test in this session, it returns to the intro.
 */
import { Navigate, useNavigate } from "react-router-dom";
import { Button } from "@coji831/spine-react";
import { PageHeader, PageShell, PageStack } from "shared/components";
import { hsk_page, login_page, quick_test_intro } from "shared/constants";
import { QuickTestResultView, useQuickTestResult } from "features/quick-test";

export function QuickTestResultPage() {
  const navigate = useNavigate();
  const { isAuthenticated, result, hasTest } = useQuickTestResult();

  if (!hasTest) return <Navigate to={quick_test_intro} replace />;

  const title = result ? `${result.markedWordIds.length} of ${result.total}` : "Quick test result";
  return (
    <PageShell archetype="detail">
      <PageStack>
        <PageHeader title={title}>
          <Button variant="secondary" onClick={() => navigate(hsk_page)}>
            Close
          </Button>
        </PageHeader>
        <QuickTestResultView
          isAuthenticated={isAuthenticated}
          result={result}
          onBackToHsk={() => navigate(hsk_page)}
          onSignIn={() => navigate(login_page)}
        />
      </PageStack>
    </PageShell>
  );
}
