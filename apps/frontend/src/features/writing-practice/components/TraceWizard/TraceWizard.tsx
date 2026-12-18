/**
 * @file TraceWizard.tsx
 * @description Trace-and-self-grade canvas (Epic 36 / Story 36-3), wizard archetype:
 * one step visible, Progress + step text, one CTA. The stroke guide is the shared
 * CharacterStrokePlayer; a freehand overlay sits on top. Self-grade is the only grading.
 * State lives in `useTraceCycle`; the network call lives in the service.
 */
import { Progress } from "@coji831/spine-react";
import { Button, CharacterStrokePlayer, PageHeader, PageShell, PageStack } from "shared/components";

import {
  CLEAR_LABEL,
  NO_CHARACTER_MESSAGE,
  PROGRESS_LABEL,
  RESTART_LABEL,
  SAVED_MESSAGE,
  SAVING_MESSAGE,
  STEP_COPY,
  SUBSET_COPY,
  stepEyebrow,
} from "../../constants/copy";
import { usePrefersReducedMotion, useTraceCycle } from "../../hooks";
import { GradeControl } from "../GradeControl/GradeControl";
import { SubsetPicker } from "../SubsetPicker/SubsetPicker";
import { TraceOverlay } from "../TraceOverlay/TraceOverlay";
import "./TraceWizard.css";

export type TraceWizardProps = {
  /** The subset character to practise; empty shows the empty state. */
  character: string;
};

export function TraceWizard({ character }: TraceWizardProps) {
  const cycle = useTraceCycle(character);
  const reducedMotion = usePrefersReducedMotion();
  const copy = STEP_COPY[cycle.step];

  if (!character) {
    return (
      <PageShell archetype="wizard">
        <PageStack size="default">
          <PageHeader title="Writing practice" description={NO_CHARACTER_MESSAGE} />
          <p className="font-sm text-muted">{SUBSET_COPY}</p>
          <SubsetPicker current="" />
        </PageStack>
      </PageShell>
    );
  }

  const tracing = cycle.step === "trace";
  const showOverlay = cycle.step !== "watch";
  const submitting = cycle.status === "submitting";
  const done = cycle.status === "done";

  return (
    <PageShell archetype="wizard">
      <PageStack size="default">
        <Progress value={(cycle.stepNumber / cycle.stepCount) * 100} label={PROGRESS_LABEL} />

        <PageHeader
          eyebrow={stepEyebrow(cycle.stepNumber, cycle.stepCount)}
          title={copy.title}
          description={copy.description}
        />

        <div className="trace-frame flex-center relative">
          {/* Ghost outline only while tracing; the reference animates before and after. */}
          <CharacterStrokePlayer
            key={tracing ? "ghost" : `reference-${cycle.step === "watch" ? "watch" : "after"}`}
            character={character}
            mode="mini"
            autoPlay={!tracing && !reducedMotion}
          />
          {showOverlay && (
            <TraceOverlay
              strokes={cycle.strokes}
              interactive={tracing}
              onBegin={cycle.beginStroke}
              onExtend={cycle.extendStroke}
              onEnd={cycle.endStroke}
            />
          )}
        </div>

        <p className="font-sm text-muted">{SUBSET_COPY}</p>

        <div role="status" aria-live="polite" className="font-sm text-muted">
          {submitting ? SAVING_MESSAGE : done ? SAVED_MESSAGE : ""}
        </div>
        {cycle.errorMessage && (
          <p role="alert" className="font-sm text-error">
            {cycle.errorMessage}
          </p>
        )}

        {cycle.step === "grade" ? (
          done ? (
            <div className="flex items-center gap-sm flex-wrap">
              <Button variant="primary" size="lg" onClick={cycle.restart}>
                {RESTART_LABEL}
              </Button>
            </div>
          ) : (
            <GradeControl disabled={submitting} onGrade={cycle.submitGrade} />
          )
        ) : (
          <div className="flex items-center gap-sm flex-wrap">
            {tracing && (
              <Button
                variant="ghost"
                onClick={cycle.clearStrokes}
                disabled={cycle.strokes.length === 0}
              >
                {CLEAR_LABEL}
              </Button>
            )}
            <Button variant="primary" size="lg" onClick={cycle.advance}>
              {copy.cta}
            </Button>
          </div>
        )}

        <SubsetPicker current={character} />
      </PageStack>
    </PageShell>
  );
}
