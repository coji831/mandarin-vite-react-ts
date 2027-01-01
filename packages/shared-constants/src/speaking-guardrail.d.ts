export declare const SPEAKING_TARGET_FLOOR_MINUTES: 60;
export declare const SPEAKING_PROMPT_MINUTES: 15;
export declare const SPEAKING_TARGET_MAX_MINUTES: 1200;

export declare const SPEAKING_SESSION_TYPES: {
  readonly PROMPT: "prompt";
  readonly EXTERNAL: "external";
};

export interface SpeakingPrompt {
  readonly id: string;
  readonly hskLevel: 1 | 2;
  readonly topic: string;
}

export interface SpeakingTutorLink {
  readonly id: string;
  readonly label: string;
  readonly url: string;
}

export interface SpeakingPhrasePrompt {
  readonly id: string;
  readonly title: string;
  readonly hanzi: string;
  readonly pinyin: string;
  readonly english: string;
  readonly minutes: 5;
  readonly wordIds: readonly string[];
}

export declare const SPEAKING_PHRASE_PROMPTS: readonly SpeakingPhrasePrompt[];
export declare const SPEAKING_PROMPTS: readonly SpeakingPrompt[];
export declare const SPEAKING_TUTOR_LINKS: readonly SpeakingTutorLink[];

/** UTC ISO-8601 week key, `YYYY-Www` (Monday start). Throws RangeError on an invalid date. */
export declare function isoWeekKey(date: Date | number | string): string;
