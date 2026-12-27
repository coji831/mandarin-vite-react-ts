/**
 * @file pages/learn/made-for-you/MadeForYouPage.tsx
 * @description Route container for `/read/made-for-you` (Epic 44 Story 44-07; `detail` archetype, Focus).
 * Composes PageShell (detail measure) -> PageHeader (no CTA) -> PageStack -> PageGrid with ONE task Card, then the
 * Made-for-You panel, which holds the single primary Button. The lesson state lives in `useMadeForYou`.
 */
import { Card } from "@coji831/spine-react";
import { useNavigate } from "react-router-dom";
import { MadeForYouPanel, useMadeForYou } from "features/made-for-you";
import { PageGrid, PageHeader, PageShell, PageStack } from "shared/components";
import { library_foundations } from "shared/constants";

export function MadeForYouPage() {
  const navigate = useNavigate();
  const lesson = useMadeForYou();

  return (
    <PageShell archetype="detail">
      <PageStack>
        <PageHeader
          title="Made for you"
          description="Build one short lesson from the words and grammar you have studied."
        />
        <PageGrid columns={1}>
          <div role="listitem">
            <Card
              title="Your lesson task"
              supportingText="The lesson is built only from items you have studied, and each build is checked before you see it."
            />
          </div>
        </PageGrid>
        <MadeForYouPanel
          status={lesson.status}
          items={lesson.items}
          guestNotice={lesson.guestNotice}
          submitDisabled={lesson.submitDisabled}
          submitReason={lesson.submitReason}
          onBuild={lesson.build}
          onStudy={() => navigate(library_foundations)}
        />
      </PageStack>
    </PageShell>
  );
}
