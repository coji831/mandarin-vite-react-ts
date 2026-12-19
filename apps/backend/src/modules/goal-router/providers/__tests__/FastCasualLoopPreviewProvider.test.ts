/**
 * @file apps/backend/src/modules/goal-router/providers/__tests__/FastCasualLoopPreviewProvider.test.ts
 * @description Unit tests for `FastCasualLoopPreviewProvider` and its provider
 *   map registration (Epic 38 / Story 38-5): the Epic 35 `LoopPreview` shape,
 *   80/20/0 composition from `FAST_CASUAL_BAND_BOUNDS`, real top-200 samples,
 *   no writing or grammar item, determinism and the `standardHsk` slot unchanged.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, it, expect } from "vitest";
import {
  FAST_CASUAL_BAND_BOUNDS,
  SKILL_DIMENSIONS,
  STUDY_SKILL_MODES,
} from "@mandarin/shared-constants";
import {
  FastCasualLoopPreviewProvider,
  FAST_CASUAL_PREVIEW_SUMMARY,
  FAST_CASUAL_PREVIEW_TITLE,
} from "../FastCasualLoopPreviewProvider.js";
import { StandardHskLoopPreviewProvider } from "../StandardHskLoopPreviewProvider.js";
import { createLoopPreviewProviderMap } from "../loop-preview-provider-map.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PHASE2_DIR = path.resolve(__dirname, "../../../../../../../content/seed/phase2");

interface SeedWord {
  id: string;
  simplified: string;
  hskLevel: number | null;
}

const seedWords = JSON.parse(
  fs.readFileSync(path.join(PHASE2_DIR, "words.json"), "utf-8"),
) as SeedWord[];
const wordTags = JSON.parse(fs.readFileSync(path.join(PHASE2_DIR, "word-tags.json"), "utf-8")) as {
  casualSpokenRank: Array<{ wordId: string; rank: number }>;
};

describe("FastCasualLoopPreviewProvider (Epic 38 / Story 38-5)", () => {
  const provider = new FastCasualLoopPreviewProvider();

  it("exposes the fast_casual track and returns the LoopPreview shape", async () => {
    const preview = await provider.getPreview();

    expect(provider.track).toBe("fast_casual");
    expect(preview.track).toBe("fast_casual");
    expect(preview.title).toBe(FAST_CASUAL_PREVIEW_TITLE);
    expect(preview.summary).toBe(FAST_CASUAL_PREVIEW_SUMMARY);
    expect(Object.keys(preview).sort()).toEqual([
      "composition",
      "sampleItems",
      "summary",
      "title",
      "track",
    ]);
  });

  it("declares the 80/20/0 composition from FAST_CASUAL_BAND_BOUNDS, writing exactly 0", async () => {
    const { composition } = await provider.getPreview();

    expect(composition).toEqual([
      {
        skillMode: STUDY_SKILL_MODES.LISTENING_SPEAKING,
        ...FAST_CASUAL_BAND_BOUNDS.listening_speaking,
      },
      {
        skillMode: STUDY_SKILL_MODES.READING_RECOGNITION,
        ...FAST_CASUAL_BAND_BOUNDS.reading_recognition,
      },
      { skillMode: STUDY_SKILL_MODES.WRITING, min: 0, max: 0 },
    ]);
  });

  it("ships real top-200 samples with no handwriting and no grammar item", async () => {
    const { sampleItems } = await provider.getPreview();

    expect(sampleItems.length).toBeGreaterThanOrEqual(4);
    expect(sampleItems.length).toBeLessThanOrEqual(6);
    const dimensions = sampleItems.map((item) => item.skillDimension);
    expect(dimensions).toContain(SKILL_DIMENSIONS.AUDIO_SPOKEN);
    expect(dimensions).not.toContain(SKILL_DIMENSIONS.HANDWRITING);
    expect(sampleItems.some((item) => item.itemType === "grammar")).toBe(false);

    for (const item of sampleItems.filter((entry) => entry.itemType === "word")) {
      const rank = wordTags.casualSpokenRank.find((entry) => entry.wordId === item.itemId);
      expect(rank?.rank, `${item.itemId} casualSpokenRank`).toBeLessThanOrEqual(200);
      const word = seedWords.find((entry) => entry.id === item.itemId);
      expect(word?.simplified).toBe(item.front);
      expect(word?.hskLevel).toBe(item.hskLevel);
    }
  });

  it("is deterministic and returns fresh copies", async () => {
    const first = await provider.getPreview();
    const second = await provider.getPreview();

    expect(first).toEqual(second);
    expect(first.sampleItems).not.toBe(second.sampleItems);
    first.sampleItems[0].front = "mutated";
    first.composition[0].min = 0;
    const third = await provider.getPreview();
    expect(third.sampleItems[0].front).toBe("你好");
    expect(third.composition[0].min).toBe(FAST_CASUAL_BAND_BOUNDS.listening_speaking.min);
  });
});

describe("createLoopPreviewProviderMap with fastCasual (Epic 38 / Story 38-5)", () => {
  it("wires the fast_casual provider and leaves standardHsk unchanged", () => {
    const standardHsk = new StandardHskLoopPreviewProvider();
    const fastCasual = new FastCasualLoopPreviewProvider();
    const map = createLoopPreviewProviderMap(standardHsk, fastCasual);

    expect(map.standardHsk).toBe(standardHsk);
    expect(map.fastCasual).toBe(fastCasual);
  });
});
