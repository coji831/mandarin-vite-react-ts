/**
 * Past mock exams and quizzes (Epic 53 / Story 53-4).
 *
 * Route guard, in order: auth resolving -> loading; an ended sign-in -> expired (the app banner also shows); a guest
 * -> redirected to `/progress` (never the expired frame). Then the reads: offline -> error with no rows; loading;
 * failed -> error (no partial list); nothing taken -> empty; otherwise the rows, newest first.
 */
import { Navigate } from "react-router-dom";
import { PageShell, PageStack } from "shared/components";
import { progress_page } from "shared/constants";
import { useAuth } from "features/auth";
import { useOnlineStatus } from "features/audio-first";
import { useHideMenu } from "shared/hooks";
import {
  ExamsEmptyView,
  ExamsErrorView,
  ExamsExpiredView,
  ExamsListView,
  ExamsLoadingView,
  ExamsTitleRow,
  useStudyHistory,
} from "features/progress";

export { ProgressExamsPage };

function ProgressExamsPage() {
  useHideMenu();
  const { isAuthenticated, isLoading: authLoading, sessionExpired } = useAuth();
  const online = useOnlineStatus();
  const history = useStudyHistory(isAuthenticated && !authLoading && online);
  const now = new Date();

  if (!authLoading && !sessionExpired && !isAuthenticated) {
    return <Navigate to={progress_page} replace />;
  }

  let body: React.ReactNode;
  if (authLoading) {
    body = <ExamsLoadingView />;
  } else if (sessionExpired) {
    body = <ExamsExpiredView />;
  } else if (!online) {
    body = <ExamsErrorView offline onRetry={history.reload} />;
  } else if (history.status === "loading") {
    body = <ExamsLoadingView />;
  } else if (history.status === "failed") {
    body = <ExamsErrorView offline={false} onRetry={history.reload} />;
  } else if (history.exams.length === 0 && history.quizzes.length === 0) {
    body = <ExamsEmptyView />;
  } else {
    body = <ExamsListView exams={history.exams} quizzes={history.quizzes} now={now} />;
  }

  return (
    <PageShell archetype="settings">
      <PageStack size="default">
        <ExamsTitleRow />
        {body}
      </PageStack>
    </PageShell>
  );
}
