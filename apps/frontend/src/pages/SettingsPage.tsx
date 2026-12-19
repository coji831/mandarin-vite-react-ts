/**
 * SettingsPage — the settings route (/settings).
 *
 * Story 22.4 reserved the route; Epic 37 Story 37-7 adds the study budget
 * (read-only), the speaking target editor and the read-only syllabus rows.
 * The page only resolves guest versus signed-in and delegates to the feature.
 *
 * Anatomy (page-anatomy law): PageShell(settings measure) → PageStack → rows.
 */
import { useAuth } from "features/auth";
import { SpeakingSettingsSection } from "features/speaking-guardrail";
import { LoadingScreen, PageShell, PageStack } from "shared/components";

export function SettingsPage() {
  const { isAuthenticated, isLoading } = useAuth();
  return (
    <PageShell archetype="settings">
      <PageStack size="default">
        <h1 className="text-primary font-2xl fw-600 m-0">Settings</h1>
        {isLoading ? (
          <LoadingScreen message="Loading" />
        ) : (
          <SpeakingSettingsSection isGuest={!isAuthenticated} />
        )}
      </PageStack>
    </PageShell>
  );
}
