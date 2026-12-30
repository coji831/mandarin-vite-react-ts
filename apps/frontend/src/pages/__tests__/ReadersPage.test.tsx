/**
 * @file pages/__tests__/ReadersPage.test.tsx
 * @description The reader at `/read/:passageId` (Epic 54 / Story 54-3), against MSW.
 *
 * Covers: loading and error frames with retry; "Show pinyin" off at each open; "Show meaning";
 * a tapped word opens the word sheet; "Finish reading" marks a signed-in text finished and returns
 * to the list, a failed save stays on the reader, and a guest only returns.
 */
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { AuthContext, type AuthContextValue, type User } from "features/auth";
import { useReadingStore } from "features/readers";
import { server } from "src/mocks/server";
import { ReadersPage } from "../learn/readers/ReadersPage";

const API = "http://localhost:3001/api/v1/readers";
const PASSAGE_URL = `${API}/passages/p1`;
const SESSION_URL = `${API}/sessions/p1`;
const COMPLETE_URL = `${API}/sessions/p1/complete`;
const LOOKUP_URL = `${API}/words/你`;

const USER: User = {
  id: "user-reader",
  email: "learner@example.com",
  displayName: "Learner",
  createdAt: "2026-01-01T00:00:00Z",
  updatedAt: "2026-01-01T00:00:00Z",
};

function authFor(signedIn: boolean): AuthContextValue {
  return {
    user: signedIn ? USER : null,
    isLoading: false,
    isAuthenticated: signedIn,
    login: async () => {},
    register: async () => ({
      id: "u-test",
      email: "test@example.com",
      displayName: null,
      createdAt: "",
      updatedAt: "",
    }),
    logout: async () => {},
    refreshTokens: async () => "token",
  };
}

const PASSAGE_BODY = {
  id: "p1",
  title: "在茶馆",
  hskLevel: 1,
  wordCount: 2,
  mode: "pinyin_assisted",
  sentences: [
    {
      index: 0,
      text: "你好。",
      pinyin: "nǐ hǎo.",
      translation: "Hello.",
      words: [
        { glyph: "你", wordId: "w1", hskLevel: 1, pinyin: "nǐ", isKnown: false },
        { glyph: "好", wordId: "w2", hskLevel: 1, pinyin: "hǎo", isKnown: false },
        { glyph: "。", wordId: null, hskLevel: null, pinyin: null, isKnown: false },
      ],
    },
  ],
};

function renderReader(signedIn: boolean, path = "/read/p1") {
  return render(
    <AuthContext.Provider value={authFor(signedIn)}>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/read/:passageId" element={<ReadersPage />} />
          <Route path="/read" element={<p>READ LIST</p>} />
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>,
  );
}

beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
afterEach(() => {
  server.resetHandlers();
  vi.restoreAllMocks();
});
afterAll(() => server.close());

beforeEach(() => {
  window.localStorage.clear();
  useReadingStore.setState({ popover: { glyph: null, position: null } });
  server.use(
    http.get(PASSAGE_URL, () => HttpResponse.json({ data: PASSAGE_BODY })),
    http.get(SESSION_URL, () =>
      HttpResponse.json({ data: { currentSentence: 0, isCompleted: false } }),
    ),
    http.put(SESSION_URL, () => HttpResponse.json({ data: {} })),
  );
});

describe("reader frames", () => {
  it("shows the text with Show pinyin off, and reveals the pinyin when it is switched on", async () => {
    renderReader(false);

    expect(await screen.findByRole("heading", { name: "在茶馆" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "你" })).toBeInTheDocument();
    expect(screen.queryByLabelText("Pinyin")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("switch", { name: "Show pinyin" }));

    expect(screen.getByLabelText("Pinyin")).toHaveTextContent("nǐ hǎo.");
  });

  it("reveals the translation under the sentence with Show meaning", async () => {
    renderReader(false);
    await screen.findByRole("heading", { name: "在茶馆" });

    expect(screen.queryByText("Hello.")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Show meaning" }));

    expect(screen.getByText("Hello.")).toBeInTheDocument();
  });

  it("shows the loading frame while the text loads", async () => {
    server.use(
      http.get(PASSAGE_URL, async () => {
        await new Promise((resolve) => setTimeout(resolve, 50));
        return HttpResponse.json({ data: PASSAGE_BODY });
      }),
    );
    renderReader(false);

    expect(screen.getByText("Loading…")).toBeInTheDocument();
    expect(await screen.findByRole("heading", { name: "在茶馆" })).toBeInTheDocument();
  });

  it("shows the error frame and loads again on Try again", async () => {
    let requests = 0;
    server.use(
      http.get(PASSAGE_URL, () => {
        requests += 1;
        if (requests === 1) return HttpResponse.json({ code: "INTERNAL_ERROR" }, { status: 500 });
        return HttpResponse.json({ data: PASSAGE_BODY });
      }),
    );
    renderReader(false);

    expect(await screen.findByText("This text could not be loaded.")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));

    expect(await screen.findByRole("heading", { name: "在茶馆" })).toBeInTheDocument();
    expect(requests).toBe(2);
  });
});

describe("word sheet", () => {
  it("opens the sheet for a tapped word and pauses nothing else", async () => {
    server.use(
      http.get(LOOKUP_URL, () =>
        HttpResponse.json({
          data: {
            glyph: "你",
            wordId: "w1",
            pinyin: "nǐ",
            toneNumbers: [3],
            gloss: "you",
            saveDimension: null,
          },
        }),
      ),
    );
    renderReader(false);
    fireEvent.click(await screen.findByRole("button", { name: "你" }));

    expect(await screen.findByRole("button", { name: "Play" })).toBeInTheDocument();
    expect(useReadingStore.getState().popover.glyph).toBe("你");
  });
});

describe("Finish reading", () => {
  it("marks the text finished for a signed-in learner and returns to the list", async () => {
    const complete = vi.fn(() => HttpResponse.json({ data: {} }));
    server.use(http.post(COMPLETE_URL, complete));
    renderReader(true);
    await screen.findByRole("heading", { name: "在茶馆" });

    fireEvent.click(screen.getByRole("button", { name: "Finish reading" }));

    expect(await screen.findByText("READ LIST")).toBeInTheDocument();
    expect(complete).toHaveBeenCalledTimes(1);
  });

  it("keeps the reader when the save fails and says so", async () => {
    server.use(
      http.post(COMPLETE_URL, () => HttpResponse.json({ code: "INTERNAL_ERROR" }, { status: 500 })),
    );
    renderReader(true);
    await screen.findByRole("heading", { name: "在茶馆" });

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Finish reading" }));
    });

    expect(
      await screen.findByText("Could not save that you finished. Try again."),
    ).toBeInTheDocument();
    expect(screen.queryByText("READ LIST")).not.toBeInTheDocument();
  });

  it("only returns for a guest and makes no completion request", async () => {
    const complete = vi.fn(() => HttpResponse.json({ data: {} }));
    server.use(http.post(COMPLETE_URL, complete));
    renderReader(false);
    await screen.findByRole("heading", { name: "在茶馆" });

    fireEvent.click(screen.getByRole("button", { name: "Finish reading" }));

    expect(await screen.findByText("READ LIST")).toBeInTheDocument();
    expect(complete).not.toHaveBeenCalled();
  });
});

describe("controls", () => {
  it("shows Play, not Pause, at open", async () => {
    renderReader(false);
    await screen.findByRole("heading", { name: "在茶馆" });

    expect(screen.getByRole("button", { name: "Play" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Slower" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Pause" })).not.toBeInTheDocument();
  });

  it("does not offer Stop, speed pills, generation or a per-sentence play button", async () => {
    renderReader(false);
    await waitFor(() =>
      expect(screen.getByRole("heading", { name: "在茶馆" })).toBeInTheDocument(),
    );

    expect(screen.queryByRole("button", { name: "Stop audio" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Playback speed/ })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Play sentence/ })).not.toBeInTheDocument();
    expect(screen.queryByText("0% Handwriting")).not.toBeInTheDocument();
  });
});
