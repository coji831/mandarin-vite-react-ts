/**
 * @file apps/backend/src/modules/goal-router/providers/__tests__/StandardHskLoopPreviewProvider.test.ts
 * @description Unit tests for `StandardHskLoopPreviewProvider` and the
 *   provider map (Epic 35 / Story 35-13, D3): deterministic output, 4–6
 *   sample items spanning the three bands, one chunk frame and one
 *   writing-subset character, no learner state, and `fastCasual: null`.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, it, expect } from "vitest";
import { SKILL_DIMENSIONS, STUDY_BAND_BOUNDS, STUDY_SKILL_MODES } from "@mandarin/shared-constants";
import type { LoopPreviewItem, StudySkillMode } from "@mandarin/shared-types";
import {
  StandardHskLoopPreviewProvider,
  STANDARD_HSK_PREVIEW_SUMMARY,
  STANDARD_HSK_PREVIEW_TITLE,
} from "../StandardHskLoopPreviewProvider.js";
import { createLoopPreviewProviderMap } from "../loop-preview-provider-map.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const BACKEND_ROOT = path.resolve(__dirname, "../../../../..");
const PHASE2_DIR = path.resolve(BACKEND_ROOT, "../../content/seed/phase2");

interface SeedCharacter {
  id: string;
  glyph: string;
  hskLevel: number | null;
}

interface CharacterTags {
  isHskHandwritingSubset: string[];
}

const seedCharacters = JSON.parse(
  fs.readFileSync(path.join(PHASE2_DIR, "characters.json"), "utf-8"),
) as SeedCharacter[];
const characterTags = JSON.parse(
  fs.readFileSync(path.join(PHASE2_DIR, "character-tags.json"), "utf-8"),
) as CharacterTags;

/** Map a preview sample item onto the study band it illustrates. */
function bandOf(item: LoopPreviewItem): StudySkillMode | null {
  if (item.itemType === "chunk_frame" || item.skillDimension === SKILL_DIMENSIONS.AUDIO_SPOKEN) {
    return STUDY_SKILL_MODES.LISTENING_SPEAKING;
  }
  if (item.itemType === "grammar" || item.skillDimension === SKILL_DIMENSIONS.DIGITAL_RECOGNITION) {
    return STUDY_SKILL_MODES.READING_RECOGNITION;
  }
  if (item.skillDimension === SKILL_DIMENSIONS.HANDWRITING) {
    return STUDY_SKILL_MODES.WRITING;
  }
  return null;
}

describe("StandardHskLoopPreviewProvider (Epic 35 / Story 35-13)", () => {
  const provider = new StandardHskLoopPreviewProvider();

  it("exposes the standard_hsk track and no constructor dependencies", () => {
    expect(provider.track).toBe("standard_hsk");
    // No learner state: a fresh instance with no injected state returns the same preview.
    expect(new StandardHskLoopPreviewProvider()).toBeInstanceOf(StandardHskLoopPreviewProvider);
  });

  it("is deterministic: two calls deeply equal and return fresh copies", async () => {
    const first = await provider.getPreview();
    const second = await provider.getPreview();

    expect(first).toEqual(second);
    expect(first).not.toBe(second);
    expect(first.sampleItems).not.toBe(second.sampleItems);

    first.sampleItems[0].front = "mutated";
    first.composition[0].min = 0;
    const third = await provider.getPreview();
    expect(third.sampleItems[0].front).toBe("你好");
    expect(third.composition[0].min).toBe(STUDY_BAND_BOUNDS.listening_speaking.min);
  });

  it("returns the fixed title, summary and standard_hsk track", async () => {
    const preview = await provider.getPreview();

    expect(preview.track).toBe("standard_hsk");
    expect(preview.title).toBe(STANDARD_HSK_PREVIEW_TITLE);
    expect(preview.summary).toBe(STANDARD_HSK_PREVIEW_SUMMARY);
    expect(preview.title.length).toBeGreaterThan(0);
    expect(preview.summary.length).toBeGreaterThan(0);
  });

  it("declares the three composition bands from STUDY_BAND_BOUNDS in band order", async () => {
    const preview = await provider.getPreview();

    expect(preview.composition).toEqual([
      {
        skillMode: STUDY_SKILL_MODES.LISTENING_SPEAKING,
        min: STUDY_BAND_BOUNDS.listening_speaking.min,
        max: STUDY_BAND_BOUNDS.listening_speaking.max,
      },
      {
        skillMode: STUDY_SKILL_MODES.READING_RECOGNITION,
        min: STUDY_BAND_BOUNDS.reading_recognition.min,
        max: STUDY_BAND_BOUNDS.reading_recognition.max,
      },
      {
        skillMode: STUDY_SKILL_MODES.WRITING,
        min: STUDY_BAND_BOUNDS.writing.min,
        max: STUDY_BAND_BOUNDS.writing.max,
      },
    ]);
  });

  it("ships 4–6 sample items spanning all three bands with non-empty copy", async () => {
    const { sampleItems } = await provider.getPreview();

    expect(sampleItems.length).toBeGreaterThanOrEqual(4);
    expect(sampleItems.length).toBeLessThanOrEqual(6);

    const bands = new Set(sampleItems.map(bandOf));
    expect(bands.has(STUDY_SKILL_MODES.LISTENING_SPEAKING)).toBe(true);
    expect(bands.has(STUDY_SKILL_MODES.READING_RECOGNITION)).toBe(true);
    expect(bands.has(STUDY_SKILL_MODES.WRITING)).toBe(true);
    expect(bands.has(null)).toBe(false);

    for (const item of sampleItems) {
      expect(item.itemType.length, "itemType").toBeGreaterThan(0);
      expect(item.itemId.length, "itemId").toBeGreaterThan(0);
      expect(item.front.length, `front for ${item.itemId}`).toBeGreaterThan(0);
      expect(item.back.length, `back for ${item.itemId}`).toBeGreaterThan(0);
      if (item.hskLevel !== null) {
        expect([1, 2]).toContain(item.hskLevel);
      }
    }
  });

  it("includes exactly one chunk frame and one writing-subset character", async () => {
    const { sampleItems } = await provider.getPreview();

    const chunkFrames = sampleItems.filter((item) => item.itemType === "chunk_frame");
    expect(chunkFrames).toHaveLength(1);
    expect(chunkFrames[0]).toMatchObject({
      itemId: "chunk_001",
      front: "你好",
      skillDimension: null,
      hskLevel: null,
    });

    const writingItems = sampleItems.filter(
      (item) => item.skillDimension === SKILL_DIMENSIONS.HANDWRITING,
    );
    expect(writingItems).toHaveLength(1);
    const writingItem = writingItems[0];
    expect(writingItem.itemType).toBe("character");
    expect(writingItem.itemId).toBe("ch_23398");
    expect(writingItem.front).toBe("学");
    expect(writingItem.hskLevel).toBe(1);

    // The writing sample is a real HSK 1–2 character flagged in the writing subset.
    expect(characterTags.isHskHandwritingSubset).toContain(writingItem.itemId);
    const seedCharacter = seedCharacters.find((character) => character.id === writingItem.itemId);
    expect(seedCharacter?.glyph).toBe(writingItem.front);
    expect([1, 2]).toContain(seedCharacter?.hskLevel);
  });
});

describe("createLoopPreviewProviderMap (Epic 35 / Story 35-13)", () => {
  it("binds standardHsk and leaves the fastCasual slot null when no adapter is passed", () => {
    const standardHsk = new StandardHskLoopPreviewProvider();
    const map = createLoopPreviewProviderMap(standardHsk);

    expect(map.standardHsk).toBe(standardHsk);
    expect(map.fastCasual).toBeNull();
  });
});
