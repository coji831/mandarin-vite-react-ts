/**
 * @file pages/learn/hsk/HskPage.tsx
 * @description Route container for `/hsk` (Epic 55 / Story 55-8; `list` archetype). Replaces `ExamPrepPage`; the old
 *   `/learn/exam-prep` address already redirects here. Composes PageShell -> PageHeader -> PageStack; the state and data
 *   come from `useHskPage`.
 */
import { PageHeader, PageShell, PageStack } from "shared/components";
import { useAudioFirstTrack } from "features/audio-first";
import { HskPageView, useHskPage } from "features/hsk";

export function HskPage() {
  const { view, level, setLevel, saveStatus, retrySave, summary, totals, backToLevel, reload } =
    useHskPage();
  const { isFastCasual } = useAudioFirstTrack();

  return (
    <PageShell archetype="list" aria-busy={view === "loading"}>
      <PageStack>
        <PageHeader title="HSK" />
        <HskPageView
          view={view}
          level={level}
          onLevelChange={setLevel}
          summary={summary}
          totals={totals}
          onBackToLevel={backToLevel}
          isFastCasual={isFastCasual}
          onRetry={reload}
          saveFailed={saveStatus === "failed"}
          onRetrySave={retrySave}
        />
      </PageStack>
    </PageShell>
  );
}
