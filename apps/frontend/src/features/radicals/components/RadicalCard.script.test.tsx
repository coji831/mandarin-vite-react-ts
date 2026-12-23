/**
 * @file RadicalCard.script.test.tsx
 * @description Radical glyphs follow the radical allowlist in traditional mode (Story 49-5).
 */
import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { showTraditionalScript } from "src/mocks/scriptMapFixture";
import { useScriptStore } from "shared/store";
import type { RadicalData } from "../types";
import { RadicalCard } from "./RadicalCard";

const RADICAL = {
  id: "rad_horse",
  glyph: "马",
  meaning: "horse",
  name_pinyin: "mǎ",
  stroke_count: 3,
  is_recommended: false,
} as RadicalData;

describe("RadicalCard script", () => {
  beforeEach(() => useScriptStore.getState().reset());

  it("shows the simplified radical by default", () => {
    render(<RadicalCard radical={RADICAL} />);
    expect(screen.getByText("马")).not.toHaveAttribute("lang");
  });

  it("shows the traditional radical", () => {
    showTraditionalScript();
    render(<RadicalCard radical={RADICAL} />);
    expect(screen.getByText("馬")).toHaveAttribute("lang", "zh-Hant");
  });
});
