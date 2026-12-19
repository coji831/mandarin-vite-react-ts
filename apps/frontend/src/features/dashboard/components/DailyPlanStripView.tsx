/**
 * @file components/DailyPlanStripView.tsx
 * @description Props-based presentational view for the dashboard daily-plan
 * strip (Epic 35 / Story 35-8, design note Surface 1).
 *
 * No hooks, no services, no router, no `apiClient`: the container
 * (`DailyPlanStrip`) wires `useDailyPlan` and navigation; the story renders
 * this view directly across the closed state set. Composes only spine/shared
 * primitives (`Box` card, `Badge`, `Chip`, `Button`, `Skeleton`, `Empty`,
 * `Alert`, `Icon`) — no `Progress` (no completion state exists in
 * `StudyQueueResponse`), no gradient/glass/glow/emoji, all actions
 * secondary/ghost so the `PageHeader` keeps the page's single primary CTA.
 */
import type { LearningTrack, StudyQueueResponse } from "@mandarin/shared-types";
import { Alert, Badge, Box, Chip, Empty, Skeleton } from "@coji831/spine-react";
import { Button, Icon } from "shared/components";
import {
  CHOOSE_TRACK_DESCRIPTION,
  CHOOSE_TRACK_LABEL,
  CHOOSE_TRACK_TITLE,
  DAILY_PLAN_TITLE,
  DAILY_PLAN_TRACK_LABEL,
  FAST_CASUAL_PLAN_TITLE,
  FAST_CASUAL_TRACK_LABEL,
  ERROR_FALLBACK,
  ERROR_TITLE,
  GATED_DESCRIPTION,
  GATED_LABEL,
  GATED_TITLE,
  RETRY_LABEL,
  START_SESSION_LABEL,
} from "../constants";
import type { DailyPlanState } from "../types";
import { bandChipLabel, degradedBandNote, itemCountLabel, totalPlanItems } from "../utils";

export type DailyPlanStripViewProps = {
  /** Closed strip state; `hidden` renders nothing (guest). */
  state: DailyPlanState;
  /** The server queue — required for `populated`, optional otherwise. */
  plan?: StudyQueueResponse | null;
  /** Learner track (selects heading/badge copy); the plan's `activeTrack` wins. */
  track?: LearningTrack | null;
  /** Server `degraded` flag (defaults to `plan.degraded`). */
  degraded?: boolean;
  /** Error detail for the error state (falls back to a stable sentence). */
  errorMessage?: string | null;
  /** Secondary Start — opens the existing review entry route. */
  onStart?: () => void;
  /** No-track CTA — opens the goal router. */
  onChooseTrack?: () => void;
  /** Gated CTA — opens the tone gate. */
  onTakeToneGate?: () => void;
  /** Error retry — re-runs the queue request. */
  onRetry?: () => void;
};

export function DailyPlanStripView({
  state,
  plan,
  degraded,
  track,
  errorMessage,
  onStart,
  onChooseTrack,
  onTakeToneGate,
  onRetry,
}: DailyPlanStripViewProps) {
  if (state === "hidden") return null;

  const isLoading = state === "loading";
  const isPopulated = state === "populated" && plan != null;
  const isFastCasual = (plan?.activeTrack ?? track) === "fast_casual";
  const isDegraded = degraded ?? plan?.degraded === true;

  return (
    <Box
      as="section"
      variant="card"
      padding="lg"
      aria-labelledby="daily-plan-title"
      aria-busy={isLoading ? "true" : undefined}
      className="flex-col gap-sm"
    >
      <Box className="flex items-center gap-xs flex-wrap">
        <h2 id="daily-plan-title" className="font-lg fw-600 text-primary m-0">
          {isFastCasual ? FAST_CASUAL_PLAN_TITLE : DAILY_PLAN_TITLE}
        </h2>
        <Badge variant="primary">
          {isFastCasual ? FAST_CASUAL_TRACK_LABEL : DAILY_PLAN_TRACK_LABEL}
        </Badge>
        {isPopulated ? (
          <Chip variant="surface" size="sm" label={itemCountLabel(totalPlanItems(plan))} />
        ) : null}
      </Box>

      {isLoading ? (
        <Box className="flex-col gap-sm">
          <Skeleton variant="card" height="56px" />
          {/* Disabled Start while loading (closed state set: `disabled`). */}
          <Box>
            <Button variant="secondary" size="sm" disabled>
              {START_SESSION_LABEL}
            </Button>
          </Box>
        </Box>
      ) : null}

      {isPopulated ? (
        <>
          {plan.bands.length > 0 ? (
            <Box className="flex items-center gap-xs flex-wrap">
              {plan.bands.map((band) => (
                <Chip
                  key={band.skillMode}
                  variant="surface"
                  size="sm"
                  label={bandChipLabel(band)}
                />
              ))}
            </Box>
          ) : null}
          {isDegraded ? (
            <p className="font-sm text-secondary m-0">{degradedBandNote(plan.bands)}</p>
          ) : null}
          <Box>
            <Button variant="secondary" size="sm" onClick={onStart}>
              {START_SESSION_LABEL}
            </Button>
          </Box>
        </>
      ) : null}

      {state === "no-track" ? (
        <Empty
          icon={<Icon name="practice" aria-hidden />}
          title={CHOOSE_TRACK_TITLE}
          description={CHOOSE_TRACK_DESCRIPTION}
          action={
            <Button variant="secondary" size="sm" onClick={onChooseTrack}>
              {CHOOSE_TRACK_LABEL}
            </Button>
          }
        />
      ) : null}

      {state === "gated" ? (
        <Empty
          icon={<Icon name="lock" aria-hidden />}
          title={GATED_TITLE}
          description={GATED_DESCRIPTION}
          action={
            <Button variant="ghost" size="sm" onClick={onTakeToneGate}>
              {GATED_LABEL}
            </Button>
          }
        />
      ) : null}

      {state === "error" ? (
        <>
          <Alert tone="error" title={ERROR_TITLE}>
            {errorMessage ?? ERROR_FALLBACK}
          </Alert>
          <Box>
            <Button variant="ghost" size="sm" onClick={onRetry}>
              {RETRY_LABEL}
            </Button>
          </Box>
        </>
      ) : null}
    </Box>
  );
}
