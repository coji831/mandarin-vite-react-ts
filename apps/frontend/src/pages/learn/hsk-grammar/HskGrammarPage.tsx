/**
 * @file pages/learn/hsk-grammar/HskGrammarPage.tsx
 * @description Route container for `/hsk/grammar` (Epic 55 / Story 55-10; `list` archetype). Grammar patterns by HSK
 *   level, levels 1 and 2. The level starts from the HSK goal (the server for a signed-in learner, the device for a
 *   guest; HSK 1 when none is set) and the learner may pick the other level. Each row opens the grammar hub, the same
 *   detail view the library grammar page uses. Composes PageShell -> PageHeader -> PageStack; the data comes from
 *   `useGrammarByLevel`.
 */
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import type { HskGoalLevel } from "@mandarin/shared-types";
import { Button, PageHeader, PageShell, PageStack } from "shared/components";
import { hsk_page } from "shared/constants";
import { openHub } from "shared/hub-entry";
import { useAuth } from "features/auth";
import { DEFAULT_HSK_LEVEL, useHskGoal } from "features/hsk";
import { HskGrammarView, useGrammarByLevel, type GrammarPatternData } from "features/grammar";

export function HskGrammarPage() {
  const navigate = useNavigate();
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const signedIn = isAuthenticated && !authLoading;
  const goal = useHskGoal(signedIn);
  const [picked, setPicked] = useState<HskGoalLevel | null>(null);
  const level: HskGoalLevel = picked ?? goal.level ?? DEFAULT_HSK_LEVEL;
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
        <Button variant="secondary" onClick={() => navigate(hsk_page)}>
          Back
        </Button>
        <PageHeader title={`HSK ${level} grammar`} />
        <HskGrammarView
          level={level}
          status={grammar.status}
          patterns={grammar.patterns}
          onLevelChange={setPicked}
          onRetry={grammar.retry}
          onPatternClick={handlePatternClick}
        />
      </PageStack>
    </PageShell>
  );
}
