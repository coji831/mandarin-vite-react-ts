/**
 * @file pages/learn/speaking-prompt/SpeakingPromptPage.tsx
 * @description Route container for `/speak/prompt` (Epic 56 Story 56-5; `detail` archetype, Focus): Close beside the
 *   prompt's title, then the prompt screen once the sign-in state is known. Unguarded: a guest's minutes stay on the
 *   device and no word is marked. From the saved card it opens the prompt that card shows, not the next one.
 */
import { useNavigate } from "react-router-dom";
import { Skeleton } from "@coji831/spine-react";
import { useAuth } from "features/auth";
import {
  CLOSE_LABEL,
  SpeakPrompt,
  useCurrentPrompt,
  useSpeakArrival,
} from "features/speaking-guardrail";
import { PageHeader, PageShell, PageStack, TitleWithBack } from "shared/components";
import { speak_page } from "shared/constants";

export function SpeakingPromptPage() {
  const navigate = useNavigate();
  const { isAuthenticated, isLoading, user } = useAuth();
  const arrived = useSpeakArrival();
  const { prompt, markDone } = useCurrentPrompt(arrived?.redoPromptId);

  return (
    <PageShell archetype="detail" className="speak-prompt flex-col" aria-busy={isLoading}>
      <PageStack>
        <TitleWithBack backLabel={CLOSE_LABEL} onBack={() => navigate(speak_page)}>
          <PageHeader title={prompt.title} />
        </TitleWithBack>
        {isLoading ? (
          <Skeleton variant="card" />
        ) : (
          <SpeakPrompt
            prompt={prompt}
            onDone={markDone}
            isGuest={!isAuthenticated}
            userId={user?.id ?? null}
          />
        )}
      </PageStack>
    </PageShell>
  );
}
