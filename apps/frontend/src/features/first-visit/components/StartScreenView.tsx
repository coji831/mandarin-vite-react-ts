/**
 * @file features/first-visit/components/StartScreenView.tsx
 * @description Presentational start screen at `/start` (Epic 52 / Story 52-2). One question, a choice of Everyday talk or
 *   HSK exam, Skip (secondary) and Continue (primary). `saveFailed` shows the neutral notice and the primary becomes
 *   Try again. No state of its own: the container owns the hook.
 */
import { useId } from "react";
import { Alert, RadioGroup } from "@coji831/spine-react";
import { Button, PageHeader, PageShell, PageStack } from "shared/components";
import {
  START_CHOICES,
  START_CHOICE_LABELS,
  START_CONTINUE_LABEL,
  START_DESCRIPTION,
  START_QUESTION,
  START_RETRY_LABEL,
  START_SAVE_FAILED,
  START_SKIP_LABEL,
  isStartChoice,
  type StartChoice,
} from "../constants";
import "./FirstVisit.css";

export interface StartScreenViewProps {
  choice: StartChoice;
  onChoiceChange: (next: StartChoice) => void;
  /** The Continue write is in flight: the primary shows its loading state. */
  saving: boolean;
  /** Controls are locked: a write is in flight or the saved focus is still loading. */
  disabled: boolean;
  saveFailed: boolean;
  onContinue: () => void;
  onSkip: () => void;
}

const CHOICE_OPTIONS = START_CHOICES.map((value) => ({
  value,
  label: START_CHOICE_LABELS[value],
}));

export function StartScreenView({
  choice,
  onChoiceChange,
  saving,
  disabled,
  saveFailed,
  onContinue,
  onSkip,
}: StartScreenViewProps) {
  const questionId = useId();

  return (
    <PageShell archetype="wizard" className="first-visit flex-col">
      <PageStack size="default">
        <PageHeader title={START_QUESTION} description={START_DESCRIPTION} />

        {/* The question names the choice group for assistive tech; the visible heading is the PageHeader. */}
        <span id={questionId} className="sr-only">
          {START_QUESTION}
        </span>
        <RadioGroup
          name="start-goal"
          aria-labelledby={questionId}
          layout="horizontal"
          className="choice-pair"
          disabled={disabled}
          options={CHOICE_OPTIONS}
          value={choice}
          onChange={(value) => {
            if (isStartChoice(value)) onChoiceChange(value);
          }}
        />

        {saveFailed && <Alert tone="neutral" title={START_SAVE_FAILED} />}

        <div className="first-visit__push" />
        <Button variant="secondary" disabled={disabled} onClick={onSkip}>
          {START_SKIP_LABEL}
        </Button>
        <Button
          variant="primary"
          size="lg"
          className="w-full"
          disabled={disabled}
          loading={saving}
          onClick={onContinue}
        >
          {saveFailed ? START_RETRY_LABEL : START_CONTINUE_LABEL}
        </Button>
      </PageStack>
    </PageShell>
  );
}
