/**
 * @file features/session/components/RunFrame.tsx
 * @description The frame of every daily-run screen (Epic 51 / Story 51-6): Close (`secondary`, top left), "Step n of total"
 *   top right, the `Progress` bar under them, the body, "Skip this" above the main button, and the main button full width
 *   at the bottom. Close goes to Today unless the screen passes `closeTo` (Epic 55 / Story 55-16: the HSK resume state on
 *   `session-new`). The tabs are hidden on this route (`tabs.ts`, `sessionOnly`).
 */
import type { ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { Progress } from "@coji831/spine-react";
import { Button, PageShell, PageStack } from "shared/components";
import { dashboard_page } from "shared/constants";
import { RUN_COPY } from "../constants/runCopy";
import {
  FULL_RUN_SHAPE,
  runProgressPercent,
  runStepNumber,
  runStepTotal,
  type RunShape,
  type RunStep,
} from "../utils/runStep";
import "./RunFrame.css";

export type RunMainAction = {
  label: string;
  onClick: () => void;
  disabled?: boolean;
};

export type RunFrameProps = {
  step: RunStep;
  /** "Skip this" above the main button; omitted where the screen has none. */
  onSkip?: () => void;
  /** The main button; omitted where the screen has none (the answer row). */
  main?: RunMainAction;
  /** Controls that sit at the bottom, above "Skip this" (the rating row, the record row). */
  actions?: ReactNode;
  /** True when the body places its own bottom row after a `run-frame__push`. */
  bodyPushes?: boolean;
  /** The parts of the run on screen; the step number counts them (Story 54-6). Full by default. */
  shape?: RunShape;
  /** Where Close goes; Today when omitted. */
  closeTo?: string;
  children: ReactNode;
};

/** The steps with a visible heading in the wireframe; the others carry a hidden "Review". */
const HEADING_BY_STEP: Partial<Record<RunStep, string>> = {
  read: RUN_COPY.readHeading,
  readRated: RUN_COPY.readHeading,
  write: RUN_COPY.writePrompt,
  sentence: RUN_COPY.useIt,
};

export function RunFrame({
  step,
  onSkip,
  main,
  actions,
  bodyPushes,
  shape = FULL_RUN_SHAPE,
  closeTo = dashboard_page,
  children,
}: RunFrameProps) {
  const navigate = useNavigate();
  return (
    <PageShell archetype="detail" className="run-frame flex-col">
      <PageStack size="default">
        <div className="flex justify-between gap-sm">
          <Button variant="secondary" onClick={() => navigate(closeTo)}>
            {RUN_COPY.close}
          </Button>
          <p className="font-sm text-secondary m-0">
            {`${RUN_COPY.stepPrefix} ${runStepNumber(step, shape)} ${RUN_COPY.stepOf} ${runStepTotal(shape)}`}
          </p>
        </div>

        <Progress value={runProgressPercent(step, shape)} aria-label={RUN_COPY.progressLabel} />

        <h1
          className={
            HEADING_BY_STEP[step] ? "font-2xl fw-600 tracking-tight text-primary m-0" : "sr-only"
          }
        >
          {HEADING_BY_STEP[step] ?? RUN_COPY.title}
        </h1>

        {children}

        {bodyPushes ? null : <div className="run-frame__push" />}
        {actions}

        {onSkip ? (
          <Button variant="secondary" onClick={onSkip}>
            {RUN_COPY.skip}
          </Button>
        ) : null}

        {main ? (
          <Button
            variant="primary"
            size="lg"
            className="w-full"
            onClick={main.onClick}
            disabled={main.disabled}
          >
            {main.label}
          </Button>
        ) : null}
      </PageStack>
    </PageShell>
  );
}
