/**
 * @file e2e/screens.e2e.mjs
 * @description Epic 50 / Story 50-5: compares built screens with `docs/design/ui-redesign/wireframes.html`.
 *
 * Every epic adds its screens to `SCREENS`. What is expected of a screen (tabs, tab order, current tab,
 * Menu button, Menu entries, main button wording) is read from the wireframe figure with the same id, so
 * the list holds only the id, the address and the state. An id the wireframe does not have fails the run.
 *
 * Also checked on a phone, the frame: Menu on the title row, text-only tabs, the sheet's "Close", and a
 * full-width main button. And: no sideways scroll at 320 and 360 px, 44 px targets, and on a long page the
 * last focusable item is fully visible above the bottom bar. Each screen is saved in
 * `verification-artifacts/screens/` (ignored by git): wireframe, build, and the wireframe laid over the build.
 *
 * A difference from the wireframe (rule in docs/planning/epics-50-58.md, "Differences from the wireframe"):
 * in this epic's scope or related to it, it is fixed and gets no entry here. Otherwise the entry names one
 * reason: `epic` (a later one), `spine` (an issue in coji831/spine) or `signedOff` (the owner, with a date).
 * The overlay images are read before the merge: the checks below do not see spacing or style.
 *
 * Run with `npm run e2e --workspace=@mandarin/frontend` (starts the Vite dev server unless E2E_BASE_URL is
 * set). No backend: the API is stubbed at the network layer, including the signed-in session.
 */
import { spawn } from "node:child_process";
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { fileURLToPath, pathToFileURL } from "node:url";
import { chromium } from "playwright";

const PORT = 5197;
const BASE_URL = process.env.E2E_BASE_URL ?? `http://localhost:${PORT}`;
const WIREFRAMES = new URL("../../../docs/design/ui-redesign/wireframes.html", import.meta.url);
const SHOTS = fileURLToPath(new URL("../../../verification-artifacts/screens/", import.meta.url));

const VIEWPORTS = [
  { name: "320", width: 320, height: 640, phone: true },
  { name: "360", width: 360, height: 740, phone: true },
  { name: "desktop", width: 1280, height: 800, phone: false },
];
/** The viewport the wireframe is laid over. */
const OVERLAY = VIEWPORTS.find((v) => v.name === "360");
const TARGET_MIN = 44;
/** The epic being built. Raise it with each epic: entries waiting for it then fail until they are built. */
const EPIC = 53;
const SPINE_ISSUE = /^https:\/\/github\.com\/coji831\/spine\/issues\/\d+$/;
/** A guest page taller than a phone screen, ending in a focusable control. */
const LONG_PAGE = "/settings";

/**
 * `state.auth` is `guest` or `user`; `state.menu` opens the top menu.
 *
 * `rebuiltIn`: the tab still shows today's page, so only the shell is compared with the wireframe (the
 * size and scroll checks still cover the whole page). The owning epic removes the field.
 * `deferred`: wireframe Menu entries a later epic adds, by epic number.
 * `differs`: a difference from the wireframe, by check name, with what is built instead and its reason.
 * A `deferred` entry that has appeared, a `differs` that no longer differs, or a built value other than
 * the recorded one, fails the run.
 */
/**
 * Sentence words and the sentence's Play are the shared reader's `SentenceDisplay` controls. They are 30 to 40 px tall
 * inside a sentence (above the 24 px floor of SC 2.5.8); the reader owns the sentence and rebuilds it in epic 54.
 */
const READER_TARGETS = {
  match: /"(?:.+ — tap for word details|Play sentence \d+)" is /,
  epic: 54,
  why: "shared reader sentence controls (SentenceDisplay), rebuilt in epic 54",
};

const SCREENS = [
  {
    id: "menu",
    address: "/",
    state: { auth: "user", menu: true },
    deferred: { Feedback: 57 },
  },
  {
    id: "menu-guest",
    address: "/",
    state: { auth: "guest", menu: true },
    deferred: { Feedback: 57 },
  },
  { id: "notfound", address: "/no-such-page", state: { auth: "guest" } },
  {
    id: "today-everyday",
    address: "/",
    state: { auth: "user" },
    textDiffers: [{ text: "Speaking this week", epic: 56 }],
  },
  // Guest Today (epic 52 / story 52-5) is built: the guest `/` is compared with its frame.
  { id: "today-guest", address: "/", state: { auth: "guest" } },
  // A guest who finished the sample: the sample record is on this device.
  { id: "today-guest-done", address: "/", state: { auth: "guest", guestSample: "done" } },
  // Epic 52: the start screen, listening practice error state, guest sample and the account screens.
  { id: "start", address: "/start", state: { auth: "user" } },
  {
    id: "tone-error",
    address: "/start/tone",
    state: {
      auth: "user",
      press: ["Continue", "Continue"],
      waitForText: "We could not load the practice.",
    },
  },
  // The focus save fails on Continue: the choice is kept and the primary becomes Try again.
  {
    id: "start-savefail",
    address: "/start",
    state: { auth: "user", focusSaveFail: true, press: ["Continue"], waitForButton: "Try again" },
  },
  // Listening practice (story 52-3): the drills load from `GET /v1/tone-gate/drills`, and the pairs run in order.
  { id: "tone-intro", address: "/start/tone", state: { auth: "user", drills: true } },
  {
    id: "tone-intro-2",
    address: "/start/tone",
    state: { auth: "user", drills: true, press: ["Continue"], waitForButton: "Back" },
  },
  {
    id: "tone",
    address: "/start/tone",
    state: {
      auth: "user",
      drills: true,
      press: ["Continue", "Continue"],
      waitForText: "Listening practice: 1 of 20",
    },
  },
  // The learner picks the wrong reading of pair 1 and checks it.
  {
    id: "tone-checked",
    address: "/start/tone",
    state: {
      auth: "user",
      drills: true,
      press: ["Continue", "Continue"],
      pick: "má mā",
      waitForText: "Not quite. It was mā má.",
    },
  },
  // All 20 pairs answered; the last one is right, so the last frame offers Finish practice.
  {
    id: "tone-2",
    address: "/start/tone",
    state: {
      auth: "user",
      drills: true,
      press: ["Continue", "Continue"],
      answerAll: true,
      waitForText: "Right. It was bā bà.",
    },
  },
  { id: "guest-front", address: "/session", state: { auth: "guest" } },
  {
    id: "guest-answer",
    address: "/session",
    state: { auth: "guest", press: ["Show answer"] },
  },
  {
    id: "guest-read",
    address: "/session",
    state: { auth: "guest", press: ["Show answer", "Good"], waitForButton: "Show meaning" },
  },
  {
    id: "guest-summary",
    address: "/session",
    state: {
      auth: "guest",
      press: ["Show answer", "Good", "Finish"],
      waitForButton: "Keep these: create account",
    },
  },
  { id: "register", address: "/auth/register", state: { auth: "guest" } },
  { id: "login", address: "/auth/login", state: { auth: "guest" } },
  // A create-account request refused for a taken email (the stub answers USER_EXISTS).
  {
    id: "register-error",
    address: "/auth/register",
    state: {
      auth: "guest",
      registerError: true,
      fill: {
        Email: "learner@example.test",
        Password: "Aa1b".repeat(2).slice(0, 8),
        "Confirm password": "Aa1b".repeat(2).slice(0, 8),
      },
      submit: "Create account",
      waitForText: "That email already has an account.",
    },
  },
  // A sign-in refused for the wrong details (the stub answers INVALID_CREDENTIALS).
  {
    id: "login-error",
    address: "/auth/login",
    state: {
      auth: "guest",
      loginError: true,
      fill: { Email: "learner@example.test", Password: "Aa1b".repeat(4).slice(0, 14) },
      submit: "Sign in",
      waitForText: "That email and password do not match.",
    },
  },
  { id: "today-hsk", address: "/", state: { auth: "user", focus: "hsk", hskWords: true } },
  { id: "today-back", address: "/", state: { auth: "user", away: 3 } },
  {
    id: "today-done",
    address: "/",
    state: { auth: "user", steps: "empty", finishedToday: true },
  },
  { id: "today-loading", address: "/", state: { auth: "user", steps: "loading" } },
  { id: "today-error", address: "/", state: { auth: "user", steps: "error" } },
  { id: "today-offline", address: "/", state: { auth: "user", offline: true } },
  { id: "today-resume", address: "/", state: { auth: "user", savedRun: "answer" } },
  // Skipped first-visit steps (story 52-7): the focus note when the start question was skipped, the listening note
  // when the tone step was skipped. The focus note draws no focus toggle.
  {
    id: "today-nofocus",
    address: "/",
    state: { auth: "user", firstRun: { startSkipped: true, toneCheckSkipped: false } },
  },
  {
    id: "today-tone-reminder",
    address: "/",
    state: { auth: "user", firstRun: { startSkipped: false, toneCheckSkipped: true } },
  },
  // Signed up, but the guest sample's rating was refused on the carry (the stub answers 503 for the rating).
  { id: "today-carry-failed", address: "/", state: { auth: "user", carryFailed: true } },
  { id: "session-front", address: "/session", state: { auth: "user", focus: "hsk" } },
  {
    id: "session-answer",
    address: "/session",
    state: { auth: "user", focus: "hsk", savedRun: "answer" },
  },
  {
    id: "session-miss",
    address: "/session",
    state: { auth: "user", focus: "hsk", savedRun: "miss" },
  },
  {
    id: "session-read",
    address: "/session",
    state: { auth: "user", focus: "hsk", savedRun: "read" },
    smallTargetsLater: [READER_TARGETS],
  },
  {
    id: "session-read-rated",
    address: "/session",
    state: { auth: "user", focus: "hsk", savedRun: "readRated" },
    smallTargetsLater: [READER_TARGETS],
  },
  {
    id: "session-write",
    address: "/session",
    state: { auth: "user", focus: "hsk", savedRun: "write" },
    textDiffers: [{ text: "chá · tea", epic: 55 }],
  },
  // A write result is not saved, so it is reached by drawing a stroke and checking it.
  {
    id: "session-write-result",
    address: "/session",
    state: { auth: "user", focus: "hsk", savedRun: "write", draw: true },
    textDiffers: [
      { text: "chá · tea", epic: 55 },
      { text: "8 strokes written", epic: 55 },
      { text: "茶", epic: 55 },
    ],
  },
  {
    id: "session-sentence",
    address: "/session",
    state: { auth: "user", focus: "hsk", savedRun: "sentence" },
  },
  {
    id: "session-summary",
    address: "/session",
    state: {
      auth: "user",
      focus: "hsk",
      savedRun: "sentence",
      press: ["Finish"],
      waitForText: "about 10 words",
    },
    // The account button belongs to the guest summary (guest-summary). The signed-in summary does not show
    // it in epic 52, and the plan does not change that: owner decision, 2026-12-28.
    textDiffers: [{ text: "Save by creating an account", signedOff: "2026-12-28" }],
  },
  // Both reach their screen by a rating: the rating cannot be sent, so it is kept (save failure) or held (expired).
  {
    id: "session-savefail",
    address: "/session",
    state: {
      auth: "user",
      focus: "hsk",
      savefail: true,
      press: ["Show answer", "Good"],
      waitForButton: "Try again",
    },
  },
  {
    id: "session-expired",
    address: "/session",
    state: {
      auth: "user",
      focus: "hsk",
      expired: true,
      press: ["Show answer", "Good"],
      waitForButton: "Sign in and continue",
    },
  },
  {
    id: "session-new",
    address: "/session",
    state: { auth: "user", focus: "hsk", savedRun: "newWord" },
  },
  {
    id: "session-new-answer",
    address: "/session",
    state: { auth: "user", focus: "hsk", savedRun: "newAnswer" },
  },
  // A word sheet is the read step with its word tapped: `openWord` is the glyph the learner taps.
  {
    id: "session-word-ni",
    address: "/session",
    state: { auth: "user", focus: "hsk", savedRun: "read", openWord: "你" },
  },
  {
    id: "session-word-xihuan",
    address: "/session",
    state: { auth: "user", focus: "hsk", savedRun: "read", openWord: "喜欢" },
  },
  {
    id: "session-word-he",
    address: "/session",
    state: { auth: "user", focus: "hsk", savedRun: "read", openWord: "喝" },
  },
  {
    id: "session-word-cha",
    address: "/session",
    state: { auth: "user", focus: "hsk", savedRun: "read", openWord: "茶" },
  },
  {
    id: "session-word-ma",
    address: "/session",
    state: { auth: "user", focus: "hsk", savedRun: "read", openWord: "吗" },
  },
  { id: "read", address: "/read", state: { auth: "guest" }, rebuiltIn: 54 },
  {
    id: "speak",
    address: "/speak",
    state: { auth: "guest" },
    rebuiltIn: 56,
    // With no backend the page is its error state, which has no heading.
    differs: { menuOnTitleRow: { built: false, epic: 56, why: "the error state has no title" } },
  },
  { id: "hsk", address: "/hsk", state: { auth: "guest" }, rebuiltIn: 55 },
  { id: "progress", address: "/progress", state: { auth: "user", progress: "numbers" } },
  { id: "progress-empty", address: "/progress", state: { auth: "user", progress: "empty" } },
  { id: "progress-guest", address: "/progress", state: { auth: "guest" } },
  { id: "progress-loading", address: "/progress", state: { auth: "user", progress: "loading" } },
  { id: "progress-error", address: "/progress", state: { auth: "user", progress: "error" } },
  { id: "progress-expired", address: "/progress", state: { auth: "user", expired: true } },
  { id: "exams", address: "/progress/exams", state: { auth: "user", history: "rows" } },
  { id: "exams-empty", address: "/progress/exams", state: { auth: "user", history: "empty" } },
  { id: "exams-loading", address: "/progress/exams", state: { auth: "user", history: "loading" } },
  { id: "exams-error", address: "/progress/exams", state: { auth: "user", history: "error" } },
  { id: "exams-expired", address: "/progress/exams", state: { auth: "user", expired: true } },
];

/** Every recorded difference waits for a later epic, a spine issue or the owner's sign-off. */
function checkReasons() {
  const bad = [];
  for (const screen of SCREENS) {
    const later = (epic) => Number.isInteger(epic) && epic > EPIC;
    for (const exempt of screen.smallTargetsLater ?? []) {
      if (!later(exempt.epic))
        bad.push(
          `${screen.id}: small-target exemption is for epic ${exempt.epic}, not after ${EPIC}`,
        );
    }
    if (screen.rebuiltIn !== undefined && !later(screen.rebuiltIn))
      bad.push(`${screen.id}: rebuiltIn ${screen.rebuiltIn} is not after epic ${EPIC}`);
    for (const [label, epic] of Object.entries(screen.deferred ?? {})) {
      if (!later(epic))
        bad.push(`${screen.id}: "${label}" is deferred to ${epic}, not after ${EPIC}`);
    }
    for (const entry of screen.textDiffers ?? []) {
      if (!later(entry.epic) && !/\d{4}-\d{2}-\d{2}/.test(entry.signedOff ?? ""))
        bad.push(`${screen.id}: "${entry.text}" needs a later epic or signedOff`);
    }
    for (const [check, entry] of Object.entries(screen.differs ?? {})) {
      const reasons = [
        later(entry.epic),
        SPINE_ISSUE.test(entry.spine ?? ""),
        /\d{4}-\d{2}-\d{2}/.test(entry.signedOff ?? ""),
      ].filter(Boolean);
      if (reasons.length !== 1)
        bad.push(`${screen.id}: "${check}" needs one of: a later epic, a spine issue, signedOff`);
    }
  }
  assert.equal(bad.length, 0, `recorded differences without a reason:\n  ${bad.join("\n  ")}`);
}

/** Reads what each listed screen must show. Throws when an id is not in the wireframe. */
async function readWireframes(browser) {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto(pathToFileURL(fileURLToPath(WIREFRAMES)).href);
  const expected = new Map();
  const unknown = [];
  for (const { id } of SCREENS) {
    const figure = page.locator(`figure[id="${id}"]`);
    if ((await figure.count()) !== 1) {
      unknown.push(id);
      continue;
    }
    const data = await figure.evaluate((node) => {
      const text = (el) => el.textContent.trim();
      const all = (root, selector) => [...root.querySelectorAll(selector)];
      const sheet = node.querySelector(".sheet");
      const root = node.querySelector(".scrim") ?? node.querySelector("main");
      const current = node.querySelector('nav[aria-label="tabs"] [aria-current="page"]');
      return {
        tabs: all(node, 'nav[aria-label="tabs"] a').map(text),
        currentTab: current ? text(current) : null,
        menuButton: all(node, "main a.btn").some((a) => !a.closest(".sheet") && text(a) === "Menu"),
        menu: sheet && {
          entries: all(sheet, "a.btn")
            .map(text)
            .filter((label) => label !== "Close"),
          notes: all(sheet, "p").map(text),
        },
        primary: all(root, ".sp-btn-primary").map(text),
        // Every line of the frame a learner reads; content behind a closed `details` is not on screen.
        texts: all(root, "h1:not(.sp-sr-only), p, label, .count")
          .filter((el) => !el.closest("details, nav"))
          .map(text)
          .filter(Boolean),
        buttons: all(root, "a.btn, button.btn").map(text),
      };
    });
    // Sized like the 360 px build, so the two line up when laid over each other.
    await figure.locator(".phone").evaluate((phone, { width, height }) => {
      Object.assign(phone.style, {
        width: `${width}px`,
        height: `${height}px`,
        boxSizing: "border-box",
      });
    }, OVERLAY);
    const shot = await figure.locator(".phone").screenshot();
    expected.set(id, { ...data, shot });
  }
  await context.close();
  assert.equal(
    unknown.length,
    0,
    `screen id not in wireframes.html: ${unknown.map((id) => `"${id}"`).join(", ")}`,
  );
  return expected;
}

/** The daily step list a signed-in learner gets; `state.steps` picks the empty, loading or error variant. */
const DAILY_STEPS = {
  steps: [
    { kind: "review_due", count: 10, estimateMinutes: 8 },
    { kind: "new_words", count: 4, estimateMinutes: 4 },
  ],
  totalEstimateMinutes: 12,
  newWordsLeft: 120,
  dueTomorrow: 10,
  daysSinceLastActivity: 0,
};

/** A review item as the server sends it: numbered `pinyin`, plain `pinyinPlain`, no tone number. */
const reviewItem = (id, character, pinyin, meaning) => ({
  id,
  itemType: "word",
  itemId: id,
  front: character,
  back: `${pinyin} — ${meaning}`,
  character,
  pinyin,
  pinyinPlain: pinyin.replace(/[0-9]/g, ""),
  correctTone: null,
  meaning,
  studyCount: 3,
  skillDimension: "digital_recognition",
});
const DUE_ITEMS = [
  reviewItem("w_xihuan", "喜欢", "xi3 huan5", "to like"),
  reviewItem("w_he", "喝", "he1", "to drink"),
];

/**
 * The Progress summary a signed-in learner gets (Epic 53). The numbers are the wireframe frame's own, so the frame's
 * copy compares line for line; `state.progress` picks the empty, loading or error variant.
 */
const PROGRESS_SUMMARY = {
  level: 1,
  words: { total: 300, read: 180, hear: null, say: null },
  characters: { total: 72, write: 20 },
  week: { days: 5, reviews: 48 },
  hasActivity: true,
};
const PROGRESS_EMPTY = {
  level: 1,
  words: { total: 300, read: 0, hear: null, say: null },
  characters: { total: 72, write: 0 },
  week: { days: 0, reviews: 0 },
  hasActivity: false,
};

/** Past mock exams and quizzes (Epic 53): the frame's two rows, dated in the current year as the frame reads them. */
const HISTORY_YEAR = new Date().getFullYear();
const EXAM_ROWS = [
  {
    id: "exam-1",
    level: 1,
    part: "listening",
    score: 32,
    total: 40,
    scaledScore: 80,
    completedAt: `${HISTORY_YEAR}-12-28T10:00:00`,
  },
];
const QUIZ_ROWS = [
  {
    id: "quiz-1",
    quizType: "audio-to-pinyin-tone",
    totalScore: 17,
    maxScore: 20,
    completedAt: `${HISTORY_YEAR}-12-27T10:00:00`,
  },
];
const NEW_WORD = { ...reviewItem("w_pengyou", "朋友", "peng2 you5", "friend"), studyCount: 0 };

/**
 * The 20 listening-practice drills: the body of `GET /v1/tone-gate/drills`, a list of `ToneGateDrill` (the frontend
 * mirror of the server's `ToneGateDrillDto`). Drill 1 is 妈麻 (mā má) and drill 20 is 八爸 (bā bà): the screens name them.
 * Each row is [id, chinese, firstPinyin, secondPinyin, firstTone, secondTone, tonePattern].
 * @type {import("../src/features/tone-gate/types").ToneGateDrill[]}
 */
const TONE_DRILLS = [
  ["gate-01", "妈麻", "mā", "má", 1, 2, "1+2"],
  ["gate-02", "马骂", "mǎ", "mà", 3, 4, "3+4"],
  ["gate-03", "天田", "tiān", "tián", 1, 2, "1+2"],
  ["gate-04", "猪煮", "zhū", "zhǔ", 1, 3, "1+3"],
  ["gate-05", "开快", "kāi", "kuài", 1, 4, "1+4"],
  ["gate-06", "三山", "sān", "shān", 1, 1, "1+1"],
  ["gate-07", "高狗", "gāo", "gǒu", 1, 3, "1+3"],
  ["gate-08", "书熟", "shū", "shú", 1, 2, "1+2"],
  ["gate-09", "车扯", "chē", "chě", 1, 3, "1+3"],
  ["gate-10", "好号", "hǎo", "hào", 3, 4, "3+4"],
  ["gate-11", "老牢", "lǎo", "láo", 3, 2, "3+2"],
  ["gate-12", "米蜜", "mǐ", "mì", 3, 4, "3+4"],
  ["gate-13", "走奏", "zǒu", "zòu", 3, 4, "3+4"],
  ["gate-14", "有右", "yǒu", "yòu", 3, 4, "3+4"],
  ["gate-15", "你泥", "nǐ", "ní", 3, 2, "3+2"],
  ["gate-16", "白拜", "bái", "bài", 2, 4, "2+4"],
  ["gate-17", "来赖", "lái", "lài", 2, 4, "2+4"],
  ["gate-18", "人韧", "rén", "rèn", 2, 4, "2+4"],
  ["gate-19", "吃尺", "chī", "chǐ", 1, 3, "1+3"],
  ["gate-20", "八爸", "bā", "bà", 1, 4, "1+4"],
].map(([id, chinese, firstPinyin, secondPinyin, firstTone, secondTone, tonePattern]) => ({
  id,
  chinese,
  firstPinyin,
  secondPinyin,
  firstTone,
  secondTone,
  tonePattern,
  audioRef: `tone-gate/${id}.mp3`,
}));
/** The reading a learner should pick for a drill: first syllable, then second (as the screen shows it). */
const readingOf = (drill) => `${drill.firstPinyin} ${drill.secondPinyin}`;

/** The guest sample record a state starts with (`guestSample`, or a carry waiting for `carryFailed`), or null. */
function guestSampleFor(state) {
  const doneAt = new Date().toISOString();
  if (state.carryFailed)
    return JSON.stringify({ word: "茶", rating: "good", doneAt, userId: "u-e2e" });
  if (state.guestSample === "done") return JSON.stringify({ word: "茶", rating: "good", doneAt });
  return null;
}

/** One word of a saved run. */
const runItem = (item, isNew = false) => ({
  id: item.id,
  itemId: item.itemId,
  character: item.character,
  pinyin: item.pinyin,
  meaning: item.meaning,
  isNew,
  skillDimension: item.skillDimension,
});
const RUN_WORDS = [...DUE_ITEMS.map((item) => runItem(item)), runItem(NEW_WORD, true)];
/** The write frames show 茶, which the writing subset lacks (epic 55), so a saved write step holds 大. */
const WRITTEN = runItem(reviewItem("w_da", "大", "da4", "big"));
/** Five subset words: the HSK card's "Write 5 characters". */
const HSK_ITEMS = ["大", "人", "一", "中", "上"].map((c, i) =>
  reviewItem(`w_hsk${i}`, c, "da4", "big"),
);
/** The first library passage: the read step shows its first sentence, "你喜欢喝茶吗？". Every word is unknown, so each can be tapped. */
const PASSAGE = { id: "p1", title: "Tea time", hskLevel: 1, knownWordRatio: 0.96 };
const PASSAGE_DETAIL = {
  id: "p1",
  title: "Tea time",
  hskLevel: 1,
  sentences: [
    {
      index: 0,
      text: "你喜欢喝茶吗？",
      pinyin: "nǐ xǐhuan hē chá ma?",
      words: [
        { glyph: "你", isKnown: false, hskLevel: 1, pinyin: "nǐ" },
        { glyph: "喜欢", isKnown: false, hskLevel: 1, pinyin: "xǐhuan" },
        { glyph: "喝", isKnown: false, hskLevel: 1, pinyin: "hē" },
        { glyph: "茶", isKnown: false, hskLevel: 1, pinyin: "chá" },
        { glyph: "吗", isKnown: false, hskLevel: 1, pinyin: "ma" },
        { glyph: "？", isKnown: true },
      ],
    },
  ],
};
/** Word lookups by glyph: the pinyin and gloss a tapped word shows in its sheet. */
const WORD_LOOKUP = {
  你: { pinyin: "nǐ", toneNumbers: [3], gloss: "you" },
  喜欢: { pinyin: "xǐhuan", toneNumbers: [3, 1], gloss: "to like" },
  喝: { pinyin: "hē", toneNumbers: [1], gloss: "to drink" },
  茶: { pinyin: "chá", toneNumbers: [2], gloss: "tea" },
  吗: { pinyin: "ma", toneNumbers: [0], gloss: "makes it a question" },
};
/** The saved run `state.savedRun` names: the step, its word and the counts so far. */
function savedRun(state) {
  if (!state.savedRun) return null;
  const step = state.savedRun;
  const isNew = step === "newWord" || step === "newAnswer";
  const items = step.startsWith("write") ? [WRITTEN] : RUN_WORDS;
  return {
    itemIndex: state.atIndex ?? (isNew ? DUE_ITEMS.length : 0),
    step,
    state: {
      items,
      reviewed: 14,
      movedUp: 3,
      storiesRead: 1,
      writeIndex: 0,
      newWordsLeft: 120,
    },
    // Only a run saved today is resumed.
    updatedAt: new Date().toISOString(),
  };
}

/**
 * Stubs every API call: a guest is refused; a signed-in user gets the profile, focus, daily step list, review items,
 * passage, word lookups and saved run that `state` names, and nothing else.
 */
async function stubApi(page, state) {
  const auth = state.auth;
  await page.route(/\/v1\//, async (route) => {
    const req = route.request();
    if (!["fetch", "xhr"].includes(req.resourceType())) return route.continue();
    const headers = {
      "Access-Control-Allow-Origin": req.headers().origin ?? BASE_URL,
      "Access-Control-Allow-Credentials": "true",
      "Access-Control-Allow-Headers": "Content-Type, Accept, Authorization",
      "Access-Control-Allow-Methods": "GET, POST, PUT, PATCH, DELETE, OPTIONS",
    };
    const json = (status, body) =>
      route.fulfill({
        status,
        headers,
        contentType: "application/json",
        body: JSON.stringify(body),
      });
    if (req.method() === "OPTIONS") return route.fulfill({ status: 204, headers, body: "" });
    // A guest's sign-in or create-account request is refused with the server's code (`registerError`, `loginError`).
    if (auth === "guest" && req.method() === "POST") {
      const path = new URL(req.url()).pathname;
      if (path.endsWith("/v1/auth/register") && state.registerError)
        return json(409, { code: "USER_EXISTS", message: "not stubbed" });
      if (path.endsWith("/v1/auth/login") && state.loginError)
        return json(401, { code: "INVALID_CREDENTIALS", message: "not stubbed" });
    }
    if (auth === "user") {
      const path = new URL(req.url()).pathname;
      if (path.endsWith("/v1/auth/me")) {
        const user = { id: "u-e2e", email: "learner@example.test", displayName: "Learner" };
        return json(200, { success: true, data: { user } });
      }
      if (path.endsWith("/v1/auth/refresh")) {
        // An expired sign-in: the refresh is refused, so a held rating waits for a sign-in.
        if (state.expired) return json(401, { code: "UNAUTHENTICATED", message: "sign-in ended" });
        const user = { id: "u-e2e", email: "learner@example.test", displayName: "Learner" };
        return json(200, { success: true, data: { user, accessToken: "e2e.refresh.e2e" } });
      }
      if (path.endsWith("/v1/preferences/focus")) {
        if (state.focusSaveFail && req.method() === "PUT")
          return json(503, { code: "UNAVAILABLE", message: "not stubbed" });
        // An unset focus reads as everyday on the server, so the stub sends that.
        return json(200, { success: true, data: { focus: state.focus ?? "everyday" } });
      }
      // Skipped first-visit steps: the body is the stored state, nothing skipped unless the state says so.
      if (path.endsWith("/v1/preferences/first-run")) {
        return json(200, state.firstRun ?? { startSkipped: false, toneCheckSkipped: false });
      }
      // Listening practice drills: only the tone states load them; tone-error keeps them unavailable.
      if (path.endsWith("/v1/tone-gate/drills")) {
        if (!state.drills) return json(503, { code: "UNAVAILABLE", message: "not stubbed" });
        return json(200, TONE_DRILLS);
      }
      // Progress (Epic 53): `state.progress` picks the variant; the summary read is the only one the page makes.
      if (path.endsWith("/v1/progress/summary")) {
        // An ended sign-in: the read is refused, the refresh is refused too, so the page shows the expired frame.
        if (state.expired) return json(401, { code: "UNAUTHENTICATED", message: "sign-in ended" });
        if (state.progress === "error")
          return json(503, { code: "UNAVAILABLE", message: "not stubbed" });
        if (state.progress === "loading") return;
        return json(200, {
          success: true,
          data: state.progress === "empty" ? PROGRESS_EMPTY : PROGRESS_SUMMARY,
        });
      }
      // Past exams and quizzes (Epic 53): `state.history` picks the variant; both reads fail together on error.
      if (path.endsWith("/v1/exam-prep/attempts")) {
        if (state.expired) return json(401, { code: "UNAUTHENTICATED", message: "sign-in ended" });
        if (state.history === "error")
          return json(503, { code: "UNAVAILABLE", message: "not stubbed" });
        if (state.history === "loading") return;
        return json(200, { success: true, data: state.history === "empty" ? [] : EXAM_ROWS });
      }
      if (path.endsWith("/v1/quiz/attempts") && req.method() === "GET") {
        if (state.expired) return json(401, { code: "UNAUTHENTICATED", message: "sign-in ended" });
        if (state.history === "error")
          return json(503, { code: "UNAVAILABLE", message: "not stubbed" });
        if (state.history === "loading") return;
        return json(200, state.history === "empty" ? [] : QUIZ_ROWS);
      }
      if (path.endsWith("/v1/assistant/daily-steps")) {
        if (state.steps === "error")
          return json(503, { code: "UNAVAILABLE", message: "not stubbed" });
        // Left pending on purpose: the loading state is what the screen shows.
        if (state.steps === "loading") return;
        const list =
          state.steps === "empty"
            ? { ...DAILY_STEPS, steps: [], totalEstimateMinutes: 0 }
            : {
                ...DAILY_STEPS,
                totalEstimateMinutes: state.focus === "hsk" ? 15 : 12,
                daysSinceLastActivity: state.away ?? 0,
              };
        return json(200, { success: true, data: list });
      }
      if (path.endsWith("/v1/session/run")) {
        if (state.savefail && req.method() === "PUT")
          return json(503, { code: "UNAVAILABLE", message: "not stubbed" });
        const run = savedRun(state);
        return json(200, { success: true, data: { run } });
      }
      if (path.endsWith("/v1/review/items")) {
        const source = new URL(req.url()).searchParams.get("source");
        const due = state.hskWords ? HSK_ITEMS : DUE_ITEMS;
        return json(200, source === "new" ? [NEW_WORD] : due);
      }
      if (path.endsWith("/v1/readers/passages")) {
        return json(200, { success: true, data: [PASSAGE] });
      }
      if (path.endsWith(`/v1/readers/passages/${PASSAGE.id}`)) {
        return json(200, { success: true, data: PASSAGE_DETAIL });
      }
      if (path.includes("/v1/readers/words/") && req.method() === "GET") {
        const glyph = decodeURIComponent(path.split("/").pop());
        const word = WORD_LOOKUP[glyph];
        if (!word) return json(404, { code: "NOT_FOUND", message: "no word row" });
        return json(200, {
          success: true,
          data: { glyph, wordId: `w_${glyph}`, ...word, saveDimension: "digital_recognition" },
        });
      }
      if (path.includes("/v1/readers/words/") && req.method() === "POST") {
        return json(200, { success: true, data: {} });
      }
      // An expired sign-in refuses the rating too, so the rating is held for a sign-in (not kept on this device).
      if (path.endsWith("/v1/review/result") && req.method() === "POST" && state.expired) {
        return json(401, { code: "UNAUTHENTICATED", message: "sign-in ended" });
      }
      return json(503, { code: "UNAVAILABLE", message: "not stubbed" });
    }
    return json(401, { code: "UNAUTHENTICATED", message: "not signed in" });
  });
}

async function openScreen(browser, viewport, address, state) {
  const context = await browser.newContext({
    viewport: { width: viewport.width, height: viewport.height },
    reducedMotion: "reduce",
  });
  await context.addInitScript(
    ({ signedIn, sample }) => {
      // The consent banner is not part of any screen; answer it before the app reads it.
      localStorage.setItem("mandarin:error-capture-consent:v1", "denied");
      // A JWT-shaped token far from expiry, so the app does not start a refresh the stubs do not answer.
      const payload = btoa(JSON.stringify({ exp: 4102444800 }));
      if (signedIn) localStorage.setItem("accessToken", `e2e.${payload}.e2e`);
      if (sample) localStorage.setItem("mandarin:guest-sample", sample);
    },
    { signedIn: state.auth === "user", sample: guestSampleFor(state) },
  );
  if (state.finishedToday) {
    await context.addInitScript(() => {
      localStorage.setItem(
        "mandarin:run-summary:v1:u-e2e",
        JSON.stringify({ reviewed: 14, movedUp: 3, date: new Date().toDateString() }),
      );
    });
  }
  const page = await context.newPage();
  await stubApi(page, state);
  await page.goto(`${BASE_URL}${address}`);
  // h2: a full-page error state (Speak with no backend) has no h1.
  await page.locator("main :is(h1, h2)").first().waitFor();
  await page.waitForLoadState("networkidle");
  if (state.offline) await context.setOffline(true);
  if (state.menu) {
    await page.getByRole("button", { name: "Menu", exact: true }).click();
    await page.getByRole("dialog", { name: "Menu" }).waitFor();
  }
  // A rating the learner makes on the way to the screen (its save then fails or the sign-in has ended).
  for (const name of state.press ?? []) {
    await page.getByRole("button", { name, exact: true }).click();
  }
  // A form the learner fills in before it submits (a refused sign-in or create-account request).
  for (const [label, value] of Object.entries(state.fill ?? {})) {
    await page.getByLabel(label, { exact: true }).fill(value);
  }
  if (state.submit) await page.getByRole("button", { name: state.submit, exact: true }).click();
  // The rating's outcome arrives after the press: wait for the screen it leads to, not the step it left.
  if (state.waitForButton) {
    await page.getByRole("button", { name: state.waitForButton, exact: true }).waitFor();
  }
  if (state.draw) {
    const area = page.getByRole("group", { name: "writing area" });
    await area.waitFor();
    const box = await area.boundingBox();
    await page.mouse.move(box.x + 30, box.y + 80);
    await page.mouse.down();
    await page.mouse.move(box.x + 130, box.y + 80, { steps: 8 });
    await page.mouse.up();
    // Check enables once the character's stroke data has loaded.
    await page.getByRole("button", { name: "Check", exact: true }).click();
  }
  // A listening pair: the learner picks one reading and checks it (`pick`), or answers all 20 pairs (`answerAll`).
  if (state.pick) {
    await page.getByRole("radio", { name: state.pick, exact: true }).check();
    await page.getByRole("button", { name: "Check", exact: true }).click();
  }
  if (state.answerAll) {
    for (let pair = 1; pair <= TONE_DRILLS.length; pair += 1) {
      await page.getByText(`Listening practice: ${pair} of ${TONE_DRILLS.length}`).waitFor();
      await page
        .getByRole("radio", { name: readingOf(TONE_DRILLS[pair - 1]), exact: true })
        .check();
      await page.getByRole("button", { name: "Check", exact: true }).click();
      if (pair < TONE_DRILLS.length) {
        await page.getByRole("button", { name: "Next pair", exact: true }).click();
      }
    }
  }
  if (state.waitForText) await page.getByText(state.waitForText).waitFor();
  if (state.openWord) {
    // The read step's tappable word opens the word sheet; the sheet is checked once its lookup has loaded.
    await page.getByRole("button", { name: `${state.openWord} — tap for word details` }).click();
    await page.getByRole("dialog").getByText("(in this sentence)").waitFor();
  }
  return { context, page };
}

/** What the built page shows. A tab counts as shown only when it can be seen and hit. */
function readApp(page) {
  return page.evaluate(() => {
    const text = (el) => el.textContent.trim();
    const visible = (el) =>
      el.checkVisibility({ visibilityProperty: true }) && el.getBoundingClientRect().width > 0;
    const hit = (el) => {
      const r = el.getBoundingClientRect();
      return el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2));
    };
    const all = (root, selector) => [...root.querySelectorAll(selector)].filter(visible);
    const tabs = all(document, 'nav[aria-label="Main navigation"] a')
      .filter(hit)
      .map((el) => ({ el, rect: el.getBoundingClientRect() }))
      // Visual order: top to bottom (rail), then left to right (bar).
      .sort((a, b) => a.rect.top - b.rect.top || a.rect.left - b.rect.left)
      .map(({ el }) => el);
    const dialog = document.querySelector('[role="dialog"]');
    const current = tabs.find((el) => el.getAttribute("aria-current") === "page");
    return {
      tabs: tabs.map(text),
      currentTab: current ? text(current) : null,
      menuButton: all(document, "header button").some((el) => text(el) === "Menu"),
      menu: dialog && {
        entries: all(dialog, "nav a").map(text),
        // An empty line (the sheet's live region for save status) is not a note.
        notes: all(dialog, "p").map(text).filter(Boolean),
      },
      primary: all(dialog ?? document.querySelector("main"), ".sp-btn-primary").map(text),
      text: (dialog ?? document.querySelector("main")).innerText,
      buttons: all(dialog ?? document.body, "button, a[href]").map(
        (el) => el.getAttribute("aria-label") ?? text(el),
      ),
    };
  });
}

/** The frame of a phone screen: what sits where, which labels and order alone do not show. */
async function checkFrame(page, screen, wanted) {
  const failures = [];
  const frame = await page.evaluate(() => {
    const box = (el) => el?.getBoundingClientRect();
    const menu = box(
      [...document.querySelectorAll("header button")].find((b) => b.textContent.trim() === "Menu"),
    );
    const title = box(document.querySelector("main h1"));
    const close = document.querySelector('[role="dialog"] button[aria-label="Close"]');
    const primary = document.querySelector("main .sp-btn-primary");
    // A button inside a notice fills the notice, not the page column.
    const column = primary?.closest(".sp-alert__body") ?? primary?.closest(".page-stack");
    return {
      menuOnTitleRow: Boolean(menu && title && title.top < menu.bottom && title.bottom > menu.top),
      tabIcons: document.querySelectorAll(".bottom-nav svg").length,
      closeText: close ? getComputedStyle(close, "::after").content.replaceAll('"', "") : null,
      fullWidth: Boolean(column && box(primary).width >= box(column).width - 1),
    };
  });
  // A sheet covers the title row, so menu screens are not compared on it.
  if (wanted.menuButton) {
    compareUnlessRecorded(failures, screen, "menuOnTitleRow", frame.menuOnTitleRow, true);
  }
  compare(failures, "icons in the tabs", frame.tabIcons, 0);
  if (wanted.menu) compare(failures, "sheet close text", frame.closeText, "Close");
  if (!screen.rebuiltIn && !wanted.menu && wanted.primary.length > 0) {
    compare(failures, "main button is full width", frame.fullWidth, true);
  }
  return failures;
}

/**
 * Every line and button of the frame is on the built screen, unless `screen.textDiffers` records it with a later epic
 * or the owner's sign-off. Spaces are ignored: the build splits some lines into elements. "Close" appears once.
 */
function checkText(screen, wanted, built) {
  const flat = (value) => value.replace(/\s+/g, "");
  const failures = [];
  const recorded = screen.textDiffers ?? [];
  const excused = (line) => recorded.some((entry) => line.includes(entry.text));
  const shown = flat(built.text);
  for (const line of wanted.texts) {
    if (!excused(line) && !shown.includes(flat(line))) failures.push(`text missing: "${line}"`);
  }
  const labels = built.buttons.map(flat);
  for (const label of wanted.buttons) {
    if (!excused(label) && !labels.some((built) => built.includes(flat(label))))
      failures.push(`button missing: "${label}"`);
  }
  const closes = (list) => list.filter((label) => label === "Close").length;
  if (closes(built.buttons) !== closes(wanted.buttons))
    failures.push(
      `Close controls: built ${closes(built.buttons)}, wireframe ${closes(wanted.buttons)}`,
    );
  return failures;
}

/** Every element that could scroll sideways, or clip content that should have wrapped. */
function sidewaysScroll(page) {
  return page.evaluate(() =>
    [document.documentElement, document.body]
      .concat([...document.querySelectorAll("main.app-content, .sp-modal__body")])
      .filter((el) => el.scrollWidth > el.clientWidth)
      .map((el) => `${el.className || el.tagName} is ${el.scrollWidth} wide in ${el.clientWidth}`),
  );
}

/** Visible controls whose hit area is under 44 px. With a dialog open, only the dialog can be used. */
function smallTargets(page) {
  return page.evaluate((min) => {
    const scope = document.querySelector('[role="dialog"]') ?? document.body;
    const controls = scope.querySelectorAll(
      "a[href], button, input:not([type=hidden]), select, textarea, summary, [role=button]",
    );
    return [...controls].flatMap((control) => {
      // A checkbox or radio is pressed through its label.
      const el = control.matches("[type=checkbox], [type=radio]")
        ? (control.closest("label") ?? control)
        : control;
      if (!el.checkVisibility({ visibilityProperty: true })) return [];
      // A link inside a sentence is sized by its line (WCAG 2.5.8 exception).
      if (el.matches("p a") && getComputedStyle(el).display === "inline") return [];
      const { width, height } = el.getBoundingClientRect();
      if (width === 0 || height === 0) return [];
      if (width >= min - 0.5 && height >= min - 0.5) return [];
      // The hit area can be larger than the box (a card title button stretched over its card):
      // every corner of a 44 px square around the centre must still press this control.
      el.scrollIntoView({ block: "center", inline: "center" });
      const rect = el.getBoundingClientRect();
      const reach = min / 2 - 1;
      const corners = [-reach, reach].flatMap((dx) => [-reach, reach].map((dy) => [dx, dy]));
      const stretched = corners.every(([dx, dy]) =>
        el.contains(
          document.elementFromPoint(rect.x + rect.width / 2 + dx, rect.y + rect.height / 2 + dy),
        ),
      );
      if (stretched) return [];
      const name = el.getAttribute("aria-label") || el.textContent.trim() || el.tagName;
      return [`"${name}" is ${Math.round(width)}x${Math.round(height)}`];
    });
  }, TARGET_MIN);
}

/** Runs one comparison, turning a failed assertion into a line of the report. */
function compare(failures, label, actual, expected, source = "wireframe") {
  try {
    assert.deepEqual(actual, expected);
  } catch {
    failures.push(
      `${label}: built ${JSON.stringify(actual)}, ${source} ${JSON.stringify(expected)}`,
    );
  }
}

/** Like `compare`, but a recorded difference must still differ, and in the recorded way. */
function compareUnlessRecorded(failures, screen, label, actual, expected) {
  const recorded = screen.differs?.[label];
  if (!recorded) return compare(failures, label, actual, expected);
  if (JSON.stringify(actual) === JSON.stringify(expected))
    failures.push(`${label}: recorded as different but now matches`);
  else compare(failures, label, actual, recorded.built, "recorded difference");
}

async function checkScreen(page, screen, wanted, viewport) {
  const failures = [];
  const built = await readApp(page);
  compare(failures, "tabs shown, in order", built.tabs, wanted.tabs);
  if (wanted.tabs.length > 0) {
    compareUnlessRecorded(failures, screen, "currentTab", built.currentTab, wanted.currentTab);
  }
  if (wanted.menu) {
    const deferred = Object.keys(screen.deferred ?? {});
    for (const label of deferred) {
      if (!wanted.menu.entries.includes(label))
        failures.push(`deferred "${label}" not in wireframe`);
    }
    const entries = wanted.menu.entries.filter((label) => !deferred.includes(label));
    compare(failures, "menu entries", built.menu?.entries, entries);
    compare(failures, "menu notes", built.menu?.notes, wanted.menu.notes);
  } else {
    compareUnlessRecorded(failures, screen, "menuButton", built.menuButton, wanted.menuButton);
  }
  if (!screen.rebuiltIn) {
    compareUnlessRecorded(failures, screen, "main button", built.primary, wanted.primary);
  }
  if (!screen.rebuiltIn && !wanted.menu) {
    failures.push(...checkText(screen, wanted, built));
  }
  if (viewport.phone) {
    failures.push(...(await checkFrame(page, screen, wanted)));
    failures.push(...(await sidewaysScroll(page)).map((line) => `sideways scroll: ${line}`));
  }
  // A recorded small target (a later epic's control) is reported once in the run notes, not as a failure.
  const exempt = screen.smallTargetsLater ?? [];
  failures.push(
    ...(await smallTargets(page))
      .filter((line) => !exempt.some((entry) => entry.match.test(line)))
      .map((line) => `target under 44 px: ${line}`),
  );
  return failures;
}

/** Saves the wireframe screen, the built screen, and the first laid over the second, in one image. */
async function saveSideBySide(browser, path, wireframe, built, overlay) {
  const context = await browser.newContext({ viewport: { width: 900, height: 400 } });
  const page = await context.newPage();
  const img = (buffer, style = "") =>
    `<img style="${style}" src="data:image/png;base64,${buffer.toString("base64")}">`;
  const laid = overlay
    ? `<div style="position:relative">${img(built)}${img(wireframe, "position:absolute;left:0;top:0;opacity:.5")}</div>`
    : "";
  await page.setContent(
    `<body style="margin:0;display:inline-flex;gap:24px;padding:24px;align-items:flex-start;background:#888">${img(wireframe)}${img(built)}${laid}</body>`,
  );
  const body = await page.locator("body").boundingBox();
  await page.setViewportSize({ width: Math.ceil(body.width), height: Math.ceil(body.height) });
  await page.screenshot({ path, fullPage: true });
  await context.close();
}

/** Focus the last control of a long page: the bottom bar must not cover it. */
async function checkLastItemAboveBar(browser, viewport) {
  const { context, page } = await openScreen(browser, viewport, LONG_PAGE, { auth: "guest" });
  try {
    const result = await page.evaluate(() => {
      const main = document.querySelector("main.app-content");
      const items = [...main.querySelectorAll("a[href], button, input, select, textarea")].filter(
        (el) => !el.disabled && el.checkVisibility({ visibilityProperty: true }),
      );
      const last = items.at(-1);
      const overflow = main.scrollHeight - main.clientHeight;
      last.focus({ preventScroll: true });
      // The least scroll that reveals it leaves it at the very bottom edge of the scroll area.
      last.scrollIntoView({ block: "nearest" });
      const rect = last.getBoundingClientRect();
      // With no bar on screen nothing bounds the item, which is a failure, not a pass.
      const bar = document.querySelector(".bottom-nav")?.getBoundingClientRect();
      // Line by line: the middle of the outer box can miss the text of a link that wraps.
      const hits = [...last.getClientRects()].every((line) =>
        [line.top + 2, line.bottom - 2].every((y) =>
          last.contains(document.elementFromPoint(line.x + line.width / 2, y)),
        ),
      );
      return {
        name: last.textContent.trim() || last.getAttribute("aria-label") || last.tagName,
        overflow,
        focused: document.activeElement === last,
        bottom: rect.bottom,
        barTop: bar?.height ? bar.top : null,
        hits,
      };
    });
    const failures = [];
    if (result.overflow <= 0) failures.push(`${LONG_PAGE} does not scroll, so nothing was tested`);
    if (!result.focused) failures.push(`"${result.name}" did not take focus`);
    if (result.barTop === null) failures.push("there is no bottom bar, so nothing was tested");
    // Half a pixel of layout rounding is not cover.
    else if (result.bottom > result.barTop + 0.5 || !result.hits) {
      failures.push(
        `"${result.name}" is covered (bottom ${result.bottom}, bar top ${result.barTop})`,
      );
    }
    return failures;
  } finally {
    await context.close();
  }
}

async function waitForServer(url, timeoutMs = 60000) {
  const end = Date.now() + timeoutMs;
  while (Date.now() < end) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {
      /* not up yet */
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error(`Dev server did not start at ${url}`);
}

function startServer() {
  if (process.env.E2E_BASE_URL) return null;
  return spawn("npx", ["vite", "--port", String(PORT), "--strictPort"], {
    cwd: new URL("..", import.meta.url),
    shell: true,
    stdio: "ignore",
  });
}

function stopServer(server) {
  if (!server) return;
  if (process.platform === "win32") spawn("taskkill", ["/pid", String(server.pid), "/t", "/f"]);
  else server.kill();
}

/** Prints one line per check and returns the number of failures. */
function report(label, failures) {
  console.log(`  ${label}: ${failures.length === 0 ? "PASS" : "FAIL"}`);
  for (const line of failures) console.log(`    - ${line}`);
  return failures.length;
}

async function main() {
  const browser = await chromium.launch();
  let server = null;
  try {
    console.log("screens e2e");
    checkReasons();
    const wireframes = await readWireframes(browser);
    server = startServer();
    await waitForServer(BASE_URL);
    await mkdir(SHOTS, { recursive: true });
    let failed = 0;
    for (const screen of SCREENS) {
      for (const exempt of screen.smallTargetsLater ?? []) {
        console.log(`  note ${screen.id} small targets (later epic ${exempt.epic}): ${exempt.why}`);
      }
      for (const [check, { why }] of Object.entries(screen.differs ?? {})) {
        console.log(`  note ${screen.id} differs (${check}): ${why}`);
      }
      for (const [label, epic] of Object.entries(screen.deferred ?? {})) {
        console.log(`  note ${screen.id} lacks "${label}" until epic ${epic}`);
      }
      const wanted = wireframes.get(screen.id);
      for (const viewport of VIEWPORTS) {
        let opened;
        try {
          opened = await openScreen(browser, viewport, screen.address, screen.state);
        } catch (error) {
          // A screen that never shows its heading is a failure of that screen, not of the run.
          failed += report(`${screen.id} @ ${viewport.name}`, [
            `did not load: ${error.message.split("\n")[0]}`,
          ]);
          continue;
        }
        const { context, page } = opened;
        try {
          const failures = await checkScreen(page, screen, wanted, viewport);
          const path = `${SHOTS}${screen.id}-${viewport.name}.png`;
          const built = await page.screenshot();
          await saveSideBySide(browser, path, wanted.shot, built, viewport === OVERLAY);
          failed += report(`${screen.id} @ ${viewport.name}`, failures);
        } finally {
          await context.close();
        }
      }
    }
    for (const viewport of VIEWPORTS.filter((v) => v.phone)) {
      failed += report(
        `last item above the bottom bar @ ${viewport.name}`,
        await checkLastItemAboveBar(browser, viewport),
      );
    }
    console.log(`  screenshots: ${SHOTS}`);
    assert.equal(failed, 0, `${failed} screen check failure(s)`);
  } finally {
    await browser.close();
    stopServer(server);
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
