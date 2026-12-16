/**
 * @file components/GoalRouterPreviewStep.tsx
 * @description Step 4 of the goal-router wizard: display-only result summary
 * from the shared matrix and the read-only preview panel. M1's preview seam
 * returns both previews as `null` → an honest `Empty`, never a fabricated
 * sample and never a write (Epic 30 Story 30-5).
 */
import type { GoalDecision, LearningTrack } from "@mandarin/shared-types";
import { Badge, Box, Empty } from "@coji831/spine-react";
import { Icon } from "shared/components";
import {
  CHANGEABLE_LATER_COPY,
  NOT_SURE_COPY,
  PREVIEW_EMPTY_DESCRIPTION,
  PREVIEW_EMPTY_TITLE,
  TRACK_LABELS,
  currentTrackCopy,
  syllabusSummaryCopy,
  weeklyTargetCopy,
} from "../constants";
import { useLoopPreviews } from "../hooks";

export type GoalRouterPreviewStepProps = {
  decision: GoalDecision;
  currentTrack: LearningTrack | null;
};

export function GoalRouterPreviewStep({ decision, currentTrack }: GoalRouterPreviewStepProps) {
  const previews = useLoopPreviews();
  const noPreviewContent = previews.standardHsk === null && previews.fastCasual === null;
  const syllabusLine = syllabusSummaryCopy(decision.syllabusPreference);

  return (
    <>
      {/* The result summary is the system card surface (`Box variant="card"`) —
          the registry `Card` primitive is a fixed title/subtitle/supporting
          tile with no children slot, so it cannot host the pinned summary lines
          plus the track Badge. */}
      <Box variant="card" padding="lg" className="flex-col gap-sm">
        <div className="flex items-center gap-xs flex-wrap">
          <Badge variant="primary">{TRACK_LABELS[decision.track]}</Badge>
        </div>
        <p className="font-md text-primary m-0">{weeklyTargetCopy(decision.weeklyStudyHours)}</p>
        {syllabusLine && <p className="font-sm text-secondary m-0">{syllabusLine}</p>}
        {decision.goalObjective === "not_sure" && (
          <p className="font-sm text-secondary m-0">{NOT_SURE_COPY}</p>
        )}
        {currentTrack && (
          <p className="font-sm text-secondary m-0">{currentTrackCopy(currentTrack)}</p>
        )}
        <p className="font-sm text-secondary m-0">{CHANGEABLE_LATER_COPY}</p>
      </Box>

      {noPreviewContent && (
        <Box variant="card" padding="lg" className="flex-col gap-md">
          <Empty
            icon={<Icon name="book" />}
            title={PREVIEW_EMPTY_TITLE}
            description={PREVIEW_EMPTY_DESCRIPTION}
          />
        </Box>
      )}
    </>
  );
}
