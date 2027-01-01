/**
 * @file pages/learn/speaking/SpeakingPage.tsx
 * @description Route container for `/speak` (Epic 56 Story 56-4; `overview` archetype). Composes PageShell ->
 *   PageHeader -> PageStack around the speaking hub, or the later state after "Can't speak now" (56-5). The title is on screen in every state; the hub mounts once the
 *   sign-in state is known.
 *
 * No guard, no redirect: every Learn route renders for every visitor (A25). A guest's minutes stay on the device.
 */
import { useLocation } from "react-router-dom";
import { Skeleton } from "@coji831/spine-react";
import { useAuth } from "features/auth";
import {
  SPEAK_TITLE,
  SpeakHub,
  SpeakLaterView,
  type SpeakRouteState,
} from "features/speaking-guardrail";
import { PageHeader, PageShell, PageStack } from "shared/components";

export function SpeakingPage() {
  const { isAuthenticated, isLoading, user } = useAuth();
  // Set by the prompt screen: the later state, or the minutes just saved.
  const arrived = useLocation().state as SpeakRouteState | null;

  return (
    <PageShell archetype="overview" aria-busy={isLoading}>
      <PageStack>
        <PageHeader title={SPEAK_TITLE} />
        {arrived?.speakLater ? (
          <SpeakLaterView />
        ) : isLoading ? (
          <Skeleton variant="card" />
        ) : (
          <SpeakHub
            isGuest={!isAuthenticated}
            userId={user?.id ?? null}
            savedMinutes={arrived?.savedMinutes ?? null}
          />
        )}
      </PageStack>
    </PageShell>
  );
}
