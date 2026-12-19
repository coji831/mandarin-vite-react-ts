/**
 * @file components/SpeakingGauge.tsx
 * @description Weekly speaking-minutes gauge (Epic 37 Story 37-5, design note
 * surface (a)). Props-based and presentational: spine `Progress` bar plus the
 * text readout "45 / 120 min", so the number never depends on colour or fill.
 * The fill is capped at the target while the readout keeps the true number.
 *
 * States: loading (Skeleton), error (Alert + Retry), empty (0 minutes, with the
 * "Start a 15-minute prompt" CTA), default and over-target. `Progress` ships its
 * own forced-colors and reduced-motion handling, so no local CSS is needed.
 */
import { Alert, Box, Progress, Skeleton } from "@coji831/spine-react";
import { Button } from "shared/components";

export interface SpeakingGaugeProps {
  /** Minutes spoken this ISO week (true number, may exceed the target). */
  weekMinutes: number;
  targetMinutes: number;
  /** Pace marker in minutes, shown as the bar threshold when given. */
  paceMinutes?: number;
  isLoading?: boolean;
  hasError?: boolean;
  onRetry?: () => void;
  /** Opens the guided prompt; shown in the empty state. */
  onStartPrompt?: () => void;
}

export const GAUGE_TITLE = "Speaking this week";
export const GAUGE_ERROR_TITLE = "Could not load your speaking minutes";
export const GAUGE_ERROR_BODY = "Check your connection and try again.";
export const GAUGE_RETRY_LABEL = "Retry";
export const GAUGE_EMPTY_CTA = "Start a 15-minute prompt";

function percent(minutes: number, target: number): number {
  if (target <= 0) return 0;
  return Math.min(100, Math.round((minutes / target) * 100));
}

export function SpeakingGauge({
  weekMinutes,
  targetMinutes,
  paceMinutes,
  isLoading = false,
  hasError = false,
  onRetry,
  onStartPrompt,
}: SpeakingGaugeProps) {
  if (isLoading) {
    return (
      <Box variant="card-elevated" className="flex flex-col gap-sm" aria-busy="true">
        <Skeleton variant="line" count={2} />
      </Box>
    );
  }

  if (hasError && weekMinutes === 0) {
    return (
      <Box variant="card-elevated" className="flex flex-col gap-sm">
        <Alert
          tone="error"
          title={GAUGE_ERROR_TITLE}
          action={onRetry ? { label: GAUGE_RETRY_LABEL, onClick: onRetry } : undefined}
        >
          {GAUGE_ERROR_BODY}
        </Alert>
      </Box>
    );
  }

  const readout = `${weekMinutes} / ${targetMinutes} min`;
  const isEmpty = weekMinutes === 0;
  const isOverTarget = weekMinutes > targetMinutes;
  const threshold =
    paceMinutes !== undefined && targetMinutes > 0
      ? percent(paceMinutes, targetMinutes)
      : undefined;

  return (
    <Box
      as="section"
      variant="card-elevated"
      className="flex flex-col gap-sm"
      aria-labelledby="speaking-gauge-title"
    >
      <div className="flex-center gap-sm">
        <h2 id="speaking-gauge-title" className="font-lg fw-600 text-primary m-0">
          {GAUGE_TITLE}
        </h2>
        <span className="font-sm text-secondary">{readout}</span>
      </div>
      <Progress
        value={percent(weekMinutes, targetMinutes)}
        threshold={isEmpty ? undefined : threshold}
        label={`${weekMinutes} of ${targetMinutes} minutes`}
        aria-label="Weekly speaking minutes"
      />
      {isOverTarget ? <p className="font-sm text-secondary m-0">Weekly target reached.</p> : null}
      {isEmpty && onStartPrompt ? (
        <div>
          <Button variant="secondary" onClick={onStartPrompt}>
            {GAUGE_EMPTY_CTA}
          </Button>
        </div>
      ) : null}
    </Box>
  );
}
