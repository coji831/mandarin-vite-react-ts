/**
 * @file features/review/components/__tests__/ReviewView.test.tsx
 * @description Tests for ReviewView — the session chrome is a ghost eyebrow
 * (§4: the h1 is the GLYPH under test, which lives in the card, so chrome must
 * not outrank it), plus Bug 2 guest-fallback: auth-failure (session expiry)
 * renders the GuestUpsell instead of the generic ErrorScreen, plus Story
 * 35-12 (A28(1)): the picker branch is gone from the Focus session.
 */

import { describe, it, expect, vi, beforeEach } from "vitest";
import { act, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { ReviewView } from "../ReviewView";

const { mockUseReview, mockTrack } = vi.hoisted(() => ({
  mockUseReview: vi.fn(),
  mockTrack: { value: "standard_hsk" as string | null, gateLoading: false },
}));

const baseReviewState = {
  step: "pinyin",
  currentItem: {
    itemId: "rad_0001",
    itemType: "radical",
    character: "大",
    front: "dà",
    meaning: "big",
    pinyinPlain: "da",
  },
  loading: false,
  error: null,
  startReview: vi.fn(),
  submitPinyin: vi.fn(),
  selectOption: vi.fn(),
  selectTone: vi.fn(),
  rateItem: vi.fn(),
  progress: { current: 1, total: 10 },
  userPinyin: "",
  userTone: 0,
  pinyinCorrect: false,
  toneCorrect: false,
  sessionResult: {
    pinyinCorrect: 0,
    pinyinTotal: 0,
    toneCorrect: 0,
    toneTotal: 0,
    ratings: { easy: 0, good: 0, again: 0 },
  },
  totalItems: 10,
  contentType: "radical",
  source: "due",
};

vi.mock("../../hooks/useReview", () => ({
  useReview: () => mockUseReview(),
}));

vi.mock("shared/hooks", async (importOriginal) => ({
  ...(await importOriginal<typeof import("shared/hooks")>()),
  useAudioItemPlayback: () => ({
    play: vi.fn(),
    isPlaying: false,
    isLoading: false,
    status: "idle",
    error: null,
  }),
  usePhaseGate: () => ({ phaseGate: { track: mockTrack.value }, isLoading: mockTrack.gateLoading }),
}));

// Guests are first-class here (§1): the view only reads `isAuthenticated` to
// pick the completion CTA, so a stub auth context is enough.
vi.mock("features/auth", () => ({
  useAuth: () => ({ isAuthenticated: true, user: { id: "u1" }, isLoading: false }),
}));

vi.mock("../ReviewCard", () => ({
  ReviewCard: ({ ratingsDisabled }: { ratingsDisabled?: boolean }) => (
    <div>{ratingsDisabled ? "review-card-ratings-off" : "review-card"}</div>
  ),
}));
vi.mock("../ReviewComplete", () => ({
  ReviewComplete: () => <div>review-complete</div>,
}));

function renderReviewView() {
  return render(
    <MemoryRouter initialEntries={["/practices/review"]}>
      <ReviewView onBack={vi.fn()} presetType="pinyin-syllable" presetSource="due" />
    </MemoryRouter>,
  );
}

describe("ReviewView", () => {
  beforeEach(() => {
    mockUseReview.mockReturnValue(baseReviewState);
    mockTrack.value = "standard_hsk";
    mockTrack.gateLoading = false;
  });

  it("renders the mode name as a ghost eyebrow, not a chrome h1", () => {
    renderReviewView();

    // §4: the h1 is the glyph under test and lives inside the card, so the
    // session chrome carries the mode name as an eyebrow + the count.
    expect(screen.queryByRole("heading", { level: 1 })).toBeNull();
    expect(screen.getByText("Review · Radicals")).toBeInTheDocument();
    expect(screen.getByText("1 of 10")).toBeInTheDocument();
  });

  // ── A28(1): the picker lives only on ReviewPage ─────────────────────

  it("never renders the picker inside the session on the pre-start frame", () => {
    mockUseReview.mockReturnValue({ ...baseReviewState, step: "pick" });

    renderReviewView();

    expect(screen.getByText("Loading review items...")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Start Review" })).toBeNull();
    expect(screen.queryByText(/review-picker/)).toBeNull();
    expect(screen.queryByText("Choose a review type")).toBeNull();
  });

  // ── Bug 2: session-expiry upsell ────────────────────────────────────

  it("renders GuestUpsell when the error is an auth failure (401)", () => {
    mockUseReview.mockReturnValue({
      ...baseReviewState,
      error: {
        message: "Request failed with status code 401",
        status: 401,
        originalError: { response: { status: 401, data: {} } },
      },
    });

    renderReviewView();

    expect(screen.getByRole("heading", { name: /Your session expired/ })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Sign in again ▸" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Try Again" })).toBeNull();
  });

  it("renders GuestUpsell when the error is 403 INVALID_TOKEN (tampered token)", () => {
    mockUseReview.mockReturnValue({
      ...baseReviewState,
      error: {
        message: "Request failed with status code 403",
        status: 403,
        originalError: { response: { status: 403, data: { code: "INVALID_TOKEN" } } },
      },
    });

    renderReviewView();

    expect(screen.getByRole("heading", { name: /Your session expired/ })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Sign in again ▸" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Try Again" })).toBeNull();
  });

  it("keeps the generic ErrorScreen for non-auth errors (500)", () => {
    mockUseReview.mockReturnValue({
      ...baseReviewState,
      error: {
        message: "Request failed with status code 500",
        status: 500,
        originalError: { response: { status: 500, data: {} } },
      },
    });

    renderReviewView();

    expect(screen.getByText("Request failed with status code 500")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Try Again" })).toBeInTheDocument();
    expect(screen.queryByText("Your session expired")).toBeNull();
  });

  // ── Epic 38 / Story 38-7: audio-first surface (fast_casual only) ────

  describe("fast_casual audio-first", () => {
    beforeEach(() => {
      mockTrack.value = "fast_casual";
    });

    it("shows the answer window chip and replay on an input step", () => {
      renderReviewView();
      expect(screen.getByText("5 s")).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Replay audio" })).toBeInTheDocument();
    });

    it("shows no window on the standard_hsk track", () => {
      mockTrack.value = "standard_hsk";
      renderReviewView();
      expect(screen.queryByText("5 s")).toBeNull();
    });

    it("shows no window on the result step", () => {
      mockUseReview.mockReturnValue({ ...baseReviewState, step: "result" });
      renderReviewView();
      expect(screen.queryByText("5 s")).toBeNull();
    });

    it("reveals the answer on expiry without rating or advancing", () => {
      vi.useFakeTimers();
      const revealAnswer = vi.fn();
      mockUseReview.mockReturnValue({ ...baseReviewState, revealAnswer });
      renderReviewView();
      act(() => vi.advanceTimersByTime(5000));
      vi.useRealTimers();
      expect(revealAnswer).toHaveBeenCalledTimes(1);
      expect(baseReviewState.rateItem).not.toHaveBeenCalled();
    });

    it("renders the skeleton while loading", () => {
      mockUseReview.mockReturnValue({ ...baseReviewState, loading: true });
      renderReviewView();
      expect(screen.getByLabelText("Loading audio-first session")).toBeInTheDocument();
    });

    it("renders the empty state when no spoken items are due", () => {
      mockUseReview.mockReturnValue({ ...baseReviewState, step: "complete", totalItems: 0 });
      renderReviewView();
      expect(screen.getByText("Nothing to listen to yet")).toBeInTheDocument();
    });

    it("renders a retryable Alert on error", () => {
      mockUseReview.mockReturnValue({
        ...baseReviewState,
        error: { message: "Request failed with status code 500", status: 500 },
      });
      renderReviewView();
      expect(screen.getByRole("button", { name: "Try again" })).toBeInTheDocument();
    });

    it("disables rating controls while offline", () => {
      vi.spyOn(navigator, "onLine", "get").mockReturnValue(false);
      renderReviewView();
      expect(screen.getByText("review-card-ratings-off")).toBeInTheDocument();
      expect(screen.getByText(/cached audio only/i)).toBeInTheDocument();
      vi.restoreAllMocks();
    });

    it("shows the audio-first skeleton, not the generic loader, while the track loads", () => {
      mockTrack.value = null;
      mockTrack.gateLoading = true;
      mockUseReview.mockReturnValue({ ...baseReviewState, loading: true });
      renderReviewView();
      expect(screen.getByLabelText("Loading audio-first session")).toBeInTheDocument();
      expect(screen.queryByText("Loading review items...")).toBeNull();
    });

    it("speaks the expiry message through a host region that outlives the cue", () => {
      vi.useFakeTimers();
      const item = { ...baseReviewState.currentItem, id: "item-1" };
      const state = { ...baseReviewState, currentItem: item, revealAnswer: vi.fn() };
      state.revealAnswer.mockImplementation(() => {
        state.step = "result";
      });
      mockUseReview.mockImplementation(() => ({ ...state }));
      const { rerender } = renderReviewView();
      act(() => vi.advanceTimersByTime(5000));
      vi.useRealTimers();
      rerender(
        <MemoryRouter>
          <ReviewView onBack={vi.fn()} />
        </MemoryRouter>,
      );
      // The cue is gone at the result step; the host region still carries the message.
      expect(screen.queryByText("Replay")).toBeNull();
      expect(screen.getByRole("status")).toHaveTextContent(/Time's up/);
    });

    it("keeps the offline reason visible at the result step", () => {
      vi.spyOn(navigator, "onLine", "get").mockReturnValue(false);
      mockUseReview.mockReturnValue({ ...baseReviewState, step: "result" });
      renderReviewView();
      expect(screen.getByText("review-card-ratings-off")).toBeInTheDocument();
      expect(screen.getByText(/rating is turned off/i)).toBeInTheDocument();
      vi.restoreAllMocks();
    });
  });
});
