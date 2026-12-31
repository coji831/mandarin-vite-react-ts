/**
 * @file pages/__tests__/ReadListPage.test.tsx
 * @description The read list at `/read` (Epic 54 / Story 54-2): HSK chips remembered on the
 * device, the guest and signed-in lines, the empty, loading and error states, and the routes
 * the controls go to. "Practise typing Pinyin" opens the typing drill (Story 54-5), never the reader.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Route, Routes } from "react-router-dom";
import { renderWithProviders } from "src/test-utils";
import { showTraditionalScript } from "src/mocks/scriptMapFixture";
import { useScriptStore } from "shared/store";
import { ReadListPage } from "../learn/readers/ReadListPage";
import {
  fetchPassages,
  usePassages,
  useReadLevelStore,
  type PassageSummary,
} from "features/readers";

vi.mock("features/readers/hooks/usePassages", () => ({
  usePassages: vi.fn(),
}));

vi.mock("features/hsk/services/hskGoalService", () => ({
  fetchHskGoal: vi.fn(async () => null),
  putHskGoal: vi.fn(),
}));
vi.mock("features/readers/services/passageService", () => ({
  fetchPassages: vi.fn(),
}));

const TEA: PassageSummary = {
  id: "p_tea",
  title: "At the tea shop",
  hskLevel: 1,
  knownShare: 0.96,
  completed: false,
};
const WEEKEND: PassageSummary = {
  id: "p_weekend",
  title: "A weekend plan",
  hskLevel: 1,
  knownShare: 0.88,
  completed: false,
};

function listState(overrides: Partial<ReturnType<typeof usePassages>> = {}) {
  return {
    passages: [TEA, WEEKEND],
    isLoading: false,
    hasError: false,
    isEmpty: false,
    retry: vi.fn(),
    ...overrides,
  };
}

/** The list at `/read`, and a marker for the reader at `/read/:passageId`. */
function renderListPage(auth: { isAuthenticated: boolean } = { isAuthenticated: true }) {
  return renderWithProviders(
    <Routes>
      <Route path="/read" element={<ReadListPage />} />
      <Route path="/read/typing" element={<p>TYPING</p>} />
      <Route path="/read/:passageId" element={<p>READER</p>} />
    </Routes>,
    { route: "/read", auth: auth as never },
  );
}

describe("ReadListPage (Epic 54 / Story 54-2)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useReadLevelStore.setState({ level: 1 });
    vi.mocked(usePassages).mockReturnValue(listState());
  });

  afterEach(() => {
    useScriptStore.getState().reset();
  });

  it("shows the title and HSK 1 to 6 chips, with HSK 1 selected and no All chip", () => {
    renderListPage();

    expect(screen.getByRole("heading", { name: "Read" })).toBeInTheDocument();
    const group = screen.getByRole("group", { name: "HSK level" });
    const chips = within(group).getAllByRole("button");
    expect(chips.map((chip) => chip.textContent)).toEqual([
      "HSK 1",
      "HSK 2",
      "HSK 3",
      "HSK 4",
      "HSK 5",
      "HSK 6",
    ]);
    expect(within(group).getByRole("button", { name: "HSK 1" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(screen.queryByRole("button", { name: "All" })).not.toBeInTheDocument();
  });

  it("asks for the chosen level and remembers it on the device", async () => {
    renderListPage();

    await userEvent.click(screen.getByRole("button", { name: "HSK 3" }));

    expect(useReadLevelStore.getState().level).toBe(3);
    expect(localStorage.getItem("pinyinpal.read.level")).toContain('"level":3');
    expect(vi.mocked(usePassages)).toHaveBeenLastCalledWith(3);
  });

  it("a signed-in learner sees the title and the share of known words", () => {
    renderListPage({ isAuthenticated: true });

    expect(screen.getByText("At the tea shop · 96% known")).toBeInTheDocument();
    expect(screen.getByText("A weekend plan · 88% known")).toBeInTheDocument();
  });

  it("a guest sees the title only", () => {
    renderListPage({ isAuthenticated: false });

    expect(screen.getByText("At the tea shop")).toBeInTheDocument();
    expect(screen.queryByText(/% known/)).not.toBeInTheDocument();
  });

  it("puts unfinished texts first and says Read for a finished one", () => {
    vi.mocked(usePassages).mockReturnValue(
      listState({ passages: [{ ...TEA, completed: true }, WEEKEND] }),
    );
    renderListPage();

    const weekend = screen.getByText("A weekend plan · 88% known");
    const finished = screen.getByText("At the tea shop · Read");
    expect(
      weekend.compareDocumentPosition(finished) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it("opens a text in the reader", async () => {
    renderListPage();

    await userEvent.click(screen.getByRole("button", { name: "Open At the tea shop" }));

    expect(screen.getByText("READER")).toBeInTheDocument();
  });

  it("shows the loading state while texts load", () => {
    vi.mocked(usePassages).mockReturnValue(listState({ isLoading: true, passages: [] }));
    renderListPage();

    expect(screen.getByRole("status", { name: "Loading texts" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Open / })).not.toBeInTheDocument();
  });

  it("shows the error with Try again, and the offline line when the browser is offline", async () => {
    const retry = vi.fn();
    vi.mocked(usePassages).mockReturnValue(listState({ hasError: true, passages: [], retry }));
    const online = Object.getOwnPropertyDescriptor(window.navigator, "onLine");
    Object.defineProperty(window.navigator, "onLine", { configurable: true, value: false });
    try {
      renderListPage();

      expect(screen.getByText("Texts could not be loaded.")).toBeInTheDocument();
      expect(
        screen.getByText("You are offline. Texts load when you are back online."),
      ).toBeInTheDocument();
      await userEvent.click(screen.getByRole("button", { name: "Try again" }));
      expect(retry).toHaveBeenCalledTimes(1);
    } finally {
      if (online) Object.defineProperty(window.navigator, "onLine", online);
    }
  });

  it("shows the empty notice for a level with no text, and moves to the nearest easier level that has one", async () => {
    useReadLevelStore.setState({ level: 3 });
    vi.mocked(usePassages).mockReturnValue(listState({ passages: [], isEmpty: true }));
    vi.mocked(fetchPassages).mockImplementation(async (hskLevel?: number) =>
      hskLevel === 2 ? [] : [TEA],
    );
    renderListPage();

    expect(screen.getByText("No passage at your level yet.")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Show an easier level" }));

    expect(useReadLevelStore.getState().level).toBe(1);
  });

  it("has no easier-level button at HSK 1", () => {
    vi.mocked(usePassages).mockReturnValue(listState({ passages: [], isEmpty: true }));
    renderListPage();

    expect(screen.getByText("No passage at your level yet.")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Show an easier level" })).not.toBeInTheDocument();
  });

  it("Practise typing Pinyin opens the typing drill, not the reader", async () => {
    renderListPage();

    await userEvent.click(screen.getByRole("button", { name: "Practise typing Pinyin" }));

    expect(screen.queryByText("READER")).not.toBeInTheDocument();
    expect(screen.getByText("TYPING")).toBeInTheDocument();
  });

  it("shows a title in traditional when the script preference is traditional", () => {
    showTraditionalScript();
    vi.mocked(usePassages).mockReturnValue(
      listState({ passages: [{ ...TEA, title: "学习" }], isLoading: false }),
    );
    renderListPage({ isAuthenticated: false });

    expect(screen.getByText("學習")).toHaveAttribute("lang", "zh-Hant");
  });
});
