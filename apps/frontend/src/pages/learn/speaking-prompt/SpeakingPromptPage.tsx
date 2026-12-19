/**
 * @file pages/learn/speaking-prompt/SpeakingPromptPage.tsx
 * @description Thin route container for `/learn/speaking-prompt` (Epic 37 Story
 * 37-6; `detail` archetype, Focus). It only resolves guest versus signed-in and
 * delegates to the feature surface. Unguarded: a guest runs the timer and logs
 * on this device only. `/learn/speaking` is untouched.
 */
import { useAuth } from "features/auth";
import { SpeakingPromptSurface } from "features/speaking-guardrail";
import { LoadingScreen, PageShell } from "shared/components";

export function SpeakingPromptPage() {
  const { isAuthenticated, isLoading, user } = useAuth();
  if (isLoading) {
    return (
      <PageShell archetype="detail">
        <LoadingScreen message="Loading" />
      </PageShell>
    );
  }
  return <SpeakingPromptSurface isGuest={!isAuthenticated} userId={user?.id ?? null} />;
}
