/**
 * @file features/exam-prep/components/ExamResultsView.tsx
 * @description Presentational results body (Epic 46 / Story 46-7; Epic 55 / Story 55-13; `reports` archetype). Shows
 * the two parts side by side as text, the pass line at the shared pass mark, and the misses by topic ("Unsorted" for
 * untagged items). The score is the page title. A perfect score has no misses line. Loading, error and the
 * guest or unsaved notices are drawn here. Props only.
 *
 * The pass line is words ("this passes" / "not yet"), never colour alone (WCAG 1.4.1).
 */
import { Alert, Box, Button, Skeleton, Stack } from "@coji831/spine-react";
import {
  EXAM_ERROR_MESSAGE,
  EXAM_OFFLINE_MESSAGE,
  EXAM_PART_LABEL,
  EXAM_PASS_PERCENT,
} from "../constants";
import { missesByTopic } from "./examLogic";
import type { ExamLoadStatus, MockResultsData } from "../types";

export interface ExamResultsViewProps {
  /** The results to draw; `null` while loading, on error, or when there is nothing to show. */
  results: MockResultsData | null;
  status: ExamLoadStatus;
  isGuest: boolean;
  offline: boolean;
  onRetry: () => void;
  onStudy: () => void;
  onBackToHsk: () => void;
  onSignIn: () => void;
}

function passText(passed: boolean | null): string {
  if (passed === null) return "This part-only attempt has no pass mark.";
  return `Pass mark ${EXAM_PASS_PERCENT}%: ${passed ? "this passes" : "not yet"}.`;
}

/** "8 missed: telling the time (6), measure words (2)"; with no tagged topic, the count alone. */
function missedText(misses: MockResultsData["misses"]): string {
  const groups = missesByTopic(misses);
  const tagged = misses.some((miss) => miss.topic !== null);
  const topics = groups.map((group) => `${group.label} (${group.count})`).join(", ");
  return tagged ? `${misses.length} missed: ${topics}` : `${misses.length} missed.`;
}

function partsText(results: MockResultsData): string {
  return results.parts
    .map((part) => `${EXAM_PART_LABEL[part.part]} ${part.correct} of ${part.total}`)
    .join(" · ");
}

export function ExamResultsView({
  results,
  status,
  isGuest,
  offline,
  onRetry,
  onStudy,
  onBackToHsk,
  onSignIn,
}: ExamResultsViewProps) {
  const hasMisses = Boolean(results?.missesRecorded && results.misses.length > 0);

  return (
    <Stack gap="md">
      {offline ? <Alert tone="warn" title={EXAM_OFFLINE_MESSAGE} /> : null}
      {status === "loading" && !offline ? <Skeleton variant="line" count={3} hidden /> : null}
      {status === "error" ? (
        <Alert
          tone="error"
          title={EXAM_ERROR_MESSAGE}
          action={{ label: "Try again", onClick: onRetry }}
        />
      ) : null}
      {results && isGuest ? (
        <Alert
          tone="info"
          title="Sign in to save your scores"
          action={{ label: "Sign in", onClick: onSignIn }}
        >
          This score is kept for this session only.
        </Alert>
      ) : null}
      {results && !isGuest && !results.saved ? (
        <Alert tone="warn" title="This attempt was not saved">
          Your score is shown here, but it is not in your history yet.
        </Alert>
      ) : null}

      {results ? (
        <Box as="section" variant="card" padding="md" radius="lg" aria-label="Your score">
          <Stack gap="sm">
            <p className="m-0">{partsText(results)}</p>
            <p className="m-0">{passText(results.passed)}</p>
            {hasMisses ? <p className="m-0">{missedText(results.misses)}</p> : null}
            {results.missesRecorded ? null : (
              <p className="m-0">Misses were not recorded for this attempt.</p>
            )}
            {hasMisses ? (
              <Button variant="secondary" onClick={onBackToHsk}>
                Skip words I got right
              </Button>
            ) : null}
          </Stack>
        </Box>
      ) : null}

      <Button variant="secondary" onClick={onBackToHsk}>
        Back to HSK
      </Button>
      {hasMisses ? (
        <Button variant="primary" onClick={onStudy}>
          Study the misses
        </Button>
      ) : null}
    </Stack>
  );
}
