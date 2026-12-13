/**
 * HSK word and character counts per syllabus band.
 *
 * Two syllabuses are recorded and named: the 2025 syllabus (the default) and the
 * 2021 draft that the shipped corpus's level tags are derived from. Every array is
 * a CUMULATIVE series; the per-band "new" counts are read as the difference between
 * two recorded values, never obtained by summing a series.
 *
 * 2025: words 300 / 500 / 1000 / 2000 / 3600 / 5400 / 11000 (cumulative),
 *       recognition characters 246 / 371 / 655 / 1096 / 1527 / 1940 / 3088,
 *       writing characters 0 / 100 / 250 / 400 / 550 / 700 / 1200.
 * 2021 draft (cumulative, as recorded): words 500 / 1272 / 2245 / 3245 / 4316 / 5456
 *       (total 11092), recognition characters 300 / 600 / 900 / 1200 / 1500 / 1800
 *       (total 3000).
 *
 * Story 27.5: HSK counts and the syllabus flag.
 */

export const HSK_SYLLABUSES = Object.freeze({
  HSK_2025: "2025",
  HSK_2021_DRAFT: "2021-draft",
});

export const DEFAULT_HSK_SYLLABUS = HSK_SYLLABUSES.HSK_2025;

/**
 * Cumulative counts indexed by HSK level 0..9. Index 0 is a 0 sentinel so that
 * `series[level] - series[level - 1]` is the band's new count at level 1.
 * The 2025 syllabus publishes 7-9 as one band and the 2021 draft records a single
 * total above level 6, so indices 7, 8 and 9 all carry that band's cumulative value
 * (e.g. `HSK_COUNTS["2025"].words[9] === 11000`).
 */
export const HSK_COUNTS = Object.freeze({
  [HSK_SYLLABUSES.HSK_2025]: Object.freeze({
    words: Object.freeze([0, 300, 500, 1000, 2000, 3600, 5400, 11000, 11000, 11000]),
    recognitionCharacters: Object.freeze([0, 246, 371, 655, 1096, 1527, 1940, 3088, 3088, 3088]),
    writingCharacters: Object.freeze([0, 0, 100, 250, 400, 550, 700, 1200, 1200, 1200]),
  }),
  [HSK_SYLLABUSES.HSK_2021_DRAFT]: Object.freeze({
    words: Object.freeze([0, 500, 1272, 2245, 3245, 4316, 5456, 11092, 11092, 11092]),
    recognitionCharacters: Object.freeze([0, 300, 600, 900, 1200, 1500, 1800, 3000, 3000, 3000]),
    // The recorded 2021 table does not separate writing from recognition characters.
    writingCharacters: null,
  }),
});

const MAX_LEVEL = 9;

function readSeries(syllabus, field) {
  const counts = HSK_COUNTS[syllabus];
  if (!counts) {
    throw new Error(`unknown HSK syllabus: ${syllabus}`);
  }
  return counts[field];
}

function isValidLevel(level) {
  return Number.isInteger(level) && level >= 0 && level <= MAX_LEVEL;
}

function atLevel(series, level) {
  if (!isValidLevel(level)) {
    return 0;
  }
  return series[level];
}

function cumulative(level, syllabus, field) {
  const series = readSeries(syllabus, field);
  if (series === null) {
    return null;
  }
  return atLevel(series, level);
}

function bandNew(level, syllabus, field) {
  const series = readSeries(syllabus, field);
  if (series === null) {
    return null;
  }
  if (!isValidLevel(level)) {
    return 0;
  }
  return series[level] - atLevel(series, level - 1);
}

/**
 * Cumulative word count up to a given HSK level (7, 8 and 9 alias the 7-9 band).
 */
export function getCumulativeWordCount(level, syllabus = DEFAULT_HSK_SYLLABUS) {
  return cumulative(level, syllabus, "words");
}

/**
 * Cumulative recognition character count up to a given HSK level.
 */
export function getCumulativeCharCount(level, syllabus = DEFAULT_HSK_SYLLABUS) {
  return cumulative(level, syllabus, "recognitionCharacters");
}

/**
 * Cumulative writing character count up to a given HSK level, or null where the
 * syllabus records no separate writing series (the 2021 draft).
 */
export function getCumulativeWritingCharCount(level, syllabus = DEFAULT_HSK_SYLLABUS) {
  return cumulative(level, syllabus, "writingCharacters");
}

/**
 * Words introduced by a single band: recorded cumulative[level] - cumulative[level - 1].
 */
export function getNewWordCount(level, syllabus = DEFAULT_HSK_SYLLABUS) {
  return bandNew(level, syllabus, "words");
}

/**
 * Recognition characters introduced by a single band.
 */
export function getNewCharCount(level, syllabus = DEFAULT_HSK_SYLLABUS) {
  return bandNew(level, syllabus, "recognitionCharacters");
}

/**
 * Writing characters introduced by a single band, or null where the syllabus
 * records no separate writing series.
 */
export function getNewWritingCharCount(level, syllabus = DEFAULT_HSK_SYLLABUS) {
  return bandNew(level, syllabus, "writingCharacters");
}
