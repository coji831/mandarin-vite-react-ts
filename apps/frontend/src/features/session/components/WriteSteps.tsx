/**
 * @file features/session/components/WriteSteps.tsx
 * @description Bodies of the daily-run write step and its result (Epic 51 / Story 51-7). The canvas is the shared
 *   `CharacterStrokePlayer` (its guide is hidden until "Show strokes") with the writing-practice `TraceOverlay` laid
 *   over it. The frame and the main "Check" button come from `RunFrame`. The result shows the verdict, the character,
 *   the stroke count and the save line.
 */
import { useState } from "react";
import { Alert } from "@coji831/spine-react";
import { Button, CharacterStrokePlayer } from "shared/components";
import { TraceOverlay } from "../../writing-practice";
import type { ReviewItem } from "../../review/types";
import { RUN_COPY } from "../constants/runCopy";
import type { RatingStatus } from "../hooks/useSessionRun";
import type { UseWriteStepResult, WriteResult } from "../hooks/useWriteStep";
import { markPinyin } from "../utils/pinyinMarks";
import "./WriteSteps.css";

export function WriteBody({ item, write }: { item: ReviewItem; write: UseWriteStepResult }) {
  const [showStrokes, setShowStrokes] = useState(false);
  const pinyin = markPinyin(item.plainPinyin ?? item.front, item.correctTone ?? 0);
  return (
    <section className="flex-col gap-sm">
      <p className="font-lg fw-600 text-primary m-0">{RUN_COPY.writePrompt}</p>
      <p className="font-sm text-secondary m-0">
        {item.meaning ? `${pinyin} · ${item.meaning}` : pinyin}
      </p>
      <div className="write-step__frame relative">
        {/* The guide stays mounted (its stroke total is needed for Check) and is only hidden until "Show strokes". */}
        <div hidden={!showStrokes}>
          <CharacterStrokePlayer
            character={item.character ?? ""}
            mode="mini"
            autoPlay={false}
            onStrokeCount={write.setNeeded}
          />
        </div>
        <TraceOverlay
          strokes={write.strokes}
          interactive
          onBegin={write.beginStroke}
          onExtend={write.extendStroke}
          onEnd={write.endStroke}
        />
      </div>
      {showStrokes ? <p className="font-sm text-secondary m-0">{RUN_COPY.strokesHint}</p> : null}
      <div className="flex gap-sm">
        <Button
          variant="secondary"
          aria-expanded={showStrokes}
          onClick={() => setShowStrokes((open) => !open)}
        >
          {RUN_COPY.showStrokes}
        </Button>
        <Button
          variant="secondary"
          disabled={write.strokes.length === 0}
          onClick={write.clearStrokes}
        >
          {RUN_COPY.clear}
        </Button>
      </div>
    </section>
  );
}

function resultTitle(result: WriteResult, status: RatingStatus): string {
  const count = RUN_COPY.strokesWritten(result.written, result.needed);
  if (status === "saved") return `${count} ${RUN_COPY.savedWrite}`;
  if (status === "kept") return `${count} ${RUN_COPY.keptWrite}`;
  return count;
}

export function WriteResultBody({
  character,
  result,
  status,
  onTryAgain,
}: {
  character: string;
  result: WriteResult | null;
  status: RatingStatus;
  onTryAgain: () => void;
}) {
  if (!result) return null;
  const matched = result.selfGrade === "got_it";
  return (
    <section className="flex-col gap-sm">
      <p className="font-lg fw-600 text-primary m-0">
        {matched ? RUN_COPY.gotIt : RUN_COPY.notQuite}
      </p>
      <span className="font-2xl fw-700 text-primary">{character}</span>
      <Alert tone="neutral" title={resultTitle(result, status)} />
      <Button variant="secondary" onClick={onTryAgain}>
        {RUN_COPY.tryAgain}
      </Button>
    </section>
  );
}
