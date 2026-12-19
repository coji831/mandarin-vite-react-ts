/**
 * @file components/SpeakingSettingsSection.tsx
 * @description The `/settings` rows for Epic 37 Story 37-7 (archetype `settings`):
 * the study budget (read-only, from the phase gate), the speaking target editor,
 * and the syllabus preference (read-only "2025", no control). The study budget is
 * never shown as the speaking target: they are separate rows with separate labels.
 */
import { Alert, Badge, Box, Skeleton } from "@coji831/spine-react";
import { Button } from "shared/components";
import { usePhaseGate } from "shared/hooks";
import { useSpeakingStatus } from "../hooks/useSpeakingStatus";
import { SpeakingTargetSetting } from "./SpeakingTargetSetting";

export interface SpeakingSettingsSectionProps {
  isGuest: boolean;
}

export const STUDY_BUDGET_LABEL = "Study budget (hours per week)";
export const STUDY_BUDGET_UNSET = "Not set";
export const STUDY_BUDGET_UNAVAILABLE = "Unavailable";
export const STUDY_BUDGET_UNAVAILABLE_NOTE =
  "Your study budget could not be loaded. Reload the page to try again.";
export const STATUS_ERROR_TITLE = "Could not load your speaking target";
export const STATUS_ERROR_BODY =
  "Your saved target is unknown, so it cannot be changed until it loads.";
export const STATUS_RETRY = "Retry";
export const READ_ONLY_BADGE = "Read-only";
export const SYLLABUS_LABEL = "Syllabus";
export const SYLLABUS_VALUE = "2025";

export function SpeakingSettingsSection({ isGuest }: SpeakingSettingsSectionProps) {
  const { phaseGate, isLoading: gateLoading } = usePhaseGate();
  const { status, isLoading: statusLoading, hasError, refresh } = useSpeakingStatus({ isGuest });

  if (gateLoading || (!isGuest && statusLoading && !status)) {
    return (
      <Box variant="card" className="flex flex-col gap-sm">
        <Skeleton variant="line" count={4} />
      </Box>
    );
  }

  const budget = phaseGate?.weeklyStudyHours ?? null;
  // A settled gate fetch always yields an object; null here means it failed.
  const budgetUnavailable = !isGuest && phaseGate === null;
  const statusFailed = !isGuest && hasError && !status;

  return (
    <>
      {statusFailed ? (
        <Box className="flex flex-col gap-sm">
          <Alert tone="error" title={STATUS_ERROR_TITLE}>
            {STATUS_ERROR_BODY}
          </Alert>
          <Box>
            <Button variant="secondary" size="sm" onClick={() => void refresh()}>
              {STATUS_RETRY}
            </Button>
          </Box>
        </Box>
      ) : null}
      <Box variant="card" className="flex flex-col gap-sm">
        <h2 className="font-lg fw-600 text-primary m-0">{STUDY_BUDGET_LABEL}</h2>
        <div className="flex items-center gap-sm">
          <p className="font-md text-primary m-0">
            {budgetUnavailable
              ? STUDY_BUDGET_UNAVAILABLE
              : budget === null
                ? STUDY_BUDGET_UNSET
                : budget}
          </p>
          <Badge variant="surface">{READ_ONLY_BADGE}</Badge>
        </div>
        {budgetUnavailable ? (
          <p className="font-sm text-secondary m-0">{STUDY_BUDGET_UNAVAILABLE_NOTE}</p>
        ) : null}
      </Box>
      <SpeakingTargetSetting
        isGuest={isGuest}
        targetMinutes={status?.targetMinutes}
        disabled={statusFailed}
      />
      <Box variant="card" className="flex flex-col gap-sm">
        <h2 className="font-lg fw-600 text-primary m-0">{SYLLABUS_LABEL}</h2>
        <div className="flex items-center gap-sm">
          <p className="font-md text-primary m-0">{SYLLABUS_VALUE}</p>
          <Badge variant="surface">{READ_ONLY_BADGE}</Badge>
        </div>
      </Box>
    </>
  );
}
