/**
 * @file apps/backend/src/modules/exam-prep/services/mock-assembly.ts
 * @description Pure mock assembly for Epic 46 / Story 46-4. Same pool, level, part and seed give
 *   the same mock, item for item and option for option. No clock, no I/O, no LLM: items come from
 *   authored words only.
 */
import { pinyinStringToToneMarks } from "../../../shared/utils/pinyinFormatUtils.js";
import {
  MOCK_ITEM_COUNT,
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

function shortMeaning(meaning: string): string {
  return meaning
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
    answer: (record) => pinyinStringToToneMarks(record.pinyin.trim()),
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

/**
 * Assemble one mock part. Returns `null` when the pool cannot supply `count` items (the caller
 * maps this to an error); a short pool is never shortened into a smaller mock.
 */
export function assembleMock(
  pool: readonly ExamItemRecord[],
  spec: { level: number; part: ExamPart; seed: number; count?: number },
): AssembledMock | null {
  const candidates = candidatesFor(pool, spec.part);
  const count = spec.count ?? MOCK_ITEM_COUNT;
  if (candidates.length < OPTION_COUNT || candidates.length < count) return null;

  const partSpec = PART_SPECS[spec.part];
  const rng = createRng(spec.seed);
  const chosen = shuffled(candidates, rng).slice(0, count);

  const items: AssembledItem[] = chosen.map((entry) => {
    const others = candidates.filter((candidate) => candidate !== entry);
    const distractors = shuffled(others, rng).slice(0, OPTION_COUNT - 1);
    const ordered = shuffled([entry, ...distractors], rng);
    const options = ordered.map((candidate, index) => ({
      id: OPTION_IDS[index] as string,
      text: candidate.answer,
    }));
    const correctIndex = ordered.indexOf(entry);
    return {
      itemId: entry.record.id,
      prompt: partSpec.prompt(entry.record),
      options,
      correctOptionId: OPTION_IDS[correctIndex] as string,
    };
  });

  return {
    level: spec.level,
    part: spec.part,
    seed: spec.seed,
    timeLimitSeconds: MOCK_TIME_LIMIT_SECONDS,
    timeLimitSource: "mock_contract",
    items,
  };
}

/** Stable id of an assembled mock: it identifies `{level, part, seed}`, nothing is stored under it. */
export function mockIdFor(level: number, part: ExamPart, seed: number): string {
  return `hsk${level}-${part}-${seed}`;
}

/** Strip the answer key from an assembled mock. */
export function toMockView(
  mock: AssembledMock,
  levelLabel: MockExamView["levelLabel"],
): MockExamView {
  const items: ExamItemView[] = mock.items.map(({ itemId, prompt, options }) => ({
    itemId,
    prompt,
    options,
  }));
  return {
    mockId: mockIdFor(mock.level, mock.part, mock.seed),
    level: mock.level,
    part: mock.part,
    seed: mock.seed,
    levelLabel,
    timeLimitSeconds: mock.timeLimitSeconds,
    timeLimitSource: mock.timeLimitSource,
    items,
  };
}
