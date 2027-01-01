/**
 * Speaking guardrail constants (Epic 37 / Story 37-1).
 *
 * Seam contract shared by the backend module and the frontend: the weekly
 * target floor, the prompt length, the topic prompts, the outbound tutor links
 * and the pure UTC ISO-week key. Dependency-free by rule.
 */

/** Weekly spoken-output target floor, in minutes (never overridden below this). */
export const SPEAKING_TARGET_FLOOR_MINUTES = 60;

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

/**
 * Short phrase prompts (Epic 56 / Story 56-2). `wordIds` are `Word.id`s in sentence order; the
 * server derives the heard/said words from them, never from the client.
 */
export const SPEAKING_PHRASE_PROMPTS = Object.freeze([
  Object.freeze({
    id: "meet-family",
    title: "Meet the family",
    hanzi: "叔叔阿姨好！",
    pinyin: "shūshu āyí hǎo",
    english: "Hello, uncle and aunt.",
    minutes: 5,
    wordIds: Object.freeze(["w_02908", "w_02246", "w_00138"]),
  }),
  Object.freeze({
    id: "thank-teacher",
    title: "Thank a teacher",
    hanzi: "谢谢老师！",
    pinyin: "xièxie lǎoshī",
    english: "Thank you, teacher.",
    minutes: 5,
    wordIds: Object.freeze(["w_00410", "w_00209"]),
  }),
  Object.freeze({
    id: "ask-name",
    title: "Ask a name",
    hanzi: "你叫什么名字？",
    pinyin: "nǐ jiào shénme míngzi",
    english: "What is your name?",
    minutes: 5,
    wordIds: Object.freeze(["w_00271", "w_00176", "w_00328", "w_00245"]),
  }),
  Object.freeze({
    id: "offer-tea",
    title: "Offer tea",
    hanzi: "请喝茶。",
    pinyin: "qǐng hē chá",
    english: "Please have some tea.",
    minutes: 5,
    wordIds: Object.freeze(["w_00296", "w_00144", "w_00036"]),
  }),
  Object.freeze({
    id: "weather",
    title: "The weather",
    hanzi: "今天天气很热。",
    pinyin: "jīntiān tiānqì hěn rè",
    english: "It is very hot today.",
    minutes: 5,
    wordIds: Object.freeze(["w_00181", "w_00360", "w_00146", "w_00304"]),
  }),
  Object.freeze({
    id: "ask-price",
    title: "Ask a price",
    hanzi: "这个多少钱？",
    pinyin: "zhège duōshao qián",
    english: "How much is this?",
    minutes: 5,
    wordIds: Object.freeze(["w_11097", "w_00095", "w_00294"]),
  }),
  Object.freeze({
    id: "goodbye",
    title: "Say goodbye",
    hanzi: "明天见！",
    pinyin: "míngtiān jiàn",
    english: "See you tomorrow.",
    minutes: 5,
    wordIds: Object.freeze(["w_00248", "w_00173"]),
  }),
  Object.freeze({
    id: "who-you-are",
    title: "Say who you are",
    hanzi: "我是学生。",
    pinyin: "wǒ shì xuésheng",
    english: "I am a student.",
    minutes: 5,
    wordIds: Object.freeze(["w_00380", "w_00337", "w_00419"]),
  }),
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
