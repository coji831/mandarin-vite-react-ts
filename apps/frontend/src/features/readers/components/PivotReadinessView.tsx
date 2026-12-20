/**
 * @file components/PivotReadinessView.tsx
 * @description Presentational view of the readiness diagnostic (Epic 40 / Story 40-7).
 *
 * One Badge and one sentence naming the measured signals. Diagnostic only: never a
 * score (no Progress), never blocks the pivot. A null sentence shows the Empty state,
 * never 0%.
 *
 * - loading: Skeleton.
 * - unavailable: Alert with a retry (no status is known at all).
 * - ready: the sentence, plus a notice when the status shown is the last known one.
 *   `refresh-failed`: the status could not be refreshed. `offline`: the browser reports
 *   no network. Only `offline` says "offline".
 */
import { Alert, Badge, Box, Button, Empty, Skeleton } from "@coji831/spine-react";

export type ReadinessNotice = "refresh-failed" | "offline";

export type PivotReadinessViewProps =
  | { state: "loading" }
  | { state: "unavailable"; onRetry: () => void }
  | {
      state: "ready";
      /** The one sentence, or null when there is no ratio to state. */
      sentence: string | null;
      /** Set when the status shown is the last known one; null for a fresh status. */
      notice: ReadinessNotice | null;
      onRetry: () => void;
    };

const NOTICE_COPY: Record<ReadinessNotice, string> = {
  "refresh-failed": "Could not refresh the status. Showing the last known status.",
  offline: "You are offline. Showing the last known status.",
};

export function PivotReadinessView(props: PivotReadinessViewProps) {
  if (props.state === "loading") {
    return (
      <section aria-label="Pinyin readiness" aria-busy="true">
        <Skeleton variant="line" count={2} />
      </section>
    );
  }

  if (props.state === "unavailable") {
    return (
      <Alert tone="warn" title="Readiness is unavailable right now">
        <Button variant="secondary" size="sm" onClick={props.onRetry}>
          Retry
        </Button>
      </Alert>
    );
  }

  return (
    <Box as="section" aria-label="Pinyin readiness" variant="card" padding="md" radius="md">
      {props.sentence === null ? (
        <Empty
          title="No reveal or IME data yet"
          description="Readiness appears once Pinyin reveals or IME drill answers are recorded."
        />
      ) : (
        <div className="flex-col gap-md">
          <div className="flex-align-center gap-sm">
            <Badge variant="surface">Readiness</Badge>
          </div>
          <p className="font-sm m-0">{props.sentence}</p>
        </div>
      )}
      {props.notice !== null && (
        <div className="flex-align-center gap-sm">
          <p className="font-sm text-muted m-0">{NOTICE_COPY[props.notice]}</p>
          <Button variant="secondary" size="sm" onClick={props.onRetry}>
            Retry
          </Button>
        </div>
      )}
    </Box>
  );
}
