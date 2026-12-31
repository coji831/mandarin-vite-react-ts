/**
 * @file features/exam-prep/components/ExamResultsView.tsx
 * @description Presentational results body (Epic 46 / Story 46-7; Epic 55 / Story 55-13; `reports` archetype). Shows
 * the whole mock's score, the pass line at the shared pass mark, both parts side by side as text, and the misses
 * grouped by topic ("Unsorted" for untagged items). A perfect score has no misses block. Loading, error and the
 * guest or unsaved notices are drawn here. Props only.
 *
 * The band is a word ("Passed" / "Not passed"), never colour alone (WCAG 1.4.1).
 */
import { Alert, Badge, Box, Button, Progress, Skeleton, Stack } from "@coji831/spine-react";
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
  const groups = results ? missesByTopic(results.misses) : [];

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
          <Stack gap="md">
            <Stack direction="row" gap="sm" align="center" wrap>
              <h2 className="m-0">{`${results.correct} of ${results.total}`}</h2>
              {results.passed === null ? null : (
                <Badge variant="surface">{results.passed ? "Passed" : "Not passed"}</Badge>
              )}
            </Stack>
            <Progress
              value={results.scaledScore}
              threshold={EXAM_PASS_PERCENT}
              aria-label="Mock score"
              label={`${results.scaledScore} out of 100`}
            />
            <p className="m-0">{passText(results.passed)}</p>
            <p className="m-0">{partsText(results)}</p>
          </Stack>
        </Box>
      ) : null}

      {results && results.missesRecorded && results.misses.length > 0 ? (
        <Box as="section" variant="card" padding="md" radius="lg" aria-label="Misses by topic">
          <Stack gap="sm">
            <h2 className="m-0">Misses by topic</h2>
            <Stack as="ul" gap="xs">
              {groups.map((group) => (
                <li key={group.label}>{`${group.label} (${group.count})`}</li>
              ))}
            </Stack>
            <Stack direction="row">
              <Button variant="primary" onClick={onStudy}>
                Study the misses
              </Button>
            </Stack>
          </Stack>
        </Box>
      ) : null}

      {results && !results.missesRecorded ? (
        <p className="m-0">Misses were not recorded for this attempt.</p>
      ) : null}

      {results ? (
        <Stack direction="row" gap="sm" wrap>
          <Button variant="ghost" onClick={onBackToHsk}>
            Skip words I got right
          </Button>
          <Button variant="ghost" onClick={onBackToHsk}>
            Back to HSK
          </Button>
        </Stack>
      ) : null}
    </Stack>
  );
}
