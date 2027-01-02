/**
 * @file hooks/useSpeakingLogForm.ts
 * @description State of one opening of the log sheet (Epic 56 Story 56-4): the minutes field (prefilled with the
 *   suggestion), its validation, and the outcome of Save. One `clientLogId` per opening, so a repeated Save cannot
 *   count twice. A queued entry keeps Save disabled: it is already kept and will be sent later. Once it has left the
 *   queue while this opening is on screen, the same `clientLogId` is logged again to learn how it ended: the queue also
 *   drops entries the server rejected, and the server counts a repeated id once.
 */
import { useEffect, useRef, useState, type FormEvent } from "react";
import { newClientLogId } from "../utils/clientLogId";
import { parseLogMinutes } from "../utils/logMinutes";
import type { LogSpeakingInput, SpeakingSessionType, UseLogSpeakingResult } from "../types";

export type SpeakingLogProblem = "invalid" | "queued" | "failed";

export interface UseSpeakingLogFormOptions {
  sessionType: SpeakingSessionType;
  suggestedMinutes: number;
  log: UseLogSpeakingResult["log"];
  pendingCount: UseLogSpeakingResult["pendingCount"];
  /** Whether this entry still waits in the queue; a new function when the account changes. */
  isPending: (clientLogId: string) => boolean;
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
  pendingCount,
  isPending,
  onSaved,
}: UseSpeakingLogFormOptions): UseSpeakingLogFormResult {
  const [clientLogId] = useState(newClientLogId);
  const [value, setValue] = useState(String(suggestedMinutes));
  const [problem, setProblem] = useState<SpeakingLogProblem | null>(null);

  /** What was queued, and the queue it went to. */
  const queued = useRef<{ entry: LogSpeakingInput; isPending: typeof isPending } | null>(null);
  const confirming = useRef(false);

  useEffect(() => {
    const kept = queued.current;
    if (problem !== "queued" || !kept || confirming.current) return;
    // Never log it again under another account.
    if (kept.isPending !== isPending || isPending(clientLogId)) return;
    confirming.current = true;
    void log(kept.entry).then((outcome) => {
      confirming.current = false;
      if (outcome === "failed") setProblem(outcome);
      else if (outcome !== "queued") onSaved(kept.entry.durationMinutes);
    });
  }, [problem, pendingCount, isPending, clientLogId, log, onSaved]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (problem === "queued") return;
    const minutes = parseLogMinutes(value);
    if (minutes === null) {
      setProblem("invalid");
      return;
    }
    setProblem(null);
    const entry = { clientLogId, sessionType, durationMinutes: minutes };
    const outcome = await log(entry);
    if (outcome === "queued") queued.current = { entry, isPending };
    if (outcome === "queued" || outcome === "failed") setProblem(outcome);
    else onSaved(minutes);
  };

  return { value, setValue, problem, handleSubmit };
}
