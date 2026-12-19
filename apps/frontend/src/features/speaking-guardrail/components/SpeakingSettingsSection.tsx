/**
 * @file components/SpeakingSettingsSection.tsx
 * @description The `/settings` rows for Epic 37 Story 37-7 (archetype `settings`):
 * the study budget (read-only, from the phase gate), the speaking target editor,
 * and the syllabus preference (read-only "2025", no control). The study budget is
 * never shown as the speaking target: they are separate rows with separate labels.
 */
import { Badge, Box, Skeleton } from "@coji831/spine-react";
import { usePhaseGate } from "shared/hooks";
import { useSpeakingStatus } from "../hooks/useSpeakingStatus";
import { SpeakingTargetSetting } from "./SpeakingTargetSetting";

export interface SpeakingSettingsSectionProps {
  isGuest: boolean;
}

export const STUDY_BUDGET_LABEL = "Study budget (hours per week)";
export const STUDY_BUDGET_UNSET = "Not set";
export const READ_ONLY_BADGE = "Read-only";
export const SYLLABUS_LABEL = "Syllabus";
export const SYLLABUS_VALUE = "2025";

export function SpeakingSettingsSection({ isGuest }: SpeakingSettingsSectionProps) {
  const { phaseGate, isLoading: gateLoading } = usePhaseGate();
  const { status, isLoading: statusLoading } = useSpeakingStatus({ isGuest });

  if (gateLoading || (!isGuest && statusLoading && !status)) {
    return (
      <Box variant="card" className="flex flex-col gap-sm">
        <Skeleton variant="line" count={4} />
      </Box>
    );
  }

  const budget = phaseGate?.weeklyStudyHours ?? null;

  return (
    <>
      <Box variant="card" className="flex flex-col gap-sm">
        <h2 className="font-lg fw-600 text-primary m-0">{STUDY_BUDGET_LABEL}</h2>
        <div className="flex items-center gap-sm">
          <p className="font-md text-primary m-0">
            {budget === null ? STUDY_BUDGET_UNSET : budget}
          </p>
          <Badge variant="surface">{READ_ONLY_BADGE}</Badge>
        </div>
      </Box>
      <SpeakingTargetSetting isGuest={isGuest} targetMinutes={status?.targetMinutes} />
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
