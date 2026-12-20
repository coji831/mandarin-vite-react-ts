/**
 * @file pages/__tests__/ReadersPage.explainSlot.test.tsx
 * @description Live placement of the Explain slot in the reader (Epic 42 / Story 42-7). The slot
 * explains the WORD the reader has selected: it mounts with the selected word's id once the
 * popover lookup resolves, and it does not render when no word is selected or the lookup is not ready.
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { screen } from "@testing-library/react";
import { Route, Routes } from "react-router-dom";
import { renderWithProviders } from "src/test-utils";
import { ReadersPage } from "../learn/readers/ReadersPage";

let selectedGlyph: string | null = null;

vi.mock("features/readers/stores", async () => {
  const actual =
    await vi.importActual<typeof import("features/readers/stores")>("features/readers/stores");
  return {
    ...actual,
    useReadingStore: Object.assign(
      (selector?: (s: Record<string, unknown>) => unknown) => {
        const state = {
          currentPassageId: null,
          mode: "detail",
          popover: { glyph: selectedGlyph, position: null },
          currentSentence: 0,
          completedPassages: new Set<string>(),
          bookmarkedPassages: new Set<string>(),
          isAuthenticated: true,
          openPopover: vi.fn(),
          closePopover: vi.fn(),
          setPassageId: vi.fn(),
          setMode: vi.fn(),
          setCurrentSentence: vi.fn(),
          markCompleted: vi.fn(),
          fetchBookmarks: vi.fn(),
          toggleBookmark: vi.fn(),
          setIsAuthenticated: vi.fn(),
        };
        return selector ? selector(state) : state;
      },
      {
        getState: () => ({
          setPassageId: vi.fn(),
          setMode: vi.fn(),
          popover: { glyph: selectedGlyph, position: null },
        }),
      },
    ),
  };
});

vi.mock("features/readers/hooks/usePassages", () => ({
  usePassages: vi.fn(() => ({
    passages: [],
    isLoading: false,
    hasError: false,
    isEmpty: true,
    retry: vi.fn(),
  })),
}));

vi.mock("features/readers/hooks/useGeneratePassage", () => ({
  useGeneratePassage: vi.fn(() => ({
    isGenerating: false,
    generatedId: null,
    hasError: false,
    generate: vi.fn(),
    reset: vi.fn(),
  })),
}));

vi.mock("features/readers/hooks/usePassageDetail", () => ({
  usePassageDetail: vi.fn(() => ({
    passage: {
      id: "p1",
      title: "Test passage",
      hskLevel: 2,
      sentences: [],
    },
    isLoading: false,
    hasError: false,
    retry: vi.fn(),
  })),
}));

vi.mock("features/readers/hooks/usePivotStatus", () => ({
  usePivotStatus: vi.fn(() => ({
    state: "idle",
    pivoted: false,
    needsPreview: false,
    acknowledging: false,
    acknowledgeFailed: false,
    acknowledge: vi.fn(),
    retry: vi.fn(),
    status: null,
    lastKnown: null,
  })),
}));

const mockUseWordLookup = vi.fn();
vi.mock("features/readers/hooks/useWordLookup", () => ({
  useWordLookup: (glyph: string) => mockUseWordLookup(glyph),
}));

// The popover's own behaviour has its own tests; this page test only needs its layout: the action
// row first, then the explain slot the page hands it (Epic 42 / 42-7, slot below the actions).
vi.mock("features/readers/components/WordPopover", () => ({
  WordPopover: (props: { explainSlot?: React.ReactNode }) => (
    <div data-testid="word-popover">
      <div>
        <button type="button">Save</button>
        <button type="button">View Details</button>
      </div>
      {props.explainSlot}
    </div>
  ),
}));

// The sentence list is not under test.
vi.mock("features/readers/components/ReadingView", () => ({
  ReadingView: (props: { children?: React.ReactNode }) => (
    <div data-testid="reading-view">{props.children}</div>
  ),
}));

// The slot container has its own tests; here it exposes the subject the page hands it.
vi.mock("features/explain/ExplainSlot", () => ({
  ExplainSlot: (props: { subject: { contentId: string; kind: string; level: number } }) => (
    <div
      data-testid="explain-slot"
      data-content-id={props.subject.contentId}
      data-kind={props.subject.kind}
      data-level={String(props.subject.level)}
    />
  ),
}));

function renderReader() {
  return renderWithProviders(
    <Routes>
      <Route path="/learn/readers/:passageId" element={<ReadersPage />} />
    </Routes>,
    { route: "/learn/readers/p1", auth: { isAuthenticated: true } },
  );
}

describe("ReadersPage explain slot (Epic 42 / Story 42-7)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    selectedGlyph = null;
    mockUseWordLookup.mockReturnValue({ status: "loading", data: null, retry: vi.fn() });
  });

  it("does not mount the slot when the reader has no selected word", () => {
    renderReader();
    expect(screen.getByTestId("reading-view")).toBeInTheDocument();
    expect(screen.queryByTestId("explain-slot")).not.toBeInTheDocument();
  });

  it("mounts the slot for the selected word once its lookup resolves", () => {
    selectedGlyph = "我";
    mockUseWordLookup.mockReturnValue({
      status: "ready",
      data: {
        glyph: "我",
        wordId: "word-wo",
        pinyin: "wǒ",
        toneNumbers: [3],
        gloss: "I, me",
        saveDimension: null,
      },
      retry: vi.fn(),
    });
    renderReader();
    const slot = screen.getByTestId("explain-slot");
    expect(slot).toHaveAttribute("data-content-id", "word-wo");
    expect(slot).toHaveAttribute("data-kind", "word");
    expect(slot).toHaveAttribute("data-level", "2");
    expect(mockUseWordLookup).toHaveBeenCalledWith("我");
  });

  it("renders the slot after the popover action row in DOM order", () => {
    selectedGlyph = "我";
    mockUseWordLookup.mockReturnValue({
      status: "ready",
      data: {
        glyph: "我",
        wordId: "word-wo",
        pinyin: "wǒ",
        toneNumbers: [3],
        gloss: "I, me",
        saveDimension: null,
      },
      retry: vi.fn(),
    });
    renderReader();
    const actions = screen.getByRole("button", { name: "View Details" });
    const slot = screen.getByTestId("explain-slot");
    expect(actions.compareDocumentPosition(slot) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(screen.getByTestId("word-popover")).toContainElement(slot);
    expect(screen.getByTestId("reading-view")).not.toContainElement(slot);
  });

  it("does not mount the slot while the selected word is still resolving", () => {
    selectedGlyph = "我";
    renderReader();
    expect(screen.queryByTestId("explain-slot")).not.toBeInTheDocument();
  });

  it("does not mount the slot for an unknown glyph (no word row)", () => {
    selectedGlyph = "龘";
    mockUseWordLookup.mockReturnValue({ status: "missing", data: null, retry: vi.fn() });
    renderReader();
    expect(screen.queryByTestId("explain-slot")).not.toBeInTheDocument();
  });
});
