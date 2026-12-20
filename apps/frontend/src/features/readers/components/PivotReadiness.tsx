/**
 * @file components/PivotReadiness.tsx
 * @description Container for the readiness diagnostic (Epic 40 / Story 40-7).
 *
 * Reads `usePivotStatus` (GET /v1/progression/pivot-status) and renders
 * `PivotReadinessView`. A guest is never asked, so nothing renders for a guest.
 * When the status could not be refreshed, the last status this page session loaded is
 * shown with a notice: "offline" only when the browser reports `navigator.onLine === false`,
 * otherwise a neutral "could not refresh" notice.
 */
import { useAuth } from "../../auth";
import { usePivotStatus } from "../hooks/usePivotStatus";
import { formatReadinessSentence } from "../utils/readinessSentence";
import { PivotReadinessView, type ReadinessNotice } from "./PivotReadinessView";

function isBrowserOffline(): boolean {
  return typeof navigator !== "undefined" && navigator.onLine === false;
}

export function PivotReadiness() {
  const { isAuthenticated } = useAuth();
  const pivot = usePivotStatus(isAuthenticated);

  if (pivot.state === "idle") return null;
  if (pivot.state === "loading") return <PivotReadinessView state="loading" />;

  const status = pivot.status ?? pivot.lastKnown;
  if (status === null) return <PivotReadinessView state="unavailable" onRetry={pivot.retry} />;

  const notice: ReadinessNotice | null =
    pivot.state === "error" ? (isBrowserOffline() ? "offline" : "refresh-failed") : null;

  return (
    <PivotReadinessView
      state="ready"
      sentence={formatReadinessSentence(status)}
      notice={notice}
      onRetry={pivot.retry}
    />
  );
}
