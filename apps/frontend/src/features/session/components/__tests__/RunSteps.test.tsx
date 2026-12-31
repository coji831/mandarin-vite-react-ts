/**
 * @file features/session/components/__tests__/RunSteps.test.tsx
 * @description The run's step bodies (Epic 51 / Story 51-6): "Play slowly" plays at the slowest reader speed, and "Show meaning" reveals the sentence translation (Epic 54 / Story 54-6).
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, act } from "@testing-library/react";
import type { SessionRunItem } from "@mandarin/shared-types";

const mocks = vi.hoisted(() => {
  const listeners = new Set<() => void>();
  return {
    play: vi.fn(),
    setRate: vi.fn(),
    listeners,
    on: (_type: string, listener: () => void) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
});

vi.mock("shared/audio", () => ({
  getAudioManager: () => ({ setRate: mocks.setRate, on: mocks.on }),
}));

// useRunAudio (shared) reads useAudioItemPlayback from its own folder, so mock the module itself.
vi.mock("shared/hooks/useAudioItemPlayback", () => ({
  useAudioItemPlayback: () => ({ play: mocks.play, isLoading: false }),
}));
// RunSteps imports SentenceDisplay from the readers barrel, so mock the barrel and keep its other exports.
vi.mock("features/readers/step", async (importOriginal) => ({
  ...(await importOriginal<typeof import("features/readers")>()),
  SentenceDisplay: () => null,
}));

import { MissBody, PlayPassage, ReadBody } from "../RunSteps";

const item: SessionRunItem = {
  id: "w1",
  itemId: "word-ni",
  character: "你",
  pinyin: "ni3",
  meaning: "you",
  isNew: false,
  skillDimension: null,
};

describe("run step bodies", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("Play slowly plays the character at the slowest reader speed", () => {
    render(<MissBody item={item} saved={false} />);

    fireEvent.click(screen.getByRole("button", { name: "Play slowly" }));

    expect(mocks.setRate).toHaveBeenCalledWith(0.75);
    expect(mocks.play).toHaveBeenCalledWith("你", { textIsChinese: true });
  });

  it.each([
    ["Play slowly", <MissBody key="miss" item={item} saved={false} />],
    ["Play", <PlayPassage key="read" text="你好" />],
  ])("%s says so when no audio can play", (name, element) => {
    render(element);
    expect(screen.queryByText("Audio is unavailable right now.")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name }));
    act(() => mocks.listeners.forEach((listener) => listener()));

    expect(screen.getByText("Audio is unavailable right now.").getAttribute("role")).toBe("status");
  });

  it("says the passage did not load, not that there is none", () => {
    render(<ReadBody passage={null} failed rated={null} />);

    expect(screen.getByText("The passage could not load.")).toBeTruthy();
  });

  it("Show meaning reveals the sentence translation, not its pinyin (Story 54-6)", () => {
    render(
      <ReadBody
        passage={{
          title: "Tea",
          knownShare: 0.96,
          translation: "Hello",
          sentence: { index: 0, text: "你好", pinyin: "nǐ hǎo", words: [] },
        }}
        rated={null}
      />,
    );

    expect(screen.queryByText("Hello")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Show meaning" }));
    expect(screen.getByText("Hello")).toBeTruthy();
    expect(screen.queryByText("nǐ hǎo")).toBeNull();
  });

  it("leaves out the Show meaning control when the text has no translation", () => {
    render(
      <ReadBody
        passage={{
          title: "Tea",
          knownShare: 0.96,
          translation: null,
          sentence: { index: 0, text: "你好", pinyin: "nǐ hǎo", words: [] },
        }}
        rated={null}
      />,
    );

    expect(screen.queryByRole("button", { name: "Show meaning" })).toBeNull();
  });

  it("shows the share of known words from knownShare", () => {
    render(
      <ReadBody
        passage={{
          title: "Tea",
          knownShare: 0.96,
          translation: null,
          sentence: { index: 0, text: "你好", pinyin: "nǐ hǎo", words: [] },
        }}
        rated={null}
      />,
    );

    expect(screen.getByText("96% words you know")).toBeTruthy();
  });
});
