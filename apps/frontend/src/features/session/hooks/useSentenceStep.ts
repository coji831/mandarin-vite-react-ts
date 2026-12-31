/**
 * @file features/session/hooks/useSentenceStep.ts
 * @description State for the daily-run sentence step: the typed sentence, the
 * last pitch take and the capture controls. Recording is not scored.
 */

import { useState } from "react";
import type { PitchTake } from "shared/components";
import { usePitchCapture } from "shared/hooks";

export type UseSentenceStepResult = {
  sentence: string;
  setSentence: (value: string) => void;
  take: PitchTake | null;
  capture: ReturnType<typeof usePitchCapture>;
};

export function useSentenceStep(): UseSentenceStepResult {
  const [sentence, setSentence] = useState("");
  const [take, setTake] = useState<PitchTake | null>(null);
  const capture = usePitchCapture({ onTake: setTake });
  return { sentence, setSentence, take, capture };
}
