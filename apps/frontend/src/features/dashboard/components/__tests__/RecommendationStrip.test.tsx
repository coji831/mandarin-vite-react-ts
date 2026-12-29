/**
 * @file components/__tests__/RecommendationStrip.test.tsx
 * @description RTL integration tests for the Browse "Next to read" strip
 * (Epic 39 / Story 39-7): at most three cards with reasons, the labelled dismiss
 * control, persisted dismissal across a remount, focus after a dismissal, the
 * guest / empty / error hiding, and the loading skeleton. MSW serves both requests.
 */
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { MemoryRouter } from "react-router-dom";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { AuthContext, type AuthContextValue, type User } from "features/auth";
import {
  RECOMMENDATION_DISMISS_STORAGE_KEY,
  useRecommendationDismissStore,
} from "features/readers/stores";
import { server } from "src/mocks/server";
import { RecommendationStrip } from "../RecommendationStrip";

const RECOMMENDATIONS_URL = "http://localhost:3001/api/v1/readers/recommendations";
const PASSAGES_URL = "http://localhost:3001/api/v1/readers/passages";

const USER: User = {
  id: "user-strip",
  email: "learner@example.com",
  displayName: "Learner",
  createdAt: "2026-01-01T00:00:00Z",
  updatedAt: "2026-01-01T00:00:00Z",
};

const GUEST_AUTH: AuthContextValue = {
  user: null,
  isLoading: false,
  isAuthenticated: false,
  login: async () => {},
  register: async () => ({
    id: "u-test",
    email: "test@example.com",
    displayName: null,
    createdAt: "",
    updatedAt: "",
  }),
  logout: async () => {},
  refreshTokens: async () => "guest-token",
};

const USER_AUTH: AuthContextValue = { ...GUEST_AUTH, user: USER, isAuthenticated: true };

const PASSAGES = [
  { id: "p1", title: "Passage One", hskLevel: 2 },
  { id: "p2", title: "Passage Two", hskLevel: 2 },
  { id: "p3", title: "Passage Three", hskLevel: 3 },
  { id: "p4", title: "Passage Four", hskLevel: 3 },
];

const RECOMMENDATIONS = [
  { passageId: "p1", reason: "Uses 4 words you have studied" },
  { passageId: "p2", reason: "Uses 3 words you have studied" },
  { passageId: "p3", reason: "Uses 2 words you have studied" },
  { passageId: "p4", reason: "Uses 1 word you have studied" },
];

function serveHappyPath() {
  server.use(
    http.get(RECOMMENDATIONS_URL, () => HttpResponse.json({ data: RECOMMENDATIONS })),
    http.get(PASSAGES_URL, () => HttpResponse.json({ data: PASSAGES })),
  );
}

function renderStrip(auth: AuthContextValue = USER_AUTH) {
  return render(
    <AuthContext.Provider value={auth}>
      <MemoryRouter initialEntries={["/"]}>
        <RecommendationStrip />
      </MemoryRouter>
    </AuthContext.Provider>,
  );
}

/** The strip's card list, once the request has resolved. */
async function findCardList() {
  return screen.findByRole("list", { name: "Suggested passages" });
}

beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

describe("RecommendationStrip", () => {
  beforeEach(() => {
    // Reset both the persisted copy and the in-memory store, so a dismissal in one
    // test never leaks into the next.
    window.localStorage.clear();
    useRecommendationDismissStore.setState({ dismissedPassageIds: [] });
    serveHappyPath();
  });

  it("renders at most three cards, each with its reason line", async () => {
    renderStrip();

    const list = await findCardList();
    const cards = within(list).getAllByRole("listitem");
    expect(cards).toHaveLength(3);

    expect(screen.getByText("Uses 4 words you have studied")).toBeInTheDocument();
    expect(screen.getByText("Uses 3 words you have studied")).toBeInTheDocument();
    expect(screen.getByText("Uses 2 words you have studied")).toBeInTheDocument();
    expect(screen.queryByText("Uses 1 word you have studied")).not.toBeInTheDocument();
  });

  it("links each card title to the reader route for that passage", async () => {
    renderStrip();

    const link = await screen.findByRole("link", { name: /Passage One/ });
    expect(link).toHaveAttribute("href", "/read/p1");
  });

  it("labels each dismiss control with the passage title", async () => {
    renderStrip();

    await findCardList();
    expect(screen.getByRole("button", { name: "Dismiss Passage One" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Dismiss Passage Two" })).toBeInTheDocument();
  });

  it("keeps a dismissed passage hidden after a remount", async () => {
    const user = userEvent.setup();
    const { unmount } = renderStrip();

    await findCardList();
    await user.click(screen.getByRole("button", { name: "Dismiss Passage One" }));
    expect(screen.queryByRole("link", { name: /Passage One/ })).not.toBeInTheDocument();

    unmount();
    renderStrip();

    await findCardList();
    expect(screen.queryByRole("link", { name: /Passage One/ })).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Passage Two/ })).toBeInTheDocument();
    expect(window.localStorage.getItem(RECOMMENDATION_DISMISS_STORAGE_KEY)).toContain("p1");
  });

  it("moves focus to the dismiss control of the card that takes the dismissed slot", async () => {
    const user = userEvent.setup();
    renderStrip();

    await findCardList();
    await user.click(screen.getByRole("button", { name: "Dismiss Passage One" }));

    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Dismiss Passage Two" })).toHaveFocus(),
    );
  });

  it("moves focus to the previous card when the last card in the list is dismissed", async () => {
    const user = userEvent.setup();
    renderStrip();

    await findCardList();
    // Three cards show (the strip caps at three). Dismissing the last one leaves
    // no card after it, so focus moves to the card before it.
    await user.click(screen.getByRole("button", { name: "Dismiss Passage Three" }));

    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Dismiss Passage Two" })).toHaveFocus(),
    );
  });

  it("moves focus to the section heading when the last remaining card is dismissed", async () => {
    server.use(
      http.get(RECOMMENDATIONS_URL, () => HttpResponse.json({ data: [RECOMMENDATIONS[0]] })),
    );
    const user = userEvent.setup();
    renderStrip();

    await findCardList();
    await user.click(screen.getByRole("button", { name: "Dismiss Passage One" }));

    await waitFor(() =>
      expect(screen.getByRole("heading", { name: "Next to read" })).toHaveFocus(),
    );
  });

  it("renders one or two cards as they are", async () => {
    server.use(
      http.get(RECOMMENDATIONS_URL, () => HttpResponse.json({ data: RECOMMENDATIONS.slice(0, 2) })),
    );
    renderStrip();

    const list = await findCardList();
    expect(within(list).getAllByRole("listitem")).toHaveLength(2);
  });

  it("shows a loading skeleton in the card home while the requests are pending", async () => {
    let release: () => void = () => {};
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    server.use(
      http.get(RECOMMENDATIONS_URL, async () => {
        await gate;
        return HttpResponse.json({ data: RECOMMENDATIONS });
      }),
    );
    renderStrip();

    expect(screen.getByRole("heading", { name: "Next to read" })).toBeInTheDocument();
    expect(screen.getByRole("list", { name: "Loading suggestions" })).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Next to read" })).toHaveAttribute(
      "aria-busy",
      "true",
    );

    release();
    await findCardList();
    expect(screen.queryByRole("list", { name: "Loading suggestions" })).not.toBeInTheDocument();
  });

  it("renders nothing for a guest and issues no recommendation request", async () => {
    let requests = 0;
    server.use(
      http.get(RECOMMENDATIONS_URL, () => {
        requests += 1;
        return HttpResponse.json({ data: RECOMMENDATIONS });
      }),
    );
    renderStrip(GUEST_AUTH);

    await waitFor(() => expect(screen.queryByRole("heading", { name: "Next to read" })).toBeNull());
    expect(requests).toBe(0);
  });

  it("renders nothing when the server returns no recommendations", async () => {
    server.use(http.get(RECOMMENDATIONS_URL, () => HttpResponse.json({ data: [] })));
    const { container } = renderStrip();

    await waitFor(() => expect(container).toBeEmptyDOMElement());
    expect(screen.queryByRole("heading", { name: "Next to read" })).not.toBeInTheDocument();
  });

  it("hides the section, with no error copy, when the request fails", async () => {
    server.use(
      http.get(RECOMMENDATIONS_URL, () =>
        HttpResponse.json({ code: "INTERNAL_ERROR" }, { status: 500 }),
      ),
    );
    const { container } = renderStrip();

    await waitFor(() => expect(container).toBeEmptyDOMElement());
    expect(screen.queryByRole("heading", { name: "Next to read" })).not.toBeInTheDocument();
  });
});
