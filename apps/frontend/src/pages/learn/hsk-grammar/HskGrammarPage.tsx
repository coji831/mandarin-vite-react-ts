/**
 * @file pages/learn/hsk-grammar/HskGrammarPage.tsx
 * @description Route container for `/hsk/grammar` (Epic 55 / Story 55-10; `list` archetype). Grammar patterns by HSK
 *   level, levels 1 and 2. The level starts from the HSK goal (the server for a signed-in learner, the device for a
 *   guest; HSK 1 when none is set) and the learner may pick the other level. Each row opens the grammar hub, the same
 *   detail view the library grammar page uses. Composes PageShell -> PageHeader -> PageStack; the data comes from
 *   `useGrammarByLevel`.
 */
import { useNavigate } from "react-router-dom";
import { PageHeader, PageShell, PageStack, TitleWithBack } from "shared/components";
import { hsk_page } from "shared/constants";
import { useHideMenu } from "shared/hooks";
import { openHub } from "shared/hub-entry";
import { useAuth } from "features/auth";
import {
  HskGrammarView,
  useGrammarByLevel,
  useHskGrammarLevel,
  type GrammarPatternData,
} from "features/grammar";

export function HskGrammarPage() {
  // The title row holds Back, so the shell draws no Menu beside it.
  useHideMenu();
  const navigate = useNavigate();
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const signedIn = isAuthenticated && !authLoading;
  const { level, pickLevel } = useHskGrammarLevel(signedIn);
  const grammar = useGrammarByLevel(level);

  const handlePatternClick = (pattern: GrammarPatternData) => {
    openHub({
      entityType: "grammar",
      entityId: pattern.id,
      label: pattern.name,
    });
  };

  return (
    <PageShell archetype="list">
      <PageStack>
        <TitleWithBack onBack={() => navigate(hsk_page)}>
          <PageHeader title={`HSK ${level} grammar`} />
        </TitleWithBack>
        <HskGrammarView
          level={level}
          status={grammar.status}
          patterns={grammar.patterns}
          onLevelChange={pickLevel}
          onRetry={grammar.retry}
          onPatternClick={handlePatternClick}
        />
      </PageStack>
    </PageShell>
  );
}
