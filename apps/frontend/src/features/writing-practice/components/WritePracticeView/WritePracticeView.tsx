/**
 * @file WritePracticeView.tsx
 * @description The `write` frame (Epic 55 / Story 55-11): character picks named by pinyin (never by the character to be
 * written), the prompt, the writing canvas that checks each stroke, Show strokes, Clear, Report and Check. When the
 * character has no stroke data, the learner grades the attempt instead. Presentational: the page wires the hooks.
 */
import { Alert } from "@coji831/spine-react";
import { Button, ButtonRow, PickRow } from "shared/components";

import {
  CHECK_LABEL,
  CLEAR_LABEL,
  FACTS_ERROR_TITLE,
  GOT_IT_LABEL,
  LOADING_STROKES_MESSAGE,
  MISSED_IT_LABEL,
  NO_STROKE_DATA_DESCRIPTION,
  NO_STROKE_DATA_TITLE,
  REPORT_LABEL,
  RETRY_LABEL,
  SAVING_GRADE_MESSAGE,
  SHOW_STROKES_LABEL,
  strokeProgressCopy,
  WRITE_PICK_LABEL,
  WRITING_AREA_LABEL,
  writePickHeading,
  writePrompt,
} from "../../constants/copy";
import type { WriteLevel } from "../../constants/subset";
import type { CharacterFacts, GradeStatus, SelfGrade, StrokeDataStatus } from "../../types";
import "./WritePracticeView.css";

export type WritePracticeViewProps = {
  level: WriteLevel;
  candidates: readonly string[];
  facts: Readonly<Record<string, CharacterFacts>>;
  factsFailed: boolean;
  onRetryFacts: () => void;
  selected: string;
  onSelect: (character: string) => void;
  canvasRef: (node: HTMLDivElement | null) => void;
  strokeData: StrokeDataStatus;
  written: number;
  total: number;
  mistakes: number;
  playing: boolean;
  status: GradeStatus;
  errorMessage: string | null;
  onClear: () => void;
  onShowStrokes: () => void;
  onCheck: () => void;
  onGrade: (grade: SelfGrade) => void;
};

/** Two characters can read the same (他, 她), so a repeated pinyin is numbered. */
function pickLabels(
  candidates: readonly string[],
  facts: Readonly<Record<string, CharacterFacts>>,
): string[] {
  const seen = new Map<string, number>();
  return candidates.map((character, index) => {
    const pinyin = facts[character]?.pinyin;
    if (!pinyin) return `Character ${index + 1}`;
    const count = (seen.get(pinyin) ?? 0) + 1;
    seen.set(pinyin, count);
    return count === 1 ? pinyin : `${pinyin} (${count})`;
  });
}

export function WritePracticeView({
  level,
  candidates,
  facts,
  factsFailed,
  onRetryFacts,
  selected,
  onSelect,
  canvasRef,
  strokeData,
  written,
  total,
  mistakes,
  playing,
  status,
  errorMessage,
  onClear,
  onShowStrokes,
  onCheck,
  onGrade,
}: WritePracticeViewProps) {
  const submitting = status === "submitting";
  const ready = strokeData === "ready";
  const labels = pickLabels(candidates, facts);
  const chosen = facts[selected];

  return (
    <>
      <p className="font-sm text-secondary m-0">{writePickHeading(level)}</p>
      <PickRow
        name="write-character"
        label={WRITE_PICK_LABEL}
        columns={4}
        value={selected}
        options={candidates.map((character, index) => ({
          value: character,
          label: labels[index] ?? "",
        }))}
        onChange={onSelect}
      />

      {factsFailed && (
        <Alert tone="error" title={FACTS_ERROR_TITLE}>
          <Button variant="secondary" onClick={onRetryFacts}>
            {RETRY_LABEL}
          </Button>
        </Alert>
      )}
      {chosen && (
        <p role="status" className="font-lg fw-600 text-primary m-0">
          {writePrompt(chosen.pinyin, chosen.meaning)}
        </p>
      )}

      <div
        ref={canvasRef}
        className="write-canvas"
        role="group"
        aria-label={WRITING_AREA_LABEL}
        hidden={strokeData === "missing"}
      />
      {strokeData === "loading" && (
        <p role="status" className="font-sm text-secondary m-0">
          {LOADING_STROKES_MESSAGE}
        </p>
      )}
      {ready && (
        <p role="status" className="font-sm text-secondary text-center m-0">
          {strokeProgressCopy(written, total, mistakes)}
        </p>
      )}

      {strokeData === "missing" && (
        <Alert tone="neutral" title={NO_STROKE_DATA_TITLE}>
          <p>{NO_STROKE_DATA_DESCRIPTION}</p>
          <ButtonRow>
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
          </ButtonRow>
        </Alert>
      )}

      {submitting && (
        <p role="status" className="font-sm text-secondary m-0">
          {SAVING_GRADE_MESSAGE}
        </p>
      )}
      {errorMessage && (
        <p role="alert" className="font-sm text-error m-0">
          {errorMessage}
        </p>
      )}

      <ButtonRow>
        <Button variant="secondary" onClick={onShowStrokes} disabled={!ready || playing}>
          {SHOW_STROKES_LABEL}
        </Button>
        <Button variant="secondary" onClick={onClear} disabled={!ready || written + mistakes === 0}>
          {CLEAR_LABEL}
        </Button>
      </ButtonRow>
      {/* Where a report goes is epic 57's; the button holds the place until then. */}
      <Button variant="secondary" disabled>
        {REPORT_LABEL}
      </Button>
      {strokeData !== "missing" && (
        <Button
          variant="primary"
          onClick={onCheck}
          disabled={!ready || playing || written + mistakes === 0}
        >
          {CHECK_LABEL}
        </Button>
      )}
    </>
  );
}
