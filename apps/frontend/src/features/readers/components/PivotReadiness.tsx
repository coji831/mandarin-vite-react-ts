/**
 * @file components/PivotReadiness.tsx
 * @description Readiness diagnostic for the reports archetype (Epic 40 / Story 40-7).
 *
 * One Badge and one sentence naming the measured signals, from GET
 * /v1/progression/pivot-status. Diagnostic only: never a score (no Progress), never
 * blocks the pivot. When `dependencyRatio` is null (no data) it shows an Empty state,
 * never 0%.
 *
 * - loading: Skeleton (the diagnostic's only loading state).
 * - error: Button secondary retry; when this page session loaded a status before,
 *   that last known status is shown with an offline note.
 * - guest: renders nothing (the status is never asked).
 */
import { Alert, Badge, Box, Button, Empty, Skeleton } from "@coji831/spine-react";
import { useAuth } from "../../auth";
import { usePivotStatus } from "../hooks/usePivotStatus";
import { formatReadinessSentence } from "../utils/readinessSentence";

export function PivotReadiness() {
  const { isAuthenticated } = useAuth();
  const pivot = usePivotStatus(isAuthenticated);

  if (pivot.state === "idle") return null;

  if (pivot.state === "loading") {
    return (
      <section aria-label="Pinyin readiness" aria-busy="true">
        <Skeleton variant="line" count={2} />
      </section>
    );
  }

  const status = pivot.status ?? pivot.lastKnown;

  if (status === null) {
    return (
      <Alert tone="warn" title="Readiness is unavailable right now">
        <Button variant="secondary" size="sm" onClick={pivot.retry}>
          Retry
        </Button>
      </Alert>
    );
  }

  const sentence = formatReadinessSentence(status);
  const offline = pivot.state === "error";

  return (
    <Box as="section" aria-label="Pinyin readiness" variant="card" padding="md" radius="md">
      {sentence === null ? (
        <Empty
          title="No reveal or IME data yet"
          description="Readiness appears once Pinyin reveals or IME drill answers are recorded."
        />
      ) : (
        <div className="flex-col gap-md">
          <div className="flex-align-center gap-sm">
            <Badge variant="surface">Readiness</Badge>
          </div>
          <p className="font-sm m-0">{sentence}</p>
        </div>
      )}
      {offline && (
        <div className="flex-align-center gap-sm">
          <p className="font-sm text-muted m-0">
            Offline: showing the last status loaded in this session.
          </p>
          <Button variant="secondary" size="sm" onClick={pivot.retry}>
            Retry
          </Button>
        </div>
      )}
    </Box>
  );
}
