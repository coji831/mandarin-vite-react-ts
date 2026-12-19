/**
 * Speaking guardrail constants (Epic 37 / Story 37-1).
 *
 * Seam contract shared by the backend module and the frontend: the fixed weekly
 * target floor, the prompt length, the topic prompts, the outbound tutor links
 * and the pure UTC ISO-week key. Dependency-free by rule.
 */

/** Weekly spoken-output target floor, in minutes (never overridden below this). */
export const SPEAKING_TARGET_FLOOR_MINUTES = 120;

/** Length of one in-app guided speaking prompt, in minutes. */
export const SPEAKING_PROMPT_MINUTES = 15;

/** Upper bound for a learner-set weekly target, in minutes. */
export const SPEAKING_TARGET_MAX_MINUTES = 1200;

/** How a logged speaking session was produced. */
export const SPEAKING_SESSION_TYPES = Object.freeze({
  PROMPT: "prompt",
  EXTERNAL: "external",
});

/** Unscripted topic prompts, HSK 1-2 vocabulary level. */
export const SPEAKING_PROMPTS = Object.freeze([
  { id: "self-intro", hskLevel: 1, topic: "Introduce yourself: name, country, job or school." },
  { id: "family", hskLevel: 1, topic: "Talk about your family: who is in it and what they do." },
  { id: "daily-routine", hskLevel: 1, topic: "Describe what you do from morning to night." },
  { id: "food", hskLevel: 1, topic: "Say what food you like and dislike, and why." },
  { id: "weather", hskLevel: 1, topic: "Describe today's weather and what you will wear." },
  {
    id: "shopping",
    hskLevel: 2,
    topic: "Describe a recent shopping trip: what you bought, how much.",
  },
  { id: "hobbies", hskLevel: 2, topic: "Talk about your hobbies and how often you do them." },
  {
    id: "weekend",
    hskLevel: 2,
    topic: "Say what you did last weekend and what you plan next weekend.",
  },
  {
    id: "home-city",
    hskLevel: 2,
    topic: "Describe your home or city: where things are and what is nearby.",
  },
  {
    id: "travel",
    hskLevel: 2,
    topic: "Tell about a place you want to visit and how you would get there.",
  },
]);

/** Plain outbound tutor links; no tracking parameter, labelled external in the UI. */
export const SPEAKING_TUTOR_LINKS = Object.freeze([
  { id: "italki", label: "iTalki", url: "https://www.italki.com/en/teachers/chinese" },
  { id: "preply", label: "Preply", url: "https://preply.com/en/online/chinese-tutors" },
]);

/**
 * UTC ISO-8601 week key, `YYYY-Www` (Monday start; week 1 holds the first Thursday).
 * @param {Date | number | string} date
 * @returns {string}
 */
export function isoWeekKey(date) {
  const source = new Date(date);
  if (Number.isNaN(source.getTime())) {
    throw new RangeError("Failed to compute ISO week key for an invalid date");
  }
  const day = new Date(
    Date.UTC(source.getUTCFullYear(), source.getUTCMonth(), source.getUTCDate()),
  );
  const weekday = day.getUTCDay() || 7; // Monday=1 .. Sunday=7
  day.setUTCDate(day.getUTCDate() + 4 - weekday); // nearest Thursday decides the ISO year
  const isoYear = day.getUTCFullYear();
  const yearStart = Date.UTC(isoYear, 0, 1);
  const week = Math.ceil(((day.getTime() - yearStart) / 86400000 + 1) / 7);
  return `${isoYear}-W${String(week).padStart(2, "0")}`;
}
