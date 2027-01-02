/**
 * @file components/SpeakingLogSheet.tsx
 * @description The "Log speaking" sheet (Epic 56 Story 56-4, frame `speak-log`). The caller says what kind of session
 *   is logged and how many minutes to suggest; the caller also owns `useLogSpeaking`, so queued entries are replayed
 *   while its screen is open. The form is mounted per opening, which resets the field and the `clientLogId`.
 */
import { Alert, Input } from "@coji831/spine-react";
import { Button, Sheet } from "shared/components";
import {
  LOG_MINUTES_LABEL,
  LOG_PROBLEM_COPY,
  LOG_SAVE_LABEL,
  LOG_SHEET_HINT,
  LOG_SHEET_TITLE,
} from "../constants";
import { useSpeakingLogForm, type UseSpeakingLogFormOptions } from "../hooks/useSpeakingLogForm";

export interface SpeakingLogSheetProps extends UseSpeakingLogFormOptions {
  isOpen: boolean;
  onClose: () => void;
  isSubmitting: boolean;
}

function SpeakingLogForm({
  isSubmitting,
  ...options
}: UseSpeakingLogFormOptions & { isSubmitting: boolean }) {
  const { value, setValue, problem, handleSubmit } = useSpeakingLogForm(options);

  return (
    <form className="flex-col gap-sm" onSubmit={handleSubmit} noValidate>
      <p className="font-md text-primary m-0">{LOG_SHEET_HINT}</p>
      <label htmlFor="speaking-log-minutes" className="font-sm fw-500 text-secondary">
        {LOG_MINUTES_LABEL}
      </label>
      <Input
        id="speaking-log-minutes"
        type="number"
        inputMode="numeric"
        className="w-full"
        value={value}
        onChange={(event) => setValue(event.target.value)}
        aria-invalid={problem === "invalid" ? true : undefined}
        aria-describedby={problem ? "speaking-log-problem" : undefined}
      />
      {problem ? (
        <div id="speaking-log-problem">
          <Alert tone={problem === "queued" ? "info" : "error"} title={LOG_PROBLEM_COPY[problem]} />
        </div>
      ) : null}
      <Button
        type="submit"
        variant="primary"
        className="w-full"
        loading={isSubmitting}
        disabled={problem === "queued"}
      >
        {LOG_SAVE_LABEL}
      </Button>
    </form>
  );
}

export function SpeakingLogSheet({ isOpen, onClose, ...form }: SpeakingLogSheetProps) {
  return (
    <Sheet isOpen={isOpen} onClose={onClose} title={LOG_SHEET_TITLE}>
      {isOpen ? <SpeakingLogForm {...form} /> : null}
    </Sheet>
  );
}
