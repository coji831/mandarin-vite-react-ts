/**
 * @file features/content-plan/components/ContentPlanStripView.tsx
 * @description Presentational dashboard content-plan strip (Epic 44 / Story 44-07). Renders one of the six states
 * from props only: populated, loading, empty, error, offline, hidden (renders nothing). Distinct from Epic 35's
 * DailyPlanStrip. Spine components are imported at the call site; the strip is an overview card (Box `card`).
 *
 * Summary absent (`summaryText: null`) renders the card without a summary line and without an Alert.
 */
import { Alert, Box, Button, Chip, Empty, Spinner, Stack, TextLink } from "@coji831/spine-react";
import type { ContentDailyPlanSummary, ContentDailyPlanTask } from "@mandarin/shared-types";
import type { ContentPlanState } from "../types";

export interface ContentPlanStripViewProps {
  state: ContentPlanState;
  summary?: ContentDailyPlanSummary | null;
  /** Re-runs the plan request from the error state. Omitted, the error Alert has no action. */
  onRetry?: () => void;
  /** Cold-start TextLink: opens the study surface. */
  onStudy?: () => void;
  /** Secondary button: opens the Made-for-You lesson when that task is available. */
  onOpenMadeForYou?: () => void;
}

const HEADING_ID = "content-plan-heading";

/** The visible label of one available task. Counts come from the server response only. */
export function contentTaskLabel(task: ContentDailyPlanTask): string {
  if (task.kind === "review_due") return `${task.count ?? 0} due for review`;
  if (task.kind === "new_words") return `${task.count ?? 0} new words`;
  return "Made for you lesson";
}

export function ContentPlanStripView({
  state,
  summary,
  onRetry,
  onStudy,
  onOpenMadeForYou,
}: ContentPlanStripViewProps) {
  if (state === "hidden") return null;

  const heading = <h2 id={HEADING_ID}>Today&apos;s plan</h2>;

  if (state === "loading") {
    return (
      <Box
        as="section"
        variant="card"
        padding="md"
        radius="lg"
        aria-busy="true"
        aria-labelledby={HEADING_ID}
      >
        <Stack gap="sm">
          {heading}
          <Stack direction="row" gap="sm" align="center">
            <Spinner size="sm" hidden />
            <p role="status">Loading today&apos;s plan...</p>
          </Stack>
        </Stack>
      </Box>
    );
  }

  if (state === "offline") {
    return (
      <Box as="section" variant="card" padding="md" radius="lg" aria-labelledby={HEADING_ID}>
        <Stack gap="sm">
          {heading}
          <Alert tone="warn" title="You are offline">
            Your plan loads when you reconnect.
          </Alert>
        </Stack>
      </Box>
    );
  }

  if (state === "error") {
    return (
      <Box as="section" variant="card" padding="md" radius="lg" aria-labelledby={HEADING_ID}>
        <Stack gap="sm">
          {heading}
          <Alert
            tone="warn"
            title="We could not load your plan"
            action={onRetry ? { label: "Try again", onClick: onRetry } : undefined}
          />
        </Stack>
      </Box>
    );
  }

  if (state === "empty") {
    return (
      <Box as="section" variant="card" padding="md" radius="lg" aria-labelledby={HEADING_ID}>
        <Stack gap="sm">
          {heading}
          <Empty
            title="Study characters first"
            description="Your plan fills in once you have studied a few characters or words."
            action={onStudy ? <TextLink onClick={onStudy}>Start studying</TextLink> : undefined}
          />
        </Stack>
      </Box>
    );
  }

  const tasks = summary?.tasks.filter((task) => task.available) ?? [];
  const madeForYouAvailable = tasks.some((task) => task.kind === "made_for_you");

  return (
    <Box as="section" variant="card" padding="md" radius="lg" aria-labelledby={HEADING_ID}>
      <Stack gap="sm">
        {heading}
        {summary?.summaryText ? <p>{summary.summaryText}</p> : null}
        <Stack direction="row" gap="xs" wrap align="center">
          {tasks.map((task) => (
            <Chip key={task.kind} variant="outline" size="sm" label={contentTaskLabel(task)} />
          ))}
        </Stack>
        {madeForYouAvailable && onOpenMadeForYou ? (
          <Stack direction="row" justify="end">
            <Button variant="secondary" onClick={onOpenMadeForYou}>
              Open Made for you
            </Button>
          </Stack>
        ) : null}
      </Stack>
    </Box>
  );
}
