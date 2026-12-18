/**
 * engine.ts
 * Phase 1 Gate Quiz — Strategy pattern types for quiz engine
 *
 * Defines the QuizStrategy interface and related types used by
 * the strategy-based quiz engine to support multiple quiz modes.
 *
 * Story 35-4: `QuizQuestion` carries the optional quiz-failure → review hints
 * (`failedItemType`/`failedItemId`) a question may ship with.
 * Story 35-12: adds the `comprehension` strategy id + comprehension wire fields
 * (`answerMode`, `acceptedAnswers`, prompt/sentence/choices) and the optional
 * `passageId`/`feedbackFor` strategy contract.
 */

/** Supported quiz strategy types */
export type StrategyType =
  | "audio-to-pinyin"
  | "audio-to-tone"
  | "audio-to-pinyin-tone"
  | "ime-simulator"
  | "radical-gate"
  // Epic 26 practice formats (§26.4.1). The backend union is the superset and
  // records both sides in `modules/quiz/types/quiz.ts` — keep the two in step.
  | "cloze"
  | "sentence-building"
  | "listening-dictation"
  | "tone-judgment"
  // Epic 35 / Story 35-12: passage comprehension quiz (typed + choice).
  | "comprehension";

/** Phase machine: LOADING → QUESTION → INPUT → FEEDBACK → RESULTS */
export type QuizPhase = "LOADING" | "QUESTION" | "INPUT" | "FEEDBACK" | "RESULTS" | "ERROR";

/** An option in a multiple-choice quiz question */
export interface QuizOption {
  glyph: string;
  meaning: string;
  id: string;
}

/**
 * Canonical `SRS_ITEM_TYPES` members a quiz question may carry as a
 * quiz-failure → review hint (Epic 35 / Story 35-4, D8).
 *
 * Declared as a closed tuple so `QuizFailedItemType` is a literal union, and
 * kept in step with `@mandarin/shared-constants` `SRS_ITEM_TYPES` (the wire
 * validator's closed set) by `types/__tests__/engine.test.ts`.
 */
export const QUIZ_FAILED_ITEM_TYPES = [
  "pinyin-syllable",
  "tone-syllable",
  "radical",
  "character-radical",
  "word",
] as const;

/** A canonical `SRS_ITEM_TYPES` member carried as a quiz-failure hint. */
export type QuizFailedItemType = (typeof QUIZ_FAILED_ITEM_TYPES)[number];

/** A single question within a strategy-based quiz session */
export interface QuizQuestion {
  id: string;
  audioKey: string; // e.g., "bā" — for TTS
  /**
   * @deprecated Tri-modal field — use `expectedPinyin` (audio-to-pinyin-tone),
   * `correctOptionId` (radical-gate), or `correctGlyph` (ime-simulator). Kept
   * as the WIRE name (backend payload unchanged — do not rename).
   */
  correctPinyin: string; // pinyin without tone marks for comparison (or correct option ID for MC)
  correctTone: number; // 0-4 (0=neutral)
  category: string; // e.g., "pinyin" | "tones" | "pairs" | "rules" | "ime" | "radical-core-lockdown" | "radical-predictor"
  displayPinyin?: string; // pinyin WITH tone marks
  character?: string | null; // Chinese character for TTS (e.g., "八")
  meaning?: string | null; // English meaning of the character
  options?: QuizOption[]; // Multiple-choice options (for radical strategies)
  prompt?: string; // Custom prompt text (for radical predictor questions)
  /** Whether this question involves a tone sandhi pattern */
  isSandhiQuestion?: boolean;
  /** The sandhi rule pattern (e.g., "3-3") */
  sandhiRule?: string;
  /** Audio-to-pinyin-tone: expected pinyin string (marks/digits tolerated for grading). */
  expectedPinyin?: string;
  /** Radical-gate: the correct multiple-choice option id. */
  correctOptionId?: string;
  /** IME-simulator: the expected Hanzi glyph. */
  correctGlyph?: string;

  // ── Epic 26 practice formats (§26.4.2) — flat optional wire fields ──
  /** cloze / sentence-building: the anchored grammar pattern's name. */
  patternName?: string;
  /** cloze: the pattern's structure line. */
  patternStructure?: string;
  /** cloze: the pattern's authored explanation. */
  explanation?: string;
  /** cloze / sentence-building / tone-judgment: the anchored example sentence. */
  chinese?: string;
  /** cloze / sentence-building: the English gloss of the sentence. */
  english?: string;
  /** cloze: the sentence split into segments; exactly one carries `blank`. */
  segments?: QuizSegment[];
  /** cloze: index of the blanked segment. */
  blankIndex?: number;
  /** sentence-building: the shuffled word bank (a permutation of the answer). */
  tokens?: string[];
  /** sentence-building: token count of the canonical answer. */
  answerLength?: number;
  /** tone-judgment: dictionary pinyin of the whole written phrase. */
  dictionaryPinyin?: string;
  /** tone-judgment: index of the judged syllable inside `dictionaryPinyin`. */
  targetIndex?: number;
  /** tone-judgment: the glyph carrying the judged syllable. */
  targetGlyph?: string;
  /** tone-judgment: the judged syllable, tone-marked as written. */
  targetSyllable?: string;
  /** tone-judgment: dictionary tone of the judged syllable. */
  baseTone?: number;
  /** tone-judgment: the sandhi rule that applies, when one does. */
  ruleId?: string | null;
  ruleTitle?: string | null;

  // ── Epic 35 comprehension (Story 35-12) — flat optional wire fields ──
  /** comprehension: the question prompt shown to the learner. */
  question?: string;
  /** comprehension: the source sentence from the passage. */
  sentence?: string;
  /** comprehension: choice labels for a choice-mode question. */
  choices?: string[];
  /** comprehension: index of the correct choice in `choices`. */
  correctIndex?: number;
  /** comprehension: canonical correct answer text. */
  correctAnswer?: string;
  /**
   * comprehension: `"choice"` (default, rendered through `MultipleChoiceView`)
   * or `"typed"` (typed input, graded server-side against `acceptedAnswers`).
   */
  answerMode?: "choice" | "typed";
  /** comprehension: server-side grading truth for a typed question. */
  acceptedAnswers?: string[];

  // ── Epic 35 quiz-failure → review hints (Story 35-4, D8) — flat optional wire fields ──
  /**
   * Canonical `SRS_ITEM_TYPES` member to seed a review item with when this
   * question is answered incorrectly. Absent on questions that carry no hint;
   * `quizService.submitAnswer` then omits both hint fields from the body.
   */
  failedItemType?: QuizFailedItemType | null;
  /** Item id paired with `failedItemType` (all-or-neither on the wire). */
  failedItemId?: string | null;
}

/** One segment of a cloze sentence (Epic 26 §26.3.2). */
export interface QuizSegment {
  text: string;
  pinyin: string;
  blank: boolean;
}

/** Phonetic component data for a character — used for wrong-answer hints in IME simulator */
export interface PhoneticHint {
  glyph: string;
  pinyin: string;
  meaning: string;
}

/** Result of evaluating a user's answer */
export interface AnswerResult {
  correct: boolean;
  userPinyin: string;
  userTone: number;
  correctPinyin: string;
  correctTone: number;
  feedback: string;
  toneDescription: string;
  /** Character classification type (e.g., "pictograph", "phono_semantic") — used for score-by-type breakdowns */
  classification?: string;
  /** Phonetic hint data — populated after a wrong answer in IME simulator */
  phoneticHint?: PhoneticHint | null;
  /** Whether a radical hint was used for this question */
  radicalHintUsed?: boolean;
  /** Penalty applied for using radical hint (0-1) */
  penalty?: number;
}

/**
 * Quiz strategy runtime configuration fetched from backend.
 * Backend is the source of truth; strategies no longer carry these values.
 */
export interface QuizStrategyConfig {
  type: string;
  questionCount: number;
  passThreshold: number;
  timeLimitMinutes: number;
  tierRules: Record<string, { passThreshold: number }> | null;
}

/**
 * QuizStrategy interface
 * All quiz modes implement this contract to define their
 * question generation, answer evaluation, and feedback logic.
 * Numeric config (questionCount, passThreshold, timeLimitMinutes)
 * is fetched at runtime from the backend — see QuizStrategyConfig.
 */
export interface QuizStrategy {
  /** Unique identifier for this strategy */
  readonly type: StrategyType;

  /** Human-readable label */
  readonly label: string;

  /** Icon/emoji for display */
  readonly icon: string;

  /** Phase level number */
  readonly phase: number;

  /**
   * Whether the question's Chinese glyph belongs in the prompt.
   *
   * `"hide"` is required whenever the glyph IS the answer — audio→pinyin+tone
   * asks "what is this syllable", so printing the character leaks the answer
   * (rework-proposal §7). The contract lives on the strategy, not in the view,
   * because whether a glyph is a prompt or the answer is a property of the
   * exercise. The glyph still reaches `AudioPlayer` — TTS needs it either way.
   */
  readonly promptGlyph: "show" | "hide";

  /**
   * Generate questions for a session. `passageId` is required by the
   * `comprehension` strategy (Story 35-12); other formats ignore it.
   */
  generateQuestions(count?: number, passageId?: string): Promise<QuizQuestion[]>;

  /** Evaluate a user's answer and return feedback */
  evaluateAnswer(question: QuizQuestion, pinyin: string, tone: number): AnswerResult;

  /**
   * Optional: rebuild the verdict sentence from an authoritative server
   * verdict. Server-graded formats (comprehension typed) use this so the
   * announcement and feedback copy agree with the server's `correct` flag
   * rather than a local guess.
   */
  feedbackFor?(question: QuizQuestion, correct: boolean): string;
}
