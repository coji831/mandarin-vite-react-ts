/**
 * TranscriptParts.test.tsx — Epic 43 / Story 43-08. Component tests for the local transcript stand-ins:
 * the log region's live and busy contract, the bubble states, the static caret under reduced motion, and
 * the live region announcing a completed reply once.
 */
import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { createRef } from "react";
import { ChatTranscript } from "../ChatTranscript";
import { TurnBubble } from "../TurnBubble";
import { StreamingCaret } from "../StreamingCaret";
import { StreamingLiveRegion } from "../StreamingLiveRegion";

function mockReducedMotion(matches: boolean) {
  window.matchMedia = vi.fn().mockImplementation((query: string) => ({
    matches: matches && query === "(prefers-reduced-motion: reduce)",
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  })) as unknown as typeof window.matchMedia;
}

describe("ChatTranscript", () => {
  afterEach(() => mockReducedMotion(false));

  it("is a log region that does not announce its own additions", () => {
    render(
      <ChatTranscript label="Conversation" busy={false} scrollRef={createRef()} onScroll={() => {}}>
        <p>hello</p>
      </ChatTranscript>,
    );
    const log = screen.getByRole("log", { name: "Conversation" });
    expect(log.getAttribute("aria-live")).toBe("off");
    expect(log.getAttribute("aria-busy")).toBe("false");
    expect(log.getAttribute("tabindex")).toBe("0");
  });

  it("sets aria-busy while a turn streams", () => {
    render(
      <ChatTranscript label="Conversation" busy scrollRef={createRef()} onScroll={() => {}}>
        <p>streaming</p>
      </ChatTranscript>,
    );
    expect(screen.getByRole("log").getAttribute("aria-busy")).toBe("true");
  });
});

describe("TurnBubble", () => {
  it("labels the speaker and shows a completed assistant reply without a caret", () => {
    const { container } = render(
      <TurnBubble role="assistant" text="Say 谢谢." complete failed={false} />,
    );
    expect(screen.getByLabelText("Assistant said")).toBeTruthy();
    expect(screen.getByText("Say 谢谢.")).toBeTruthy();
    expect(container.querySelector("[data-testid='streaming-caret']")).toBeNull();
  });

  it("shows the caret while an assistant reply streams", () => {
    render(<TurnBubble role="assistant" text="Say" complete={false} failed={false} />);
    expect(screen.getByTestId("streaming-caret")).toBeTruthy();
  });

  it("states in text that a failed reply did not finish", () => {
    render(<TurnBubble role="assistant" text="Say" complete failed />);
    expect(screen.getByText("This reply did not finish.")).toBeTruthy();
  });

  it("never shows a caret on a user turn", () => {
    render(<TurnBubble role="user" text="thanks" complete={false} failed={false} />);
    expect(screen.queryByTestId("streaming-caret")).toBeNull();
  });
});

describe("StreamingCaret", () => {
  it("blinks by default", () => {
    mockReducedMotion(false);
    render(<StreamingCaret />);
    const caret = screen.getByTestId("streaming-caret");
    expect(caret.className).toBe("streaming-caret inline-block");
    expect(caret.getAttribute("aria-hidden")).toBe("true");
  });

  it("is static under prefers-reduced-motion", () => {
    mockReducedMotion(true);
    render(<StreamingCaret />);
    expect(screen.getByTestId("streaming-caret").className).toBe(
      "streaming-caret inline-block streaming-caret--static",
    );
  });

  it("is static when forced by the caller", () => {
    mockReducedMotion(false);
    render(<StreamingCaret staticMode />);
    expect(screen.getByTestId("streaming-caret").className).toContain("streaming-caret--static");
  });
});

describe("StreamingLiveRegion", () => {
  it("is an empty polite status before any reply completes", () => {
    render(<StreamingLiveRegion message={null} />);
    const region = screen.getByRole("status");
    expect(region.getAttribute("aria-live")).toBe("polite");
    expect(region.textContent).toBe("");
  });

  it("carries the completed reply once", () => {
    render(<StreamingLiveRegion message="Say 谢谢." />);
    expect(screen.getByRole("status").textContent).toBe("Assistant replied: Say 谢谢.");
  });
});
