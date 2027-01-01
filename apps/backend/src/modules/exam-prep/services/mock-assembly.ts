/**
 * @file apps/backend/src/modules/exam-prep/services/mock-assembly.ts
 * @description Pure mock assembly for Epic 46 / Story 46-4. Same pool, level, part and seed give
 *   the same mock, item for item and option for option. No clock, no I/O, no LLM: items come from
 *   authored words only.
 */
import {
  EXAM_PARTS,
  MOCK_ITEMS_PER_PART,
  MOCK_TIME_LIMIT_SECONDS,
  OPTION_COUNT,
  type AssembledItem,
  type AssembledMock,
  type ExamItemRecord,
  type ExamPart,
  type ExamPrompt,
  type ExamItemView,
  type MockExamView,
} from "../types/index.js";

const OPTION_IDS = ["a", "b", "c", "d"] as const;
/** Senses kept in a meaning option; the seed glosses run long. */
const MEANING_SENSES = 2;

/** mulberry32: a small deterministic PRNG over a uint32 seed. */
export function createRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffled<T>(values: readonly T[], rng: () => number): T[] {
  const out = [...values];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j] as T, out[i] as T];
  }
  return out;
}

/** A dictionary note names pinyin in brackets, such as "(courteous 您[nin2])"; a learner reads none of it. */
const DICTIONARY_NOTE = /\s*\([^()]*\[[^\]]*\][^()]*\)|\[[^\]]*\]/g;

function shortMeaning(meaning: string): string {
  return meaning
    .replace(DICTIONARY_NOTE, "")
    .split(";")
    .map((sense) => sense.trim())
    .filter((sense) => sense.length > 0)
    .slice(0, MEANING_SENSES)
    .join("; ");
}

interface PartSpec {
  prompt: (record: ExamItemRecord) => ExamPrompt;
  answer: (record: ExamItemRecord) => string;
}

const PART_SPECS: Record<ExamPart, PartSpec> = {
  reading: {
    prompt: (record) => ({ kind: "text", text: record.simplified }),
    answer: (record) => shortMeaning(record.meaning),
  },
  listening: {
    prompt: (record) => ({ kind: "audio", text: record.simplified }),
    answer: (record) => shortMeaning(record.meaning),
  },
};

/** Authored rows with a usable answer text, unique by answer text, in id order. */
function candidatesFor(pool: readonly ExamItemRecord[], part: ExamPart) {
  const spec = PART_SPECS[part];
  const seen = new Set<string>();
  const out: Array<{ record: ExamItemRecord; answer: string }> = [];
  for (const record of [...pool].sort((a, b) => a.id.localeCompare(b.id))) {
    const answer = spec.answer(record);
    if (!record.simplified.trim() || answer.length === 0 || seen.has(answer)) continue;
    seen.add(answer);
    out.push({ record, answer });
  }
  return out;
}

/** How many items a part can offer; below `OPTION_COUNT` the part is not offered. */
export function countAuthoredItems(pool: readonly ExamItemRecord[], part: ExamPart): number {
  const count = candidatesFor(pool, part).length;
  return count < OPTION_COUNT ? 0 : count;
}

/** One 20-item block of a mock. Returns `null` when the pool cannot supply `MOCK_ITEMS_PER_PART` items. */
function assemblePart(
  pool: readonly ExamItemRecord[],
  part: ExamPart,
  rng: () => number,
): AssembledItem[] | null {
  const candidates = candidatesFor(pool, part);
  if (candidates.length < OPTION_COUNT || candidates.length < MOCK_ITEMS_PER_PART) return null;

  const partSpec = PART_SPECS[part];
  const chosen = shuffled(candidates, rng).slice(0, MOCK_ITEMS_PER_PART);

  return chosen.map((entry) => {
    const others = candidates.filter((candidate) => candidate !== entry);
    const distractors = shuffled(others, rng).slice(0, OPTION_COUNT - 1);
    const ordered = shuffled([entry, ...distractors], rng);
    const options = ordered.map((candidate, index) => ({
      id: OPTION_IDS[index] as string,
      text: candidate.answer,
    }));
    const correctIndex = ordered.indexOf(entry);
    return {
      // Part-qualified: one authored word may serve as a listening and a reading item in the same
      // mock, and the answers key on `itemId`, so the two items must not share one.
      itemId: `${part}:${entry.record.id}`,
      part,
      prompt: partSpec.prompt(entry.record),
      options,
      correctOptionId: OPTION_IDS[correctIndex] as string,
      topic: entry.record.topic,
    };
  });
}

/**
 * Assemble one whole mock: `MOCK_ITEMS_PER_PART` listening items then the same number of reading
 * items, one seed stream, one time limit. Returns `null` when either part's pool is short (the
 * caller maps this to an error); a short pool is never shortened into a smaller mock.
 */
export function assembleMock(
  pool: readonly ExamItemRecord[],
  spec: { level: number; seed: number },
): AssembledMock | null {
  const rng = createRng(spec.seed);
  const items: AssembledItem[] = [];
  for (const part of EXAM_PARTS) {
    const block = assemblePart(pool, part, rng);
    if (!block) return null;
    items.push(...block);
  }

  return {
    level: spec.level,
    seed: spec.seed,
    timeLimitSeconds: MOCK_TIME_LIMIT_SECONDS,
    timeLimitSource: "mock_contract",
    items,
  };
}

/** Stable id of an assembled mock: it identifies `{level, seed}`, nothing is stored under it. */
export function mockIdFor(level: number, seed: number): string {
  return `hsk${level}-mock-${seed}`;
}

/** Strip the answer key from an assembled mock. */
export function toMockView(
  mock: AssembledMock,
  levelLabel: MockExamView["levelLabel"],
): MockExamView {
  const items: ExamItemView[] = mock.items.map(({ itemId, part, prompt, options }) => ({
    itemId,
    part,
    prompt,
    options,
  }));
  return {
    mockId: mockIdFor(mock.level, mock.seed),
    level: mock.level,
    seed: mock.seed,
    levelLabel,
    timeLimitSeconds: mock.timeLimitSeconds,
    timeLimitSource: mock.timeLimitSource,
    items,
  };
}
