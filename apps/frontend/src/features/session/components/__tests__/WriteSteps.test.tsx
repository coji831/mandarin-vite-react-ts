/**
 * @file features/session/components/__tests__/WriteSteps.test.tsx
 * @description The write step body and result (Epic 51 / Story 51-7): the guide is hidden until "Show strokes", Clear
 *   needs a stroke, and the result shows the verdict, the count and the save line. The stroke player is mocked.
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import type { SessionRunItem } from "@mandarin/shared-types";
import type { UseWriteStepResult, WriteResult } from "../../hooks/useWriteStep";

vi.mock("../../../../shared/components/CharacterStroke/CharacterStrokePlayer", () => ({
  CharacterStrokePlayer: () => <div data-testid="guide" />,
}));

import { WriteBody, WriteResultBody } from "../WriteSteps";

const item: SessionRunItem = {
  id: "c1",
  itemId: "大",
  character: "大",
  pinyin: "da4",
  meaning: "big",
  isNew: false,
  skillDimension: null,
};

function writeStub(overrides: Partial<UseWriteStepResult> = {}): UseWriteStepResult {
  return {
    strokes: [],
    needed: 3,
    result: null,
    status: "idle",
    beginStroke: vi.fn(),
    extendStroke: vi.fn(),
    endStroke: vi.fn(),
    clearStrokes: vi.fn(),
    setNeeded: vi.fn(),
    check: vi.fn(() => true),
    tryAgain: vi.fn(),
    reset: vi.fn(),
    ...overrides,
  };
}

describe("WriteBody", () => {
  beforeEach(() => vi.clearAllMocks());

  it("shows the prompt, the pinyin and meaning line, and the guide only after Show strokes", () => {
    render(<WriteBody item={item} write={writeStub()} />);

    expect(screen.getByText("dà · big")).toBeInTheDocument();
    const guide = screen.getByTestId("guide").parentElement;
    expect(guide).toHaveAttribute("hidden");
    expect(screen.queryByText("The strokes of the character play here, one at a time.")).toBeNull();

    const show = screen.getByRole("button", { name: "Show strokes" });
    expect(show).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(show);

    expect(show).toHaveAttribute("aria-expanded", "true");
    expect(guide).not.toHaveAttribute("hidden");
    expect(
      screen.getByText("The strokes of the character play here, one at a time."),
    ).toBeInTheDocument();
  });

  it("disables Clear until the learner has drawn a stroke", () => {
    const { rerender } = render(<WriteBody item={item} write={writeStub()} />);
    expect(screen.getByRole("button", { name: "Clear" })).toBeDisabled();

    rerender(<WriteBody item={item} write={writeStub({ strokes: [[{ x: 1, y: 1 }]] })} />);
    expect(screen.getByRole("button", { name: "Clear" })).toBeEnabled();
  });
});

describe("WriteResultBody", () => {
  beforeEach(() => vi.clearAllMocks());

  const mismatch: WriteResult = { written: 8, needed: 9, selfGrade: "needs_practice" };

  it("shows Not quite, the count and the saved line, and Try again", () => {
    const onTryAgain = vi.fn();
    render(
      <WriteResultBody
        line="dà · big"
        character="大"
        result={mismatch}
        status="saved"
        onTryAgain={onTryAgain}
      />,
    );

    expect(screen.getByText("Not quite")).toBeInTheDocument();
    expect(
      screen.getByText("8 strokes written, 9 needed. Saved; it comes back tomorrow."),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(onTryAgain).toHaveBeenCalledTimes(1);
  });

  it("shows the kept line when the save did not send", () => {
    render(
      <WriteResultBody
        line="dà · big"
        character="大"
        result={mismatch}
        status="kept"
        onTryAgain={vi.fn()}
      />,
    );

    expect(
      screen.getByText("8 strokes written, 9 needed. Kept on this device; it will send again."),
    ).toBeInTheDocument();
  });

  it("shows Got it for an exact match", () => {
    render(
      <WriteResultBody
        line="dà · big"
        character="大"
        result={{ written: 3, needed: 3, selfGrade: "got_it" }}
        status="sending"
        onTryAgain={vi.fn()}
      />,
    );

    expect(screen.getByText("Got it")).toBeInTheDocument();
  });

  it("renders nothing before a check has run", () => {
    const { container } = render(
      <WriteResultBody
        line="dà · big"
        character="大"
        result={null}
        status="idle"
        onTryAgain={vi.fn()}
      />,
    );
    expect(container).toBeEmptyDOMElement();
  });
});
