/**
 * @file ReadListPage.tsx
 * @description The read list at `/read` (Epic 54 / Story 54-2): HSK level chips and the texts
 * at the chosen level. Composes PageShell -> PageHeader -> PageStack; the list itself is
 * ReadList, its data and choices are useReadList. Opening a text goes to `/read/:passageId`.
 *
 * Access: OPEN for every visitor. A guest sees titles only; a signed-in learner sees the
 * share of known words and whether a text is finished.
 */
import { useNavigate } from "react-router-dom";
import { PageHeader, PageShell, PageStack } from "shared/components";
import { read_page, read_typing } from "shared/constants";
import { ReadList, useReadList } from "../../../features/readers";
import { useAuth } from "../../../features/auth";

export function ReadListPage() {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const list = useReadList();

  return (
    <PageShell archetype="list">
      <PageStack size="default">
        <PageHeader title="Read" />
        <ReadList
          level={list.level}
          onLevelChange={list.setLevel}
          passages={list.passages}
          isGuest={!isAuthenticated}
          isLoading={list.isLoading}
          hasError={list.hasError}
          isEmpty={list.isEmpty}
          isOffline={typeof navigator !== "undefined" && navigator.onLine === false}
          onRetry={list.retry}
          onOpen={(passageId) => navigate(`${read_page}/${passageId}`)}
          onOpenTyping={() => navigate(read_typing)}
          onShowEasierLevel={list.showEasierLevel}
        />
      </PageStack>
    </PageShell>
  );
}
