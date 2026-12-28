/**
 * @file features/first-visit/hooks/useListeningPractice.ts
 * @description State of the listening practice, the tone step (Epic 52 / Story 52-3).
 *
 * Frames run intro -> tones -> pair (20 pairs) with an error frame when the drills fail to load. Each pair plays its
 * two characters, takes a choice, and is checked locally: right or wrong in text, then the next pair. No answer is
 * sent or saved, and nothing is kept on the device: leaving starts again at pair 1. Do this later records the
 * toneCheck skip; Finish practice clears it. Both then open Today. Services only: this hook never calls `apiClient`.
 */
import { useCallback, useState } from "react";
import { useNavigate } from "react-router-dom";
import { dashboard_page } from "shared/constants";
import { getToneGateDrills, type ToneGateDrill } from "features/tone-gate";
import { putFirstRunSkip } from "../services/firstRunService";
import { LISTENING_TONE_SAMPLE } from "../constants";
import {
  buildChoices,
  drillCharacters,
  readingOf,
  type ListeningChoice,
  type ListeningChoiceKey,
} from "../utils/listeningChoices";
import { useSpokenSequence } from "./useSpokenSequence";

export type ListeningFrame = "intro" | "tones" | "pair" | "error";

export interface UseListeningPracticeResult {
  frame: ListeningFrame;
  /** The drills are loading: the forward control shows its loading state. */
  loading: boolean;
  /** The skip or finish write is in flight: every control is locked. */
  leaving: boolean;
  /** The current pair (1-based number and total), or null outside the pair frame. */
  pairNumber: number;
  total: number;
  pairCharacters: string[];
  choices: ListeningChoice[];
  selected: ListeningChoiceKey | null;
  checked: boolean;
  /** After Check: whether the chosen reading was right; null before Check. */
  answerRight: boolean | null;
  /** The reading that was right for the current pair, shown after Check. */
  correctReading: string;
  isLastPair: boolean;
  audioUnavailable: boolean;
  goToTones: () => void;
  goToIntro: () => void;
  /** Load the drills and open pair 1 (Continue on the tones frame, and Try again on the error frame). */
  startDrills: () => Promise<void>;
  playTones: () => void;
  playPair: () => void;
  choose: (key: ListeningChoiceKey) => void;
  check: () => void;
  /** Next pair, or Finish practice on the last pair. */
  advance: () => void;
  /** Do this later: records the skip and opens Today. */
  doLater: () => Promise<void>;
}

export function useListeningPractice(): UseListeningPracticeResult {
  const navigate = useNavigate();
  const spoken = useSpokenSequence();
  const [frame, setFrame] = useState<ListeningFrame>("intro");
  const [drills, setDrills] = useState<ToneGateDrill[]>([]);
  const [pairIndex, setPairIndex] = useState(0);
  const [choices, setChoices] = useState<ListeningChoice[]>([]);
  const [selected, setSelected] = useState<ListeningChoiceKey | null>(null);
  const [checked, setChecked] = useState(false);
  const [loading, setLoading] = useState(false);
  const [leaving, setLeaving] = useState(false);

  const pair = frame === "pair" ? (drills[pairIndex] ?? null) : null;
  const total = drills.length;
  const isLastPair = pairIndex >= total - 1;
  const answerRight = checked && selected !== null ? selected === "correct" : null;

  const openPair = useCallback((list: ToneGateDrill[], index: number) => {
    setDrills(list);
    setPairIndex(index);
    setChoices(buildChoices(list[index]));
    setSelected(null);
    setChecked(false);
    setFrame("pair");
  }, []);

  const startDrills = useCallback(async () => {
    if (loading) return;
    setLoading(true);
    try {
      const list = await getToneGateDrills();
      if (list.length === 0) {
        setFrame("error");
        return;
      }
      openPair(list, 0);
    } catch {
      setFrame("error");
    } finally {
      setLoading(false);
    }
  }, [loading, openPair]);

  const recordAndLeave = useCallback(
    async (skipped: boolean) => {
      if (leaving) return;
      spoken.stop();
      setLeaving(true);
      try {
        await putFirstRunSkip("toneCheck", skipped);
      } catch {
        // A failed write still opens Today (the story's rule), so the failure is not shown here.
      }
      navigate(dashboard_page);
    },
    [leaving, navigate, spoken],
  );

  const advance = useCallback(() => {
    if (pair === null) return;
    spoken.stop();
    if (isLastPair) {
      void recordAndLeave(false);
      return;
    }
    openPair(drills, pairIndex + 1);
  }, [drills, isLastPair, openPair, pair, pairIndex, recordAndLeave, spoken]);

  const choose = useCallback(
    (key: ListeningChoiceKey) => {
      if (!checked) setSelected(key);
    },
    [checked],
  );

  const check = useCallback(() => {
    if (selected !== null && !checked) setChecked(true);
  }, [checked, selected]);

  const playPair = useCallback(() => {
    if (pair !== null) spoken.start(drillCharacters(pair));
  }, [pair, spoken]);

  const playTones = useCallback(() => {
    spoken.start(LISTENING_TONE_SAMPLE);
  }, [spoken]);

  const goToTones = useCallback(() => setFrame("tones"), []);
  const goToIntro = useCallback(() => setFrame("intro"), []);

  return {
    frame,
    loading,
    leaving,
    pairNumber: pairIndex + 1,
    total,
    pairCharacters: pair ? drillCharacters(pair) : [],
    choices,
    selected,
    checked,
    answerRight,
    correctReading: pair ? readingOf(pair) : "",
    isLastPair,
    audioUnavailable: spoken.unavailable,
    goToTones,
    goToIntro,
    startDrills,
    playTones,
    playPair,
    choose,
    check,
    advance,
    doLater: () => recordAndLeave(true),
  };
}
