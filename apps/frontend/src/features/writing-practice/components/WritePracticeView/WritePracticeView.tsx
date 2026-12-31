/**
 * @file WritePracticeView.tsx
 * @description The `write` frame (Epic 55 / Story 55-11): level and character picks (RadioGroup), the temporary local
 * writing canvas (`TraceOverlay`), the optional stroke reference, Clear and Check. When the shared stroke player
 * reports no stroke data for the character, the frame offers the self-grade fallback instead of Check.
 * Presentational only: state lives in `useWritePractice`; the page wires it.
 */
import { Alert, RadioGroup } from "@coji831/spine-react";
import { Button, CharacterStrokePlayer } from "shared/components";

import {
  BACK_LABEL,
  CHECK_LABEL,
  CLEAR_LABEL,
  GOT_IT_LABEL,
  HIDE_STROKES_LABEL,
  LOADING_STROKES_MESSAGE,
  MISSED_IT_LABEL,
  NO_STROKE_DATA_DESCRIPTION,
  NO_STROKE_DATA_TITLE,
  SAVING_GRADE_MESSAGE,
  SUBSET_COPY,
  SHOW_STROKES_LABEL,
  WRITE_LEVEL_LABEL,
  WRITE_PICK_LABEL,
  WRITE_PROMPT,
} from "../../constants/copy";
import type { WriteLevel } from "../../constants/subset";
import type {
  GradeStatus,
  SelfGrade,
  StrokeDataStatus,
  TracePoint,
  TraceStroke,
} from "../../types";
import { TraceOverlay } from "../TraceOverlay/TraceOverlay";
import "./WritePracticeView.css";

export type WritePracticeViewProps = {
  level: WriteLevel;
  onLevelChange: (level: WriteLevel) => void;
  candidates: readonly string[];
  selected: string;
  onSelect: (character: string) => void;
  strokes: TraceStroke[];
  strokeData: StrokeDataStatus;
  showStrokes: boolean;
  status: GradeStatus;
  errorMessage: string | null;
  onBeginStroke: (point: TracePoint) => void;
  onExtendStroke: (point: TracePoint) => void;
  onEndStroke: () => void;
  onClear: () => void;
  onToggleStrokes: () => void;
  onStrokeCount: (total: number) => void;
  onStrokeDataMissing: () => void;
  onCheck: () => void;
  onGrade: (grade: SelfGrade) => void;
  onBack: () => void;
};

const LEVEL_OPTIONS = [
  { value: "1", label: "HSK 1" },
  { value: "2", label: "HSK 2" },
];

export function WritePracticeView({
  level,
  onLevelChange,
  candidates,
  selected,
  onSelect,
  strokes,
  strokeData,
  showStrokes,
  status,
  errorMessage,
  onBeginStroke,
  onExtendStroke,
  onEndStroke,
  onClear,
  onToggleStrokes,
  onStrokeCount,
  onStrokeDataMissing,
  onCheck,
  onGrade,
  onBack,
}: WritePracticeViewProps) {
  const submitting = status === "submitting";

  return (
    <>
      <div className="flex items-center gap-sm flex-wrap">
        <Button variant="secondary" onClick={onBack}>
          {BACK_LABEL}
        </Button>
      </div>

      <RadioGroup
        name="write-level"
        label={WRITE_LEVEL_LABEL}
        layout="horizontal"
        value={String(level)}
        options={LEVEL_OPTIONS}
        onChange={(value) => onLevelChange(Number(value) as WriteLevel)}
      />

      <p className="font-sm text-muted">{SUBSET_COPY}</p>
      <p className="font-sm text-muted">{WRITE_PROMPT}</p>
      <RadioGroup
        name="write-character"
        label={WRITE_PICK_LABEL}
        layout="horizontal"
        value={selected}
        options={candidates.map((character) => ({ value: character, label: character }))}
        onChange={onSelect}
      />

      <div className="trace-frame flex-center relative">
        {/* The stroke player always mounts so its data load reports; it is shown only on request. */}
        <div hidden={!showStrokes}>
          <CharacterStrokePlayer
            key={selected}
            character={selected}
            mode="mini"
            autoPlay={showStrokes}
            onStrokeCount={onStrokeCount}
            onLoadError={onStrokeDataMissing}
          />
        </div>
        <TraceOverlay
          strokes={strokes}
          interactive
          onBegin={onBeginStroke}
          onExtend={onExtendStroke}
          onEnd={onEndStroke}
        />
      </div>

      <div className="flex items-center gap-sm flex-wrap">
        <Button variant="secondary" onClick={onToggleStrokes}>
          {showStrokes ? HIDE_STROKES_LABEL : SHOW_STROKES_LABEL}
        </Button>
        <Button variant="ghost" onClick={onClear} disabled={strokes.length === 0}>
          {CLEAR_LABEL}
        </Button>
      </div>

      {strokeData === "loading" && (
        <p role="status" className="font-sm text-muted">
          {LOADING_STROKES_MESSAGE}
        </p>
      )}

      {strokeData === "missing" && (
        <Alert tone="neutral" title={NO_STROKE_DATA_TITLE}>
          <p>{NO_STROKE_DATA_DESCRIPTION}</p>
          <div className="flex items-center gap-sm flex-wrap">
            <Button
              variant="secondary"
              disabled={submitting}
              onClick={() => onGrade("needs_practice")}
            >
              {MISSED_IT_LABEL}
            </Button>
            <Button variant="primary" disabled={submitting} onClick={() => onGrade("got_it")}>
              {GOT_IT_LABEL}
            </Button>
          </div>
        </Alert>
      )}

      {submitting && (
        <p role="status" className="font-sm text-muted">
          {SAVING_GRADE_MESSAGE}
        </p>
      )}
      {errorMessage && (
        <p role="alert" className="font-sm text-error">
          {errorMessage}
        </p>
      )}

      {strokeData === "ready" && (
        <div className="flex items-center gap-sm flex-wrap">
          <Button variant="primary" size="lg" onClick={onCheck}>
            {CHECK_LABEL}
          </Button>
        </div>
      )}
    </>
  );
}
