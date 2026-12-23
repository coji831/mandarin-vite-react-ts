/**
 * @file HubIdentityCard.test.tsx
 * @description The hub glyph and script badge in both script modes (Story 49-5).
 */
import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { SCRIPT_MAP_FIXTURE, showTraditionalScript } from "src/mocks/scriptMapFixture";
import { useScriptStore } from "shared/store";
import { HubIdentityCard } from "../HubIdentityCard";

vi.mock("../../../hooks", () => ({
  useCharacterDetail: () => ({ data: undefined, loading: false }),
}));

describe("HubIdentityCard script badge", () => {
  beforeEach(() => {
    useScriptStore.getState().reset();
    useScriptStore.setState({ map: SCRIPT_MAP_FIXTURE, mapStatus: "ready" });
  });

  it("shows the simplified glyph with the traditional form as a badge", () => {
    render(<HubIdentityCard character="爱" />);

    expect(screen.getByText("爱")).not.toHaveAttribute("lang");
    expect(screen.getByText("传统: 愛")).toBeInTheDocument();
  });

  it("shows the traditional glyph with the simplified form as a badge", () => {
    showTraditionalScript();
    render(<HubIdentityCard character="爱" />);

    expect(screen.getByText("愛")).toHaveAttribute("lang", "zh-Hant");
    expect(screen.getByText("简体: 爱")).toBeInTheDocument();
  });

  it.each(["simplified", "traditional"] as const)(
    "omits the badge in %s mode when both forms are the same",
    (script) => {
      useScriptStore.setState({ script });
      render(<HubIdentityCard character="人" />);

      expect(screen.queryByText(/传统|简体/)).not.toBeInTheDocument();
    },
  );
});
