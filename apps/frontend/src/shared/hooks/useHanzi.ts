/**
 * @file apps/frontend/src/shared/hooks/useHanzi.ts
 * @description Render-time script conversion for painted text (Story 49-3). Never pass the result to
 * ids, keys, URLs, API bodies, audio or grading.
 */
import { useMemo } from "react";
import type { ScriptPreference } from "@mandarin/shared-types";
import { toAnswer, toCanonical, toRadical, toTraditional } from "../script/convert";
import { useScriptStore } from "../store/scriptStore";

export interface UseHanziResult {
  /** The chosen script, which may be ahead of the map download. */
  script: ScriptPreference;
  /** `zh-Hant` once text is actually converted; put it on converted Chinese-only elements. */
  lang: "zh-Hant" | undefined;
  /** Simplified text as displayed. */
  text: (value: string) => string;
  /** A radical or component glyph as displayed. */
  radical: (value: string) => string;
  /** Text the learner typed or picked, back in the simplified form that is graded and stored. */
  canonical: (value: string) => string;
  /**
   * A typed answer to submit for grading: the expected answer it spells in traditional characters,
   * else `canonical(typed)`.
   */
  answer: (typed: string, expected: readonly string[]) => string;
}

const identity = (value: string): string => value;

/** All converters are identity functions while simplified or until the map has loaded. */
export function useHanzi(): UseHanziResult {
  const script = useScriptStore((state) => state.script);
  const map = useScriptStore((state) => state.map);

  return useMemo(() => {
    const active = script === "traditional" ? map : null;
    if (!active) {
      return {
        script,
        lang: undefined,
        text: identity,
        radical: identity,
        canonical: identity,
        answer: identity,
      };
    }
    return {
      script,
      lang: "zh-Hant",
      text: (value) => toTraditional(value, active),
      radical: (value) => toRadical(value, active),
      canonical: (value) => toCanonical(value, active),
      answer: (typed, expected) => toAnswer(typed, expected, active),
    };
  }, [script, map]);
}
