/**
 * @file hooks/useSpeakingLogForm.ts
 * @description State of one opening of the log sheet (Epic 56 Story 56-4): the minutes field (prefilled with the
 *   suggestion), its validation, and the outcome of Save. One `clientLogId` per opening, so a repeated Save cannot
 *   count twice. A queued entry keeps Save disabled: it is already kept and will be sent later.
 */
import { useState, type FormEvent } from "react";
import { newClientLogId } from "../utils/clientLogId";
import { parseLogMinutes } from "../utils/logMinutes";
import type { SpeakingSessionType, UseLogSpeakingResult } from "../types";

export type SpeakingLogProblem = "invalid" | "queued" | "failed";

export interface UseSpeakingLogFormOptions {
  sessionType: SpeakingSessionType;
  suggestedMinutes: number;
  log: UseLogSpeakingResult["log"];
  /** The minutes were stored (on the server, or on this device for a guest). */
  onSaved: (minutes: number) => void;
}

export interface UseSpeakingLogFormResult {
  value: string;
  setValue: (value: string) => void;
  problem: SpeakingLogProblem | null;
  handleSubmit: (event: FormEvent<HTMLFormElement>) => Promise<void>;
}

export function useSpeakingLogForm({
  sessionType,
  suggestedMinutes,
  log,
  onSaved,
}: UseSpeakingLogFormOptions): UseSpeakingLogFormResult {
  const [clientLogId] = useState(newClientLogId);
  const [value, setValue] = useState(String(suggestedMinutes));
  const [problem, setProblem] = useState<SpeakingLogProblem | null>(null);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (problem === "queued") return;
    const minutes = parseLogMinutes(value);
    if (minutes === null) {
      setProblem("invalid");
      return;
    }
    setProblem(null);
    const outcome = await log({ clientLogId, sessionType, durationMinutes: minutes });
    if (outcome === "queued" || outcome === "failed") setProblem(outcome);
    else onSaved(minutes);
  };

  return { value, setValue, problem, handleSubmit };
}
