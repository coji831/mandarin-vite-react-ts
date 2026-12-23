/**
 * @file components/GoalRouterPreviewStep.tsx
 * @description Step 4 of the goal-router wizard: display-only result summary
 * from the shared matrix and the read-only loop previews (Epic 30 Story 30-5;
 * Epic 35 / Story 35-14 consumes the real `GET /v1/goal-router/preview`
 * providers).
 *
 * Read-only by construction: the step renders no commit control, issues no
 * decision POST and writes no storage (`GoalRouterCommitArea`, outside this
 * step, owns the single commit). Per provider slot:
 *   - loading → two `Skeleton` cards with `aria-busy`;
 *   - error   → `Alert tone="error"` + ghost `Button` "Try again";
 *   - null slot → honest `Empty` with the pinned per-slot copy (both null →
 *     the existing `PREVIEW_EMPTY_*` copy); never a fabricated sample;
 *   - preview  → loop card (h3 title, track `Badge`, summary, band `Chip`s with
 *     percentages as text, and the server's 4–6 sample rows).
 */
import type { GoalDecision, LearningTrack, LoopPreview } from "@mandarin/shared-types";
import { Alert, Badge, Box, Chip, Empty, Skeleton } from "@coji831/spine-react";
import { Button, Icon } from "shared/components";
import {
  CHANGEABLE_LATER_COPY,
  NOT_SURE_COPY,
  PREVIEW_EMPTY_DESCRIPTION,
  PREVIEW_EMPTY_TITLE,
  PREVIEW_ERROR_DESCRIPTION,
  PREVIEW_ERROR_TITLE,
  PREVIEW_SECTION_LABEL,
  PREVIEW_SLOT_EMPTY_DESCRIPTIONS,
  PREVIEW_SLOT_EMPTY_TITLE,
  TRACK_LABELS,
  TRY_AGAIN_LABEL,
  currentTrackCopy,
  syllabusSummaryCopy,
  weeklyTargetCopy,
} from "../constants";
import { bandRangeLabel } from "../utils";
import { useLoopPreviews } from "../hooks";
import type { LoopPreviewSource } from "../hooks";
import { useHanzi } from "shared/hooks";

export type GoalRouterPreviewStepProps = {
  decision: GoalDecision;
  currentTrack: LearningTrack | null;
  /** Injectable read-only preview source (tests / fixture providers); defaults to the real endpoint. */
  previewSource?: LoopPreviewSource;
};

/** Loading card height, token-derived: 4 × `--space-2xl` (40px) + `--space-md` (16px) = 176px. */
const LOOP_SKELETON_HEIGHT = "calc(var(--space-2xl) * 4 + var(--space-md))";

function LoopPreviewCard({ preview }: { preview: LoopPreview }) {
  const { text, lang } = useHanzi();

  return (
    <Box variant="card" padding="lg" className="flex-col gap-sm">
      <Box className="flex items-center gap-xs flex-wrap">
        <h3 className="font-lg fw-600 text-primary m-0">{preview.title}</h3>
        <Badge variant="primary">{TRACK_LABELS[preview.track]}</Badge>
      </Box>
      <p className="font-sm text-secondary m-0">{preview.summary}</p>
      {preview.composition.length > 0 && (
        <Box className="flex items-center gap-xs flex-wrap">
          {preview.composition.map((band) => (
            <Chip key={band.skillMode} variant="surface" size="sm" label={bandRangeLabel(band)} />
          ))}
        </Box>
      )}
      {preview.sampleItems.length > 0 && (
        <Box role="list" aria-label={`${preview.title} sample items`} className="flex-col gap-xs">
          {preview.sampleItems.map((item) => (
            <Box
              key={`${item.itemType}:${item.itemId}`}
              role="listitem"
              className="flex items-center gap-sm flex-wrap"
            >
              <span lang={lang} className="font-md fw-600 text-primary">
                {text(item.front)}
              </span>
              <span className="font-sm text-secondary">{item.back}</span>
            </Box>
          ))}
        </Box>
      )}
    </Box>
  );
}

function PreviewSlotEmpty({ track }: { track: LearningTrack }) {
  return (
    <Box variant="card" padding="lg" className="flex-col gap-md">
      <Empty
        icon={<Icon name="book" aria-hidden />}
        title={PREVIEW_SLOT_EMPTY_TITLE}
        description={PREVIEW_SLOT_EMPTY_DESCRIPTIONS[track]}
      />
    </Box>
  );
}

function LoopPreviews({
  isLoading,
  error,
  standardHsk,
  fastCasual,
  onRetry,
}: {
  isLoading: boolean;
  error: boolean;
  standardHsk: LoopPreview | null;
  fastCasual: LoopPreview | null;
  onRetry: () => void;
}) {
  if (isLoading) {
    return (
      <Box
        as="section"
        aria-label={PREVIEW_SECTION_LABEL}
        aria-busy="true"
        className="flex-col gap-md"
      >
        <Skeleton variant="card" height={LOOP_SKELETON_HEIGHT} count={2} />
      </Box>
    );
  }

  if (error) {
    return (
      <Box className="flex-col gap-sm">
        <Alert tone="error" title={PREVIEW_ERROR_TITLE}>
          {PREVIEW_ERROR_DESCRIPTION}
        </Alert>
        <Box>
          <Button variant="ghost" size="sm" onClick={onRetry}>
            {TRY_AGAIN_LABEL}
          </Button>
        </Box>
      </Box>
    );
  }

  if (standardHsk === null && fastCasual === null) {
    return (
      <Box variant="card" padding="lg" className="flex-col gap-md">
        <Empty
          icon={<Icon name="book" aria-hidden />}
          title={PREVIEW_EMPTY_TITLE}
          description={PREVIEW_EMPTY_DESCRIPTION}
        />
      </Box>
    );
  }

  return (
    <Box className="flex-col gap-md">
      {standardHsk ? (
        <LoopPreviewCard preview={standardHsk} />
      ) : (
        <PreviewSlotEmpty track="standard_hsk" />
      )}
      {fastCasual ? (
        <LoopPreviewCard preview={fastCasual} />
      ) : (
        <PreviewSlotEmpty track="fast_casual" />
      )}
    </Box>
  );
}

export function GoalRouterPreviewStep({
  decision,
  currentTrack,
  previewSource,
}: GoalRouterPreviewStepProps) {
  const previews = useLoopPreviews(previewSource);
  const syllabusLine = syllabusSummaryCopy(decision.syllabusPreference);

  return (
    <>
      {/* The result summary is the system card surface (`Box variant="card"`) —
          the registry `Card` primitive is a fixed title/subtitle/supporting
          tile with no children slot, so it cannot host the pinned summary lines
          plus the track Badge. */}
      <Box variant="card" padding="lg" className="flex-col gap-sm">
        <Box className="flex items-center gap-xs flex-wrap">
          <Badge variant="primary">{TRACK_LABELS[decision.track]}</Badge>
        </Box>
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

      <LoopPreviews
        isLoading={previews.isLoading}
        error={previews.error}
        standardHsk={previews.standardHsk}
        fastCasual={previews.fastCasual}
        onRetry={previews.retry}
      />
    </>
  );
}
