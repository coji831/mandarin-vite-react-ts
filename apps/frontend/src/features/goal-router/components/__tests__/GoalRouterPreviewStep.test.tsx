/**
 * @file components/__tests__/GoalRouterPreviewStep.test.tsx
 * @description RTL integration tests for the goal-router preview step (Epic 35
 * / Story 35-14): real provider response (standard card + fast_casual Empty),
 * injectable fixture provider (both loop cards), loading Skeleton cards with
 * `aria-busy`, error Alert + ghost retry, both-null honest Empty, and the
 * read-only guarantee (no decision POST, no storage write, no commit control).
 */
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { GoalDecision, LoopPreviewResponse } from "@mandarin/shared-types";
import { server } from "src/mocks/server";
import {
  PREVIEW_EMPTY_DESCRIPTION,
  PREVIEW_EMPTY_TITLE,
  PREVIEW_ERROR_DESCRIPTION,
  PREVIEW_ERROR_TITLE,
  PREVIEW_SECTION_LABEL,
  PREVIEW_SLOT_EMPTY_DESCRIPTIONS,
  PREVIEW_SLOT_EMPTY_TITLE,
} from "../../constants";
import { makeBothLoopsResponse, makePreviewResponse } from "../../__tests__/loopPreviewFixtures";
import { GoalRouterPreviewStep } from "../GoalRouterPreviewStep";
import type { GoalRouterPreviewStepProps } from "../GoalRouterPreviewStep";

const PREVIEW_URL = "http://localhost:3001/api/v1/goal-router/preview";
const DECISIONS_URL = "http://localhost:3001/api/v1/goal-router/decisions";

const DECISION: GoalDecision = {
  track: "standard_hsk",
  weeklyStudyHours: 7,
  syllabusPreference: "2025",
  goalObjective: "certification",
};

function renderStep(overrides: Partial<GoalRouterPreviewStepProps> = {}) {
  return render(<GoalRouterPreviewStep decision={DECISION} currentTrack={null} {...overrides} />);
}

beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
beforeEach(() => {
  localStorage.clear();
});
afterEach(() => {
  server.resetHandlers();
  localStorage.clear();
  vi.restoreAllMocks();
});
afterAll(() => server.close());

describe("GoalRouterPreviewStep", () => {
  it("renders the real provider response: standard loop card + fast_casual Empty", async () => {
    server.use(http.get(PREVIEW_URL, () => HttpResponse.json(makePreviewResponse())));

    renderStep();

    const standardCard = await screen.findByRole("heading", {
      level: 3,
      name: "Standard HSK Loop",
    });
    expect(standardCard).toBeInTheDocument();
    // Summary badge + preview card track Badge.
    expect(screen.getAllByText("Standard HSK")).toHaveLength(2);
    expect(
      screen.getByText(
        "A balanced daily loop across listening and speaking, reading recognition, and the HSK 1–2 writing subset.",
      ),
    ).toBeInTheDocument();

    // Band Chips with percentages as text (server bounds, never fabricated).
    expect(screen.getByText("Listening & speaking 40–50%")).toBeInTheDocument();
    expect(screen.getByText("Reading & recognition 40–45%")).toBeInTheDocument();
    expect(screen.getByText("Writing 10–15%")).toBeInTheDocument();

    // 4–6 sample rows from the server.
    const standardList = screen.getByRole("list", { name: "Standard HSK Loop sample items" });
    expect(within(standardList).getAllByRole("listitem")).toHaveLength(5);
    expect(within(standardList).getByText("你好")).toBeInTheDocument();
    expect(within(standardList).getByText("学")).toBeInTheDocument();

    // fast_casual is null in 35: honest per-slot Empty, never a fabricated card.
    expect(screen.queryByRole("heading", { level: 3, name: "Fast Casual Loop" })).toBeNull();
    expect(screen.getByText(PREVIEW_SLOT_EMPTY_TITLE)).toBeInTheDocument();
    expect(screen.getByText(PREVIEW_SLOT_EMPTY_DESCRIPTIONS.fast_casual)).toBeInTheDocument();
    expect(screen.queryByText(PREVIEW_EMPTY_TITLE)).toBeNull();
  });

  it("renders both loop cards with the injectable fixture provider", async () => {
    let networkCalls = 0;
    server.use(
      http.get(PREVIEW_URL, () => {
        networkCalls += 1;
        return HttpResponse.json(makePreviewResponse());
      }),
    );
    const source = vi.fn(async () => makeBothLoopsResponse());

    renderStep({ previewSource: source });

    await screen.findByRole("heading", { level: 3, name: "Fast Casual Loop" });
    expect(
      screen.getByRole("heading", { level: 3, name: "Standard HSK Loop" }),
    ).toBeInTheDocument();
    expect(source).toHaveBeenCalledTimes(1);
    expect(networkCalls).toBe(0);
    expect(screen.queryByText(PREVIEW_SLOT_EMPTY_TITLE)).toBeNull();

    const fastList = screen.getByRole("list", { name: "Fast Casual Loop sample items" });
    expect(within(fastList).getAllByRole("listitem")).toHaveLength(4);
    expect(within(fastList).getByText("咖啡")).toBeInTheDocument();
  });

  it("renders loading Skeleton cards with aria-busy while the preview is in flight", () => {
    const pending = new Promise<LoopPreviewResponse>(() => {});
    renderStep({ previewSource: () => pending });

    const region = screen.getByRole("region", { name: PREVIEW_SECTION_LABEL });
    expect(region).toHaveAttribute("aria-busy", "true");
    expect(screen.getByRole("status", { name: "Loading" })).toBeInTheDocument();
    expect(region.querySelectorAll(".sp-skeleton")).toHaveLength(2);
    expect(screen.queryByRole("heading", { level: 3 })).toBeNull();
    // The summary card and commit area remain outside the loading region.
    expect(screen.getByText("Weekly study target: 7 hours.")).toBeInTheDocument();
  });

  it("renders an error Alert and retries with the ghost Try again button", async () => {
    const user = userEvent.setup();
    let calls = 0;
    const source = vi.fn(async () => {
      calls += 1;
      if (calls === 1) throw new Error("Failed to load loop preview");
      return makePreviewResponse();
    });

    renderStep({ previewSource: source });

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent(PREVIEW_ERROR_TITLE);
    expect(alert).toHaveTextContent(PREVIEW_ERROR_DESCRIPTION);
    const retry = screen.getByRole("button", { name: "Try again" });
    expect(retry.className).toContain("sp-btn-ghost");

    await user.click(retry);

    await screen.findByRole("heading", { level: 3, name: "Standard HSK Loop" });
    expect(screen.queryByRole("alert")).toBeNull();
    expect(calls).toBe(2);
  });

  it("renders the existing both-null Empty when both provider slots are null", async () => {
    renderStep({ previewSource: async () => ({ standardHsk: null, fastCasual: null }) });

    expect(await screen.findByText(PREVIEW_EMPTY_TITLE)).toBeInTheDocument();
    expect(screen.getByText(PREVIEW_EMPTY_DESCRIPTION)).toBeInTheDocument();
    expect(screen.queryByText(PREVIEW_SLOT_EMPTY_TITLE)).toBeNull();
    expect(screen.queryByRole("heading", { level: 3 })).toBeNull();
  });

  it("is read-only: no decision POST, no storage write, and no commit control", async () => {
    let posts = 0;
    server.use(
      http.get(PREVIEW_URL, () => HttpResponse.json(makePreviewResponse())),
      http.post(DECISIONS_URL, () => {
        posts += 1;
        return HttpResponse.json({}, { status: 500 });
      }),
    );
    const setItem = vi.spyOn(Storage.prototype, "setItem");
    const removeItem = vi.spyOn(Storage.prototype, "removeItem");
    const clear = vi.spyOn(Storage.prototype, "clear");

    renderStep();

    await screen.findByRole("heading", { level: 3, name: "Standard HSK Loop" });

    expect(posts).toBe(0);
    expect(setItem).not.toHaveBeenCalled();
    expect(removeItem).not.toHaveBeenCalled();
    expect(clear).not.toHaveBeenCalled();
    expect(localStorage.length).toBe(0);
    expect(screen.queryByRole("button", { name: /^Start / })).toBeNull();
    await waitFor(() => expect(screen.getByText(PREVIEW_SLOT_EMPTY_TITLE)).toBeInTheDocument());
  });
});
