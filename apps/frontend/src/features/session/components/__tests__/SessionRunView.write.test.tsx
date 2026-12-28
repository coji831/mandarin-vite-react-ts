/**
 * @file features/session/components/__tests__/SessionRunView.write.test.tsx
 * @description The write step through the daily run (Epic 51 / Story 51-7). Pins the stub: while the character's stroke
 *   data has not loaded, Check is disabled (stub: replaced by epic 55). With the total known, drawing and Check reach
 *   the result and save the self-grade. The run service, auth and the stroke player are mocked.
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import type { ReviewItem } from "../../../review/types";

const mocks = vi.hoisted(() => ({
  strokeTotal: null as number | null,
  fetchRunItems: vi.fn(),
  fetchRunPassage: vi.fn(),
  fetchNewRunWord: vi.fn(),
  recordRunRating: vi.fn(),
  recordRunWrite: vi.fn(),
}));

vi.mock("../../services/runService", () => ({
  fetchRunItems: mocks.fetchRunItems,
  fetchRunPassage: mocks.fetchRunPassage,
  fetchNewRunWord: mocks.fetchNewRunWord,
  recordRunRating: mocks.recordRunRating,
  recordRunWrite: mocks.recordRunWrite,
}));
vi.mock("../../services/sessionRunService", () => ({
  fetchSavedRun: vi.fn(async () => null),
  saveRunPosition: vi.fn(async () => null),
  clearSavedRun: vi.fn(async () => undefined),
}));
vi.mock("../../../auth", () => ({
  useAuth: () => ({ isAuthenticated: true, user: { id: "user-1" } }),
}));
vi.mock("shared/hooks", () => ({
  useAudioItemPlayback: () => ({ play: vi.fn(), isLoading: false }),
}));
vi.mock("../../../readers", () => ({
  SentenceDisplay: () => null,
}));
vi.mock("../../../../shared/components/CharacterStroke/CharacterStrokePlayer", async () => {
  const React = await import("react");
  return {
    CharacterStrokePlayer: ({ onStrokeCount }: { onStrokeCount?: (n: number) => void }) => {
      React.useEffect(() => {
        if (mocks.strokeTotal !== null) onStrokeCount?.(mocks.strokeTotal);
      }, [onStrokeCount]);
      return React.createElement("div", { "data-testid": "guide" });
    },
  };
});

import { SessionRunView } from "../SessionRunView";

const item: ReviewItem = {
  id: "c1",
  itemType: "word",
  itemId: "大",
  front: "dà",
  back: "big",
  plainPinyin: "da",
  correctTone: 4,
  meaning: "big",
  character: "大",
};

async function reachWriteStep() {
  render(
    <MemoryRouter>
      <SessionRunView />
    </MemoryRouter>,
  );
  fireEvent.click(await screen.findByRole("button", { name: "Show answer" }));
  fireEvent.click(screen.getByRole("button", { name: "Good" }));
  fireEvent.click(screen.getByRole("button", { name: "I understood it" }));
  // The frame heading repeats this prompt (story 51-10), so the body prompt is the element to wait for.
  await screen.findByText("Write it from memory", { selector: "p" });
}

describe("SessionRunView write step", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.strokeTotal = null;
    mocks.fetchRunItems.mockResolvedValue([item]);
    mocks.fetchRunPassage.mockResolvedValue(null);
    mocks.fetchNewRunWord.mockResolvedValue(null);
    mocks.recordRunRating.mockResolvedValue("saved");
    mocks.recordRunWrite.mockResolvedValue(true);
  });

  it("keeps Check disabled while the stroke data has not loaded (stub: replaced by epic 55)", async () => {
    await reachWriteStep();

    expect(screen.getByRole("button", { name: "Check" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Skip this" })).toBeEnabled();
    expect(mocks.recordRunWrite).not.toHaveBeenCalled();
  });

  it("compares the strokes with the total and reaches the result with the save line", async () => {
    mocks.strokeTotal = 9;
    await reachWriteStep();

    const overlay = screen.getByTestId("trace-overlay");
    for (let i = 0; i < 8; i++) {
      fireEvent.pointerDown(overlay, { clientX: 10 + i, clientY: 10 });
      fireEvent.pointerUp(overlay, { clientX: 10 + i, clientY: 10 });
    }

    const check = screen.getByRole("button", { name: "Check" });
    expect(check).toBeEnabled();
    fireEvent.click(check);

    expect(await screen.findByText("Not quite")).toBeInTheDocument();
    expect(mocks.recordRunWrite).toHaveBeenCalledWith("user-1", "大", "needs_practice");
    await waitFor(() =>
      expect(
        screen.getByText("8 strokes written, 9 needed. Saved; it comes back tomorrow."),
      ).toBeInTheDocument(),
    );
  });
});
