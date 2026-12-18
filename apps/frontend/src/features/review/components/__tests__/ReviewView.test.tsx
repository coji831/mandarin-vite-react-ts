/**
 * @file features/review/components/__tests__/ReviewView.test.tsx
 * @description Tests for ReviewView — the session chrome is a ghost eyebrow
 * (§4: the h1 is the GLYPH under test, which lives in the card, so chrome must
 * not outrank it), plus Bug 2 guest-fallback: auth-failure (session expiry)
 * renders the GuestUpsell instead of the generic ErrorScreen, plus Story
 * 35-12 (A28(1)): the picker branch is gone from the Focus session.
 */

import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { ReviewView } from "../ReviewView";

const { mockUseReview } = vi.hoisted(() => ({ mockUseReview: vi.fn() }));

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

vi.mock("shared/hooks", () => ({
  useAudioItemPlayback: () => ({ play: vi.fn() }),
}));

// Guests are first-class here (§1): the view only reads `isAuthenticated` to
// pick the completion CTA, so a stub auth context is enough.
vi.mock("features/auth", () => ({
  useAuth: () => ({ isAuthenticated: true, user: { id: "u1" }, isLoading: false }),
}));

vi.mock("../ReviewCard", () => ({
  ReviewCard: () => <div>review-card</div>,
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
});
