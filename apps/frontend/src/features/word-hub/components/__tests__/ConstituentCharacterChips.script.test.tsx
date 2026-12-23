/**
 * @file ConstituentCharacterChips.script.test.tsx
 * @description Chips paint traditional text while the hub is opened with the simplified form
 * (Story 49-5).
 */
import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { showTraditionalScript } from "src/mocks/scriptMapFixture";
import { openHub, useScriptStore } from "shared/store";
import { ConstituentCharacterChips } from "../ConstituentCharacterChips";

vi.mock("shared/store", async (importOriginal) => ({
  ...(await importOriginal<typeof import("shared/store")>()),
  openHub: vi.fn(),
}));

describe("ConstituentCharacterChips script", () => {
  beforeEach(() => useScriptStore.getState().reset());

  it("shows the traditional glyph and keeps the hub request simplified", () => {
    showTraditionalScript();
    render(<ConstituentCharacterChips characters={[{ glyph: "爱", pinyin: "ài", meaning: "" }]} />);

    fireEvent.click(screen.getByRole("button", { name: "Character: 愛" }));

    expect(openHub).toHaveBeenCalledWith({ entityType: "character", entityId: "爱", label: "爱" });
  });
});
