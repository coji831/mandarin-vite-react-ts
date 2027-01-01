/**
 * Progress page (Epic 53 / Story 53-3).
 *
 * Decides the frame in this order: auth resolving -> loading; an ended sign-in -> expired (the app banner also shows);
 * a guest -> the invite; the summary loading -> loading; offline or a failed read -> error with no numbers; no study
 * yet -> empty; otherwise the counts. A count is never drawn from a read that failed.
 */
import { PageHeader, PageShell, PageStack } from "shared/components";
import { useAuth } from "features/auth";
import { useOnlineStatus } from "features/audio-first";
import {
  ProgressEmptyView,
  ProgressErrorView,
  ProgressExpiredView,
  ProgressGuestView,
  ProgressLoadingView,
  ProgressSummaryView,
  useProgressSummary,
} from "features/progress";
import { QuickTestUndoNotice, useQuickTestUndo } from "features/quick-test";

export { ProgressPage };

function ProgressPage() {
  const { isAuthenticated, isLoading: authLoading, sessionExpired } = useAuth();
  const online = useOnlineStatus();
  const summary = useProgressSummary(isAuthenticated && !authLoading && online);

  const quickTest = useQuickTestUndo(isAuthenticated && !authLoading && online, summary.reload);

  let body: React.ReactNode;
  if (authLoading) {
    body = <ProgressLoadingView />;
  } else if (sessionExpired) {
    body = <ProgressExpiredView />;
  } else if (!isAuthenticated) {
    body = <ProgressGuestView />;
  } else if (!online) {
    body = <ProgressErrorView offline onRetry={summary.reload} />;
  } else if (summary.status === "loading") {
    body = <ProgressLoadingView />;
  } else if (summary.status === "failed" || summary.summary === null) {
    body = <ProgressErrorView offline={false} onRetry={summary.reload} />;
  } else if (!summary.summary.hasActivity) {
    body = <ProgressEmptyView />;
  } else {
    body = <ProgressSummaryView summary={summary.summary} />;
  }

  return (
    <PageShell archetype="settings">
      <PageStack size="default">
        <PageHeader title="Progress" />
        {body}
        {isAuthenticated && !sessionExpired && (
          <QuickTestUndoNotice
            count={quickTest.count}
            status={quickTest.status}
            onUndo={() => void quickTest.undo()}
          />
        )}
      </PageStack>
    </PageShell>
  );
}
