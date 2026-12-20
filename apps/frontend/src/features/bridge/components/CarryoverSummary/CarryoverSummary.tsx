/**
 * @file components/CarryoverSummary/CarryoverSummary.tsx
 * @description Carryover summary surface (Epic 41 / Story 41-7, reports archetype, 1200 px).
 *
 * Presentational only: the state arrives as props from `useCarryover`. No hooks, no services, no
 * state. The page anatomy is PageShell (reports) -> PageHeader -> PageStack -> PageGrid.
 *
 * States: `guest` renders null (no wall, no upsell). `loading` renders a Skeleton at the final
 * card height. `error` renders an Alert that states the reason and the manual-placement fallback.
 * `ready` renders the carried counts, the skipped-beginner-audio statement and the four-tier
 * residual; zero counts render as zeros.
 */
import { Alert, Box, Skeleton } from "@coji831/spine-react";
import { PageGrid, PageHeader, PageShell, PageStack } from "shared/components";
import {
  CARRIED_AUDIO_LABEL,
  CARRIED_RECOGNITION_LABEL,
  CARRYOVER_DESCRIPTION,
  CARRYOVER_ERROR_REASON,
  CARRYOVER_HEADING,
  CARRYOVER_SECTION_LABEL,
  ERROR_TITLE,
  MANUAL_PLACEMENT_ACTION,
  RESIDUAL_HEADING,
  TIER_LABELS,
  TIER_ORDER,
  skippedBeginnerAudioStatement,
} from "../../constants";
import type { CarryoverStatus, CarryoverSummary } from "../../types";

export interface CarryoverSummaryProps {
  status: CarryoverStatus;
  summary: CarryoverSummary | null;
  /** Stated reason shown in the error Alert. */
  reason: string | null;
  /** Optional manual-placement action in the error Alert (the container wires navigation). */
  onManualPlacement?: () => void;
}

/** Final-height placeholder for a stat card, so the loading layout does not shift (no CLS). */
const STAT_SKELETON_HEIGHT = "calc(var(--space-2xl) + var(--space-md))";

function LoadingBody() {
  return (
    <PageGrid columns={2} aria-label={CARRYOVER_SECTION_LABEL}>
      <Skeleton variant="card" height={STAT_SKELETON_HEIGHT} />
      <Skeleton variant="card" height={STAT_SKELETON_HEIGHT} />
    </PageGrid>
  );
}

function ReadyBody({ summary }: { summary: CarryoverSummary }) {
  return (
    <>
      <PageGrid columns={2} aria-label={CARRYOVER_SECTION_LABEL}>
        <Box variant="card" padding="md">
          <p>{CARRIED_AUDIO_LABEL}</p>
          <p>{summary.carriedAudioCount}</p>
        </Box>
        <Box variant="card" padding="md">
          <p>{CARRIED_RECOGNITION_LABEL}</p>
          <p>{summary.carriedRecognitionCount}</p>
        </Box>
      </PageGrid>
      <p>{skippedBeginnerAudioStatement(summary.carriedAudioCount)}</p>
      <Box variant="card" padding="md">
        <h2>{RESIDUAL_HEADING}</h2>
        <ul>
          {TIER_ORDER.map((tier) => (
            <li key={tier}>
              <span>{TIER_LABELS[tier]}</span> <span>{summary.residualByTier[tier]}</span>
            </li>
          ))}
        </ul>
      </Box>
    </>
  );
}

export function CarryoverSummary({
  status,
  summary,
  reason,
  onManualPlacement,
}: CarryoverSummaryProps) {
  if (status === "guest") return null;

  const action = onManualPlacement
    ? { label: MANUAL_PLACEMENT_ACTION, onClick: onManualPlacement }
    : undefined;

  return (
    <PageShell
      archetype="reports"
      as="section"
      aria-label={CARRYOVER_SECTION_LABEL}
      aria-busy={status === "loading"}
    >
      <PageHeader title={CARRYOVER_HEADING} description={CARRYOVER_DESCRIPTION} />
      <PageStack size="default">
        {status === "loading" && <LoadingBody />}
        {status === "error" && (
          <Alert tone="warn" title={ERROR_TITLE} action={action}>
            {reason ?? CARRYOVER_ERROR_REASON}
          </Alert>
        )}
        {status === "ready" && summary !== null && <ReadyBody summary={summary} />}
      </PageStack>
    </PageShell>
  );
}
