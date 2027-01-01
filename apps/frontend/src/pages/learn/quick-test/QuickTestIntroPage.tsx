/**
 * @file pages/learn/quick-test/QuickTestIntroPage.tsx
 * @description Route container for `/hsk/quick-test` (Epic 55 Story 55-14; `detail` archetype, Focus). Loads the ten
 * questions for the intro; Begin goes to the first step. Guests may read the intro and the questions; the result
 * asks them to sign in. Close returns to HSK.
 */
import { useNavigate } from "react-router-dom";
import { PageHeader, PageShell, PageStack, TitleWithBack } from "shared/components";
import { hsk_page, quick_test_question } from "shared/constants";
import { QuickTestIntroView, useQuickTestIntro } from "features/quick-test";

export function QuickTestIntroPage() {
  const navigate = useNavigate();
  const intro = useQuickTestIntro();

  return (
    <PageShell archetype="detail">
      <PageStack>
        <TitleWithBack backLabel="Close" onBack={() => navigate(hsk_page)}>
          <PageHeader title="Quick test" />
        </TitleWithBack>
        <QuickTestIntroView
          status={intro.status}
          onBegin={() => navigate(quick_test_question)}
          onRetry={intro.retry}
        />
      </PageStack>
    </PageShell>
  );
}
