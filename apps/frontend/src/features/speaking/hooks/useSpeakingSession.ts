/**
 * @file features/speaking/hooks/useSpeakingSession.ts
 * @description Speaking practice session state and scoring orchestration at
 * `/speak` (Epic 31 Story 31-7; README Design note §1).
 *
 * Owns the format from `?format=` (`shadowing` default, `read-aloud`), the
 * prompt list from `GET /v1/foundations/data/pinyin-tones`, the current prompt
 * index, the take (ephemeral, never retained after discard), the scoring POST
 * (idempotency key = take id, UI-FIX-07 retry of the same take with the same
 * key), the server verdict, the server-reported guest quota state, and the
 * single primary CTA for the `CompletionSlot`.
 *
 * Nothing here computes a pass or a score: the verdict is the server's
 * `PitchVerdict`; the overall pass/fail box variant only reads the server's
 * per-syllable verdicts. No component calls the API directly — this hook talks
 * to `speakingService` only.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { RefObject } from "react";
import { useNavigate } from "react-router-dom";
import type { PitchRecorderError, PitchTake, PitchVerdict } from "shared/components";
import { library_foundations, SEARCH_PARAMS } from "shared/constants";
import { useSearchParamState } from "shared/hooks";
import { toNormalizedError } from "shared/api";
import {
  BACK_TO_LEARN_LABEL,
  DEFAULT_SPEAKING_FORMAT,
  EMPTY_PROMPTS_TITLE,
  LOAD_ERROR_FALLBACK,
  NEXT_PROMPT_LABEL,
  QUOTA_EXHAUSTED_TITLE,
  SCORING_STATUS,
  SCORE_LABEL,
  parseSpeakingFormat,
  speakingEyebrow,
  speakingFormatCopy,
} from "../constants";
import {
  getSpeakingPrompts,
  mapSpeakingError,
  submitSpeakingAttempt,
} from "../services/speakingService";
import type {
  SpeakingFormat,
  SpeakingPrimaryAction,
  SpeakingPrompt,
  SpeakingQuotaState,
} from "../types";

type LoadState = "loading" | "ready" | "error";

export type UseSpeakingSessionResult = {
  format: SpeakingFormat;
  formatLabel: string;
  loadState: LoadState;
  loadError: string | null;
  prompts: SpeakingPrompt[];
  promptIndex: number;
  prompt: SpeakingPrompt | null;
  isLastPrompt: boolean;
  eyebrow: string | undefined;
  headerTitle: string;
  instruction: string;
  progressValue: number;
  announcement: string;
  take: PitchTake | null;
  evaluating: boolean;
  verdict: PitchVerdict | null;
  recorderError: PitchRecorderError | null;
  quota: SpeakingQuotaState | null;
  quotaExhausted: boolean;
  canScore: boolean;
  primaryAction: SpeakingPrimaryAction;
  focusAnchorRef: RefObject<HTMLSpanElement | null>;
  handleReload: () => void;
  handleTake: (take: PitchTake) => void;
  handleScore: () => void;
  handleRetryScoring: () => void;
  handleDiscard: () => void;
  handleNext: () => void;
  handleExit: () => void;
};

function buildAnnouncement(input: {
  eyebrow: string | undefined;
  prompt: SpeakingPrompt | null;
  formatLabel: string;
  instruction: string;
  evaluating: boolean;
  verdict: PitchVerdict | null;
  quotaExhausted: boolean;
}): string {
  if (!input.prompt) return `${input.formatLabel}. ${EMPTY_PROMPTS_TITLE}`;
  const parts = [`${input.eyebrow}: ${input.prompt.chinese}`, input.instruction];
  if (input.evaluating) parts.push(SCORING_STATUS);
  if (input.verdict) parts.push(input.verdict.summary);
  if (input.quotaExhausted) parts.push(QUOTA_EXHAUSTED_TITLE);
  return parts.join(". ");
}

export function useSpeakingSession(): UseSpeakingSessionResult {
  const navigate = useNavigate();
  const [format] = useSearchParamState<SpeakingFormat>(SEARCH_PARAMS.format, {
    defaultValue: DEFAULT_SPEAKING_FORMAT,
    parse: parseSpeakingFormat,
  });

  const [loadState, setLoadState] = useState<LoadState>("loading");
  const [loadError, setLoadError] = useState<string | null>(null);
  const [prompts, setPrompts] = useState<SpeakingPrompt[]>([]);
  const [promptIndex, setPromptIndex] = useState(0);
  const [take, setTake] = useState<PitchTake | null>(null);
  const [evaluating, setEvaluating] = useState(false);
  const [verdict, setVerdict] = useState<PitchVerdict | null>(null);
  const [recorderError, setRecorderError] = useState<PitchRecorderError | null>(null);
  const [quota, setQuota] = useState<SpeakingQuotaState | null>(null);

  const loadGenerationRef = useRef(0);
  const submittingRef = useRef(false);
  const focusAnchorRef = useRef<HTMLSpanElement>(null);
  const promptsRef = useRef(prompts);
  promptsRef.current = prompts;
  const formatRef = useRef(format);
  formatRef.current = format;
  const promptIndexRef = useRef(promptIndex);
  promptIndexRef.current = promptIndex;
  const previousPromptIndexRef = useRef(promptIndex);
  const previousVerdictRef = useRef<PitchVerdict | null>(verdict);

  const load = useCallback(async () => {
    const generation = loadGenerationRef.current + 1;
    loadGenerationRef.current = generation;
    setLoadState("loading");
    setLoadError(null);
    try {
      const fetched = await getSpeakingPrompts();
      if (generation !== loadGenerationRef.current) return;
      setPrompts(fetched);
      setPromptIndex(0);
      setTake(null);
      setVerdict(null);
      setRecorderError(null);
      setQuota(null);
      setLoadState("ready");
    } catch (err) {
      if (generation !== loadGenerationRef.current) return;
      const normalized = toNormalizedError(err, LOAD_ERROR_FALLBACK);
      setLoadError(normalized.message || LOAD_ERROR_FALLBACK);
      setLoadState("error");
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  // Focus moves to the sr-only prompt anchor on prompt advance and after
  // scoring — never on initial mount (same pattern as `ToneGateWizard`).
  useEffect(() => {
    const promptChanged = previousPromptIndexRef.current !== promptIndex;
    const verdictArrived = previousVerdictRef.current === null && verdict !== null;
    previousPromptIndexRef.current = promptIndex;
    previousVerdictRef.current = verdict;
    if (promptChanged || verdictArrived) focusAnchorRef.current?.focus();
  }, [promptIndex, verdict]);

  const runAttempt = useCallback(async (attemptTake: PitchTake, idempotencyKey: string) => {
    if (submittingRef.current) return;
    const promptList = promptsRef.current;
    const index = promptIndexRef.current;
    const current = promptList[index];
    if (!current) return;
    submittingRef.current = true;
    setEvaluating(true);
    setRecorderError(null);
    try {
      const response = await submitSpeakingAttempt({
        format: formatRef.current,
        promptId: current.id,
        promptIndex: index,
        totalPrompts: promptList.length,
        take: attemptTake,
        idempotencyKey,
      });
      if (promptIndexRef.current !== index || promptsRef.current[index]?.id !== current.id) {
        return;
      }
      if (response.status === "self_check") {
        // Guest quota exhausted: server made 0 scoring calls, next step only.
        setQuota({
          message: response.quotaState ?? null,
          exhausted: true,
          nextStep: response.nextStep,
        });
        setVerdict(response.verdict ?? null);
        return;
      }
      setVerdict(response.verdict);
      if (response.quotaState != null) {
        setQuota({ message: response.quotaState, exhausted: false, nextStep: null });
      }
    } catch (err) {
      if (promptIndexRef.current !== index) return;
      setRecorderError(mapSpeakingError(err));
    } finally {
      submittingRef.current = false;
      setEvaluating(false);
    }
  }, []);

  const handleTake = useCallback((nextTake: PitchTake) => {
    setTake(nextTake);
    setVerdict(null);
    setRecorderError(null);
  }, []);

  const quotaExhausted = quota?.exhausted ?? false;

  const handleScore = useCallback(() => {
    if (!take || quotaExhausted) return;
    void runAttempt(take, take.takeId);
  }, [quotaExhausted, runAttempt, take]);

  /** UI-FIX-07 retry: re-POST the same take with the same Idempotency-Key (F-08). */
  const handleRetryScoring = useCallback(() => {
    if (!take || quotaExhausted) return;
    void runAttempt(take, take.takeId);
  }, [quotaExhausted, runAttempt, take]);

  const handleDiscard = useCallback(() => {
    setTake(null);
    setVerdict(null);
    setRecorderError(null);
  }, []);

  const handleExit = useCallback(() => {
    navigate(library_foundations);
  }, [navigate]);

  const handleNext = useCallback(() => {
    if (evaluating) return;
    if (!verdict) return;
    if (promptIndex >= prompts.length - 1) {
      navigate(library_foundations);
      return;
    }
    setPromptIndex(promptIndex + 1);
    setTake(null);
    setVerdict(null);
    setRecorderError(null);
  }, [evaluating, navigate, promptIndex, prompts.length, verdict]);

  const prompt = prompts[promptIndex] ?? null;
  const formatCopy = speakingFormatCopy(format);
  const eyebrow = prompt ? speakingEyebrow(format, promptIndex, prompts.length) : undefined;
  const instruction = formatCopy.instruction;
  const headerTitle = prompt ? prompt.chinese : formatCopy.label;
  const progressValue = prompts.length > 0 ? ((promptIndex + 1) / prompts.length) * 100 : 0;
  const isLastPrompt = prompts.length > 0 && promptIndex >= prompts.length - 1;
  const canScore =
    prompt !== null && take !== null && verdict === null && !evaluating && !quotaExhausted;

  const announcement = buildAnnouncement({
    eyebrow,
    prompt,
    formatLabel: formatCopy.label,
    instruction,
    evaluating,
    verdict,
    quotaExhausted,
  });

  const primaryAction = useMemo<SpeakingPrimaryAction>(() => {
    if (!prompt) {
      return {
        label: BACK_TO_LEARN_LABEL,
        disabled: false,
        loading: false,
        onClick: handleExit,
      };
    }
    if (verdict !== null) {
      if (isLastPrompt) {
        return {
          label: BACK_TO_LEARN_LABEL,
          disabled: false,
          loading: false,
          onClick: handleExit,
        };
      }
      return {
        label: NEXT_PROMPT_LABEL,
        disabled: false,
        loading: false,
        onClick: handleNext,
      };
    }
    return {
      label: SCORE_LABEL,
      disabled: !canScore,
      loading: evaluating,
      onClick: handleScore,
    };
  }, [canScore, evaluating, handleExit, handleNext, handleScore, isLastPrompt, prompt, verdict]);

  return {
    format,
    formatLabel: formatCopy.label,
    loadState,
    loadError,
    prompts,
    promptIndex,
    prompt,
    isLastPrompt,
    eyebrow,
    headerTitle,
    instruction,
    progressValue,
    announcement,
    take,
    evaluating,
    verdict,
    recorderError,
    quota,
    quotaExhausted,
    canScore,
    primaryAction,
    focusAnchorRef,
    handleReload: () => void load(),
    handleTake,
    handleScore,
    handleRetryScoring,
    handleDiscard,
    handleNext,
    handleExit,
  };
}
