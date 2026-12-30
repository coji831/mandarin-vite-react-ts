/**
 * @file TypingPage.tsx
 * @description The Pinyin typing drill at `/read/typing` (Epic 54 / Story 54-5). Composes
 * PageShell -> PageHeader -> PageStack; the drill is TypingDrill, its state is useTypingDrill,
 * and the words come from the device's read level. "Back" and "Done" return to the read list.
 *
 * Access: OPEN for every visitor. Only reads go to the server; nothing typed is stored.
 */
import { useNavigate } from "react-router-dom";
import { PageHeader, PageShell, PageStack } from "shared/components";
import { read_page } from "shared/constants";
import { useHideMenu } from "shared/hooks";
import { TypingDrill, useReadLevelStore, useTypingDrill } from "../../../features/readers";

export function TypingPage() {
  useHideMenu();
  const navigate = useNavigate();
  const level = useReadLevelStore((s) => s.level);
  const drill = useTypingDrill(level);

  return (
    <PageShell archetype="detail">
      <PageStack size="default">
        <PageHeader title="Type the Pinyin" />
        <TypingDrill
          status={drill.status}
          current={drill.current}
          isLast={drill.isLast}
          typed={drill.typed}
          onTypedChange={drill.setTyped}
          revealed={drill.revealed}
          onToggleAnswer={drill.toggleAnswer}
          meaning={drill.meaning}
          onNext={drill.next}
          onRetry={drill.retry}
          onLeave={() => navigate(read_page)}
        />
      </PageStack>
    </PageShell>
  );
}
