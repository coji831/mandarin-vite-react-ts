/**
 * @file pages/learn/speaking/SpeakingPage.tsx
 * @description Route container for `/speak` (Epic 56 Story 56-4; `overview` archetype). Composes PageShell ->
 *   PageHeader -> PageStack around the speaking hub. The title is on screen in every state; the hub mounts once the
 *   sign-in state is known.
 *
 * No guard, no redirect: every Learn route renders for every visitor (A25). A guest's minutes stay on the device.
 */
import { Skeleton } from "@coji831/spine-react";
import { useAuth } from "features/auth";
import { SPEAK_TITLE, SpeakHub } from "features/speaking-guardrail";
import { PageHeader, PageShell, PageStack } from "shared/components";

export function SpeakingPage() {
  const { isAuthenticated, isLoading, user } = useAuth();

  return (
    <PageShell archetype="overview" aria-busy={isLoading}>
      <PageStack>
        <PageHeader title={SPEAK_TITLE} />
        {isLoading ? (
          <Skeleton variant="card" />
        ) : (
          <SpeakHub isGuest={!isAuthenticated} userId={user?.id ?? null} />
        )}
      </PageStack>
    </PageShell>
  );
}
