/**
 * @file apps/backend/src/modules/quiz/strategies/ComprehensionQuizStrategy.ts
 * @description Template-based comprehension question generator from passage sentences.
 * Generates 5 questions by extracting subjects/verbs/objects from passage
 * sentences using Chinese text patterns. Distractors drawn from other elements
 * in the same passage. No LLM dependency.
 *
 * Story 21.9: Phase Gate Calibration
 * Story 35-11: at least one typed question (`answerMode: "typed"` +
 * `acceptedAnswers`, last slot); generation is deterministic for a passage so
 * `QuizService.submitAnswer` can re-derive the exact question by index and
 * grade a typed answer against the strategy's truth. Multiple-choice questions
 * are unchanged. When a sentence yields no extractable element, a fallback
 * typed prompt is built from that same sentence.
 */

import { GATE_THRESHOLDS } from "../../../config/gate-thresholds.js";
import type { ComprehensionPassage } from "../types/index.js";
import { buildAcceptedComprehensionAnswers } from "../utils/comprehension-answer.js";

// ── Types ───────────────────────────────────────────────────────────────────

export type ComprehensionQuestionType = "subject" | "action" | "location" | "object" | "sentence";

export interface ComprehensionQuestion {
  id: string;
  type: ComprehensionQuestionType;
  question: string;
  sentence: string;
  correctAnswer: string;
  choices: string[];
  correctIndex: number;
  answerMode?: "choice" | "typed";
  acceptedAnswers?: string[];
}

/**
 * Represents an extractable element from a sentence.
 */
interface SentenceElement {
  text: string;
  type: "subject" | "verb" | "object" | "location" | "other";
}

type RandomSource = () => number;

// ── Deterministic RNG ───────────────────────────────────────────────────────
// Generation must be deterministic for the same passage: `submitAnswer`
// regenerates the question list from the attempt's `passageId` and grades the
// typed answer at `questionIndex` against the same `acceptedAnswers`.

function hashSeed(value: string): number {
  let hash = 2166136261;
  for (let i = 0; i < value.length; i++) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function createSeededRandom(seed: number): RandomSource {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function seededShuffle<T>(array: T[], random: RandomSource): T[] {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

// ── Helpers ─────────────────────────────────────────────────────────────────

/**
 * Roughly extract potential "elements" from a Chinese sentence based on
 * common grammatical patterns. This is a heuristic — not NLP.
 *
 * Patterns matched:
 * - "S 是 O" → subject = S, object = O
 * - "S V O" → verb = V, object = O
 * - "在 L" → location = L
 * - "S 有 O" → subject = S, object = O
 * - "S 很 Adj" → subject = S, verb = Adj
 * - "S 也/都/还 V" → subject = S, verb = V
 */
function extractElements(sentence: string): SentenceElement[] {
  const elements: SentenceElement[] = [];
  const text = sentence.trim();

  // Split by common punctuation to get clauses
  const clauses = text.split(/[,，。！？、；;：:\n]/).filter(Boolean);

  for (const clause of clauses) {
    const trimmed = clause.trim();
    if (!trimmed) continue;

    // Try to extract based on patterns
    // Pattern: X 是 Y (X is Y)
    const shiMatch = trimmed.match(/^(.{1,20})是(.{1,20})$/);
    if (shiMatch) {
      elements.push({ text: shiMatch[1].trim(), type: "subject" });
      elements.push({ text: shiMatch[2].trim(), type: "object" });
      continue;
    }

    // Pattern: X 有 Y (X has Y)
    const youMatch = trimmed.match(/^(.{1,20})有(.{1,20})$/);
    if (youMatch) {
      elements.push({ text: youMatch[1].trim(), type: "subject" });
      elements.push({ text: youMatch[2].trim(), type: "object" });
      continue;
    }

    // Pattern: 在 L (at/in location) — look for location phrases
    const zaiMatch = trimmed.match(/在(.{1,30})/);
    if (zaiMatch) {
      elements.push({ text: zaiMatch[1].trim(), type: "location" });
    }

    // Pattern: X 很 Adj (X is very Adj)
    const henMatch = trimmed.match(/^(.{1,15})很(.{2,10})$/);
    if (henMatch) {
      elements.push({ text: henMatch[1].trim(), type: "subject" });
      elements.push({ text: henMatch[2].trim(), type: "verb" });
      continue;
    }

    // Pattern: X V O — extract first few chars as likely subject
    // For short sentences, treat first 1-3 chars as subject
    if (trimmed.length >= 4) {
      // Likely subject: first 1-3 characters (typically a noun/pronoun)
      const firstChars = trimmed.slice(0, Math.min(3, trimmed.length));
      elements.push({ text: firstChars, type: "subject" });

      // Likely verb/object: remaining text
      const rest = trimmed.slice(Math.min(3, trimmed.length));
      if (rest.length >= 2) {
        // Try to identify a verb (often 1-2 chars)
        const verb = rest.slice(0, Math.min(2, rest.length));
        elements.push({ text: verb, type: "verb" });
      }
    }
  }

  return elements;
}

/**
 * Build a question based on the sentence's subject element.
 */
function buildSubjectQuestion(
  sentence: { index: number; text: string },
  elements: SentenceElement[],
  distractorPool: string[],
  index: number,
  random: RandomSource,
): ComprehensionQuestion | null {
  const subject = elements.find((e) => e.type === "subject" && e.text.trim().length >= 1);
  if (!subject) return null;

  const answer = subject.text.trim();
  const distractors = pickDistractors(distractorPool, 3, answer, random);
  const choices = seededShuffle([answer, ...distractors], random);
  const correctIndex = choices.indexOf(answer);

  return {
    id: `comp-q-subject-${index}`,
    type: "subject",
    question: `Who or what is this sentence about?`,
    sentence: sentence.text,
    correctAnswer: answer,
    choices,
    correctIndex,
    answerMode: "choice",
  };
}

/**
 * Build a question based on the sentence's verb/action element.
 */
function buildActionQuestion(
  sentence: { index: number; text: string },
  elements: SentenceElement[],
  distractorPool: string[],
  index: number,
  random: RandomSource,
): ComprehensionQuestion | null {
  const verb = elements.find((e) => e.type === "verb" && e.text.trim().length >= 1);
  if (!verb) return null;

  const answer = verb.text.trim();
  const distractors = pickDistractors(distractorPool, 3, answer, random);
  const choices = seededShuffle([answer, ...distractors], random);
  const correctIndex = choices.indexOf(answer);

  return {
    id: `comp-q-action-${index}`,
    type: "action",
    question: `What action is described in this sentence?`,
    sentence: sentence.text,
    correctAnswer: answer,
    choices,
    correctIndex,
    answerMode: "choice",
  };
}

/**
 * Build a question based on the sentence's location element.
 */
function buildLocationQuestion(
  sentence: { index: number; text: string },
  elements: SentenceElement[],
  distractorPool: string[],
  index: number,
  random: RandomSource,
): ComprehensionQuestion | null {
  const location = elements.find((e) => e.type === "location" && e.text.trim().length >= 1);
  if (!location) return null;

  const answer = location.text.trim();
  const distractors = pickDistractors(distractorPool, 3, answer, random);
  const choices = seededShuffle([answer, ...distractors], random);
  const correctIndex = choices.indexOf(answer);

  return {
    id: `comp-q-location-${index}`,
    type: "location",
    question: `Where does this sentence take place?`,
    sentence: sentence.text,
    correctAnswer: answer,
    choices,
    correctIndex,
    answerMode: "choice",
  };
}

/**
 * Build a question based on the sentence's object element.
 */
function buildObjectQuestion(
  sentence: { index: number; text: string },
  elements: SentenceElement[],
  distractorPool: string[],
  index: number,
  random: RandomSource,
): ComprehensionQuestion | null {
  const object = elements.find((e) => e.type === "object" && e.text.trim().length >= 1);
  if (!object) return null;

  const answer = object.text.trim();
  const distractors = pickDistractors(distractorPool, 3, answer, random);
  const choices = seededShuffle([answer, ...distractors], random);
  const correctIndex = choices.indexOf(answer);

  return {
    id: `comp-q-object-${index}`,
    type: "object",
    question: `What is being described or mentioned in this sentence?`,
    sentence: sentence.text,
    correctAnswer: answer,
    choices,
    correctIndex,
    answerMode: "choice",
  };
}

/** Priority order for the element a typed question asks the learner to type. */
const TYPED_ELEMENT_PROMPTS: Array<{
  elementType: SentenceElement["type"];
  type: Exclude<ComprehensionQuestionType, "sentence">;
  prompt: string;
}> = [
  {
    elementType: "subject",
    type: "subject",
    prompt: "Type who or what this sentence is about.",
  },
  {
    elementType: "location",
    type: "location",
    prompt: "Type where this sentence takes place.",
  },
  {
    elementType: "object",
    type: "object",
    prompt: "Type what is described or mentioned in this sentence.",
  },
  {
    elementType: "verb",
    type: "action",
    prompt: "Type the action described in this sentence.",
  },
];

function stripTrailingPunctuation(value: string): string {
  return value.replace(/[，。！？、；：,.!?;:\s]+$/g, "");
}

/**
 * Build the typed question. Uses an extractable sentence element when one
 * exists; otherwise falls back to a transcription prompt built from the SAME
 * sentence so a typed question always exists.
 */
function buildTypedQuestion(
  sentence: { index: number; text: string },
  elements: SentenceElement[],
  index: number,
): ComprehensionQuestion {
  for (const spec of TYPED_ELEMENT_PROMPTS) {
    const element = elements.find((e) => e.type === spec.elementType && e.text.trim().length > 0);
    if (!element) continue;

    const correctAnswer = element.text.trim();
    return {
      id: `comp-q-typed-${index}`,
      type: spec.type,
      question: spec.prompt,
      sentence: sentence.text,
      correctAnswer,
      choices: [],
      correctIndex: -1,
      answerMode: "typed",
      acceptedAnswers: buildAcceptedComprehensionAnswers([correctAnswer]),
    };
  }

  const correctAnswer = sentence.text.trim();
  return {
    id: `comp-q-typed-${index}`,
    type: "sentence",
    question: "Type the sentence exactly as shown.",
    sentence: sentence.text,
    correctAnswer,
    choices: [],
    correctIndex: -1,
    answerMode: "typed",
    acceptedAnswers: buildAcceptedComprehensionAnswers([
      correctAnswer,
      stripTrailingPunctuation(correctAnswer),
    ]),
  };
}

/**
 * Pick N random distinct items from an array, excluding specified items.
 */
function pickDistractors(
  pool: string[],
  n: number,
  exclude: string,
  random: RandomSource,
): string[] {
  const filtered = pool.filter((item) => item !== exclude);
  return seededShuffle(filtered, random).slice(0, n);
}

interface ComprehensionBuilder {
  type: "subject" | "action" | "location" | "object";
  build: (
    sentence: { index: number; text: string },
    elements: SentenceElement[],
    distractorPool: string[],
    index: number,
    random: RandomSource,
  ) => ComprehensionQuestion | null;
}

const QUESTION_BUILDERS: ComprehensionBuilder[] = [
  { type: "subject", build: buildSubjectQuestion },
  { type: "action", build: buildActionQuestion },
  { type: "location", build: buildLocationQuestion },
  { type: "object", build: buildObjectQuestion },
];

// ── Strategy Factory ────────────────────────────────────────────────────────

/**
 * ComprehensionQuizStrategy
 * Generates comprehension questions from passage sentences using
 * template-based pattern matching. No LLM dependency.
 */
export const comprehensionQuizStrategy = {
  type: "comprehension",
  questionCount: GATE_THRESHOLDS.COMPREHENSION_QUESTION_COUNT,
  passThreshold: GATE_THRESHOLDS.COMPREHENSION_QUIZ_MIN_SCORE,
  timeLimitMinutes: 10,

  /**
   * Generate comprehension questions from a passage.
   * @param userId - User ID (unused in template-based generation)
   * @param passage - Optional passage record to generate questions from
   */
  async generateQuestions(
    userId?: string,
    passage?: ComprehensionPassage,
  ): Promise<ComprehensionQuestion[]> {
    if (!passage) {
      throw new Error("ComprehensionQuizStrategy requires a passage to generate questions");
    }

    const sentences = (passage.content?.sentences ?? []).filter(
      (sentence) => typeof sentence?.text === "string" && sentence.text.trim().length > 0,
    );

    if (sentences.length === 0) {
      throw new Error("Passage has no sentences to generate questions from");
    }

    // Deterministic seed for the passage (id when present; content otherwise)
    // so re-generation in `QuizService.submitAnswer` yields the same question
    // at the same index with the same accepted answers.
    const seedSource = passage.id
      ? `${passage.id}:${sentences.map((s) => s.text).join("|")}`
      : sentences.map((s) => s.text).join("|");
    const random = createSeededRandom(hashSeed(seedSource));

    const orderedSentences = seededShuffle(sentences, random);

    // Pre-compute distractor pool from all sentences
    const allElements: SentenceElement[] = [];
    for (const sentence of orderedSentences) {
      allElements.push(...extractElements(sentence.text));
    }
    const uniqueDistractorPool = [
      ...new Set(allElements.map((e) => e.text.trim()).filter((t) => t.length >= 1)),
    ];

    const questionCount = GATE_THRESHOLDS.COMPREHENSION_QUESTION_COUNT;
    // The last slot is always the typed question (Story 35-11, D9).
    const mcTarget = Math.max(0, questionCount - 1);

    const questions: ComprehensionQuestion[] = [];
    const usedBuildersBySentence = new Map<string, Set<string>>();

    // Multiple-choice questions: one builder per sentence per round, cycling
    // through the builder types so a passage with fewer sentences still yields
    // as many distinct MC questions as it can.
    for (let round = 0; round < QUESTION_BUILDERS.length && questions.length < mcTarget; round++) {
      for (
        let sentenceIndex = 0;
        sentenceIndex < orderedSentences.length && questions.length < mcTarget;
        sentenceIndex++
      ) {
        const sentence = orderedSentences[sentenceIndex];
        const elements = extractElements(sentence.text);
        const used = usedBuildersBySentence.get(sentence.text) ?? new Set<string>();
        usedBuildersBySentence.set(sentence.text, used);

        const offset = (sentenceIndex + round) % QUESTION_BUILDERS.length;
        const rotatedBuilders = [
          ...QUESTION_BUILDERS.slice(offset),
          ...QUESTION_BUILDERS.slice(0, offset),
        ];

        for (const builder of rotatedBuilders) {
          if (used.has(builder.type)) continue;
          const question = builder.build(
            sentence,
            elements,
            uniqueDistractorPool,
            questions.length,
            random,
          );
          if (question) {
            used.add(builder.type);
            questions.push(question);
            break;
          }
        }
      }
    }

    // Fewer usable sentences than slots: fill remaining MC slots with typed
    // fallback prompts built from the same passage sentences so the quiz always
    // has `QUESTION_COUNT` questions and at least one typed answer.
    while (questions.length < mcTarget) {
      const sentence = orderedSentences[questions.length % orderedSentences.length];
      questions.push(
        buildTypedQuestion(sentence, extractElements(sentence.text), questions.length),
      );
    }

    // Last slot: typed question. Uses the 5th sentence when the passage has
    // one, otherwise the last usable sentence; the builder itself falls back to
    // a transcription prompt built from that sentence when no element exists.
    const typedSentence =
      orderedSentences[Math.min(mcTarget, orderedSentences.length - 1)] ?? orderedSentences[0];
    questions.push(
      buildTypedQuestion(typedSentence, extractElements(typedSentence.text), questions.length),
    );

    return questions;
  },
};
