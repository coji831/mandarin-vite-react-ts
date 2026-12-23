/**
 * @file CharacterSearchBar.test.tsx
 * @description Traditional input selects the simplified character the stroke data is keyed by
 * (Story 49-5).
 */
import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { showTraditionalScript } from "src/mocks/scriptMapFixture";
import { useScriptStore } from "shared/store";
import { CharacterSearchBar } from "../CharacterSearchBar";

function search(value: string): void {
  fireEvent.change(screen.getByRole("textbox"), { target: { value } });
  fireEvent.click(screen.getByRole("button", { name: "Search" }));
}

describe("CharacterSearchBar script", () => {
  beforeEach(() => useScriptStore.getState().reset());

  it("selects the simplified form of a typed traditional character", () => {
    showTraditionalScript();
    const onSelect = vi.fn();
    render(<CharacterSearchBar onCharacterSelect={onSelect} />);

    search("愛");

    expect(onSelect).toHaveBeenCalledWith("爱");
  });

  it("passes input through while simplified", () => {
    const onSelect = vi.fn();
    render(<CharacterSearchBar onCharacterSelect={onSelect} />);

    search("愛");

    expect(onSelect).toHaveBeenCalledWith("愛");
  });
});
