/**
 * @file features/exam-prep/components/ExamResultsView.tsx
 * @description Presentational results body (Epic 46 / Story 46-7; `reports` archetype). Headline Progress plus a Badge
 * with a text band label; a per-part prediction list; a spine DataTable of the learner's history. A guest sees the
 * session score and an info Alert with a sign-in action, and no history block. Props only.
 *
 * The band is a word ("Pass range" / "Not yet"), never colour alone (WCAG 1.4.1).
 */
import { Alert, Badge, Box, DataTable, Progress, Skeleton, Stack } from "@coji831/spine-react";
import type { DataTableColumn } from "@coji831/spine-react";
import {
  EXAM_ERROR_MESSAGE,
  EXAM_OFFLINE_MESSAGE,
  EXAM_PART_LABEL,
  EXAM_PASS_PERCENT,
} from "../constants";
import { BAND_LABEL, bandFor } from "./examLogic";
import type {
  ExamAttempt,
  ExamLoadStatus,
  MockScore,
  PartPrediction,
  ScorePrediction,
} from "../types";

export interface ExamResultsViewProps {
  score: MockScore;
  isGuest: boolean;
  offline: boolean;
  history: ExamAttempt[];
  historyStatus: ExamLoadStatus;
  prediction: ScorePrediction | null;
  predictionStatus: ExamLoadStatus;
  onRetry: () => void;
  onSignIn: () => void;
}

function predictionText(entry: PartPrediction): string {
  if (entry.status === "none") return `${EXAM_PART_LABEL[entry.part]}: no mock taken yet`;
  return `${EXAM_PART_LABEL[entry.part]}: ${BAND_LABEL[entry.band]}, predicted ${entry.predictedScore} out of 100`;
}

const HISTORY_COLUMNS: DataTableColumn<ExamAttempt>[] = [
  {
    id: "completedAt",
    header: "Date",
    cell: (row) => new Date(row.completedAt).toLocaleDateString(undefined, { dateStyle: "medium" }),
  },
  { id: "part", header: "Part", cell: (row) => EXAM_PART_LABEL[row.part] },
  { id: "level", header: "Level", cell: (row) => `HSK ${row.level}` },
  { id: "score", header: "Score", align: "end", cell: (row) => `${row.score} of ${row.total}` },
  { id: "band", header: "Band", cell: (row) => BAND_LABEL[bandFor(row.scaledScore)] },
];

export function ExamResultsView({
  score,
  isGuest,
  offline,
  history,
  historyStatus,
  prediction,
  predictionStatus,
  onRetry,
  onSignIn,
}: ExamResultsViewProps) {
  const band = bandFor(score.scaledScore);
  const summary = `${score.correct} of ${score.total} correct, ${score.unanswered} unanswered`;

  return (
    <Stack gap="md">
      {offline ? <Alert tone="warn" title={EXAM_OFFLINE_MESSAGE} /> : null}
      {isGuest ? (
        <Alert
          tone="info"
          title="Sign in to save your scores"
          action={{ label: "Sign in", onClick: onSignIn }}
        >
          This score is kept for this session only.
        </Alert>
      ) : score.persistence.saved ? null : (
        <Alert tone="warn" title="This attempt was not saved">
          Your score is shown here, but it is not in your history yet.
        </Alert>
      )}

      <Box as="section" variant="card" padding="md" radius="lg" aria-label="Your score">
        <Stack gap="md">
          <Stack direction="row" gap="sm" align="center" wrap>
            <h2 className="m-0">{EXAM_PART_LABEL[score.part]} score</h2>
            <Badge variant="surface">{BAND_LABEL[band]}</Badge>
          </Stack>
          <Progress
            value={score.scaledScore}
            threshold={EXAM_PASS_PERCENT}
            aria-label={`${EXAM_PART_LABEL[score.part]} score`}
            label={`${score.scaledScore} out of 100, ${summary}`}
          />
          <p className="m-0">
            {score.scaledScore} out of 100. {summary}.
          </p>
        </Stack>
      </Box>

      <Box as="section" variant="card" padding="md" radius="lg" aria-label="Score prediction">
        <Stack gap="sm">
          <h2 className="m-0">Prediction</h2>
          {predictionStatus === "loading" && !offline ? (
            <Skeleton variant="line" count={2} hidden />
          ) : null}
          {predictionStatus === "error" ? (
            <Alert
              tone="error"
              title={EXAM_ERROR_MESSAGE}
              action={{ label: "Try again", onClick: onRetry }}
            />
          ) : null}
          {predictionStatus === "ready" && prediction ? (
            <Stack as="ul" gap="xs">
              {prediction.parts.map((entry) => (
                <li key={entry.part}>{predictionText(entry)}</li>
              ))}
            </Stack>
          ) : null}
        </Stack>
      </Box>

      {isGuest ? null : (
        <Box as="section" variant="card" padding="md" radius="lg" aria-label="Your history">
          <Stack gap="sm">
            <h2 className="m-0">History</h2>
            <DataTable
              caption="Your mock exam history"
              columns={HISTORY_COLUMNS}
              rows={history}
              getRowId={(row) => row.id}
              isLoading={historyStatus === "loading" && !offline}
              error={
                historyStatus === "error" ? { message: EXAM_ERROR_MESSAGE, onRetry } : undefined
              }
              empty={{
                title: "No mocks yet",
                description: "Your finished mocks will be listed here.",
              }}
            />
          </Stack>
        </Box>
      )}
    </Stack>
  );
}
