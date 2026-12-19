/**
 * @file components/__tests__/SpeakingSettingsSection.test.tsx
 * @description Integration tests (MSW) for the /settings rows (Epic 37 Story
 * 37-7): target bounds, save success and failure, guest no request, the
 * read-only syllabus, and the study budget never shown as the speaking target.
 */
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { MemoryRouter } from "react-router-dom";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { ROUTE_PATTERNS } from "@mandarin/shared-constants";
import { server } from "src/mocks/server";
import { SpeakingSettingsSection } from "../SpeakingSettingsSection";

const BASE = "http://localhost:3001/api";
const GATE_URL = `${BASE}${ROUTE_PATTERNS.progressionPhaseGate}`;
const STATUS_URL = `${BASE}${ROUTE_PATTERNS.speakingStatus}`;
const TARGET_URL = `${BASE}${ROUTE_PATTERNS.speakingTarget}`;

function useGate(weeklyStudyHours: number | null | undefined) {
  server.use(
    http.get(GATE_URL, () =>
      HttpResponse.json({ id: "g1", currentPhase: 1, isGuest: false, weeklyStudyHours }),
    ),
  );
}

function useStatus(targetMinutes: number) {
  server.use(
    http.get(STATUS_URL, () =>
      HttpResponse.json({
        isoWeekKey: "2026-W51",
        weekMinutes: 0,
        targetMinutes,
        paceMinutes: 0,
        belowPace: false,
        guardrailActive: false,
        consecutiveZeroWeeks: 0,
        tutorLinks: [],
      }),
    ),
  );
}

function captureTargetPuts(status = 200) {
  const bodies: Record<string, unknown>[] = [];
  server.use(
    http.put(TARGET_URL, async ({ request }) => {
      const body = (await request.json()) as { targetMinutes: number };
      bodies.push(body);
      return status === 200
        ? HttpResponse.json({ targetMinutes: body.targetMinutes })
        : HttpResponse.json({ message: "boom" }, { status });
    }),
  );
  return bodies;
}

function renderSection(isGuest: boolean) {
  return render(
    <MemoryRouter>
      <SpeakingSettingsSection isGuest={isGuest} />
    </MemoryRouter>,
  );
}

beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
});
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

describe("SpeakingSettingsSection", () => {
  it("shows the study budget read-only and never as the speaking target", async () => {
    useGate(7);
    useStatus(300);
    renderSection(false);
    const budget = (await screen.findByRole("heading", { name: /study budget/i })).parentElement!;
    expect(budget).toHaveTextContent("7");
    expect(budget).toHaveTextContent("Read-only");
    expect(budget.querySelector("input, button")).toBeNull();
    expect(await screen.findByLabelText(/speaking target/i)).toHaveValue(300);
  });

  it("shows Not set for a null budget and the 120 default for no override", async () => {
    useGate(null);
    useStatus(120);
    renderSection(false);
    expect(await screen.findByText("Not set")).toBeInTheDocument();
    expect(screen.getByLabelText(/speaking target/i)).toHaveValue(120);
  });

  it("offers the syllabus as read-only 2025 with no control", async () => {
    useGate(5);
    useStatus(120);
    renderSection(false);
    const syllabus = (await screen.findByRole("heading", { name: "Syllabus" })).parentElement!;
    expect(syllabus).toHaveTextContent("2025");
    expect(syllabus.querySelector("input, select, button, [role='radio']")).toBeNull();
  });

  it("rejects below 120 and above 1200 with an inline error and no request", async () => {
    useGate(5);
    useStatus(120);
    const puts = captureTargetPuts();
    renderSection(false);
    const input = await screen.findByLabelText(/speaking target/i);
    for (const bad of ["119", "1201"]) {
      fireEvent.change(input, { target: { value: bad } });
      fireEvent.click(screen.getByRole("button", { name: "Save target" }));
      const error = await screen.findByText(/from 120 to 1200/);
      expect(input).toHaveAttribute("aria-describedby", error.id);
    }
    expect(puts).toHaveLength(0);
  });

  it("saves a valid target via PUT", async () => {
    useGate(5);
    useStatus(120);
    const puts = captureTargetPuts();
    renderSection(false);
    const input = await screen.findByLabelText(/speaking target/i);
    fireEvent.change(input, { target: { value: "240" } });
    fireEvent.click(screen.getByRole("button", { name: "Save target" }));
    expect(await screen.findByRole("status")).toHaveTextContent("Target saved.");
    expect(puts).toEqual([{ targetMinutes: 240 }]);
  });

  it("keeps the value and offers Retry when the save fails", async () => {
    useGate(5);
    useStatus(120);
    captureTargetPuts(500);
    renderSection(false);
    const input = await screen.findByLabelText(/speaking target/i);
    fireEvent.change(input, { target: { value: "300" } });
    fireEvent.click(screen.getByRole("button", { name: "Save target" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Could not save");
    expect(input).toHaveValue(300);
    const puts = captureTargetPuts();
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    await waitFor(() => expect(puts).toEqual([{ targetMinutes: 300 }]));
  });

  it("shows an error with Retry, a blank disabled editor and no write when status fails", async () => {
    useGate(5);
    let failing = true;
    server.use(
      http.get(STATUS_URL, () =>
        failing
          ? HttpResponse.json({ message: "boom" }, { status: 500 })
          : HttpResponse.json({
              isoWeekKey: "2026-W51",
              weekMinutes: 0,
              targetMinutes: 300,
              paceMinutes: 0,
              belowPace: false,
              guardrailActive: false,
              consecutiveZeroWeeks: 0,
              tutorLinks: [],
            }),
      ),
    );
    const puts = captureTargetPuts();
    renderSection(false);
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Could not load your speaking target",
    );
    const input = screen.getByLabelText(/speaking target/i);
    expect(input).toBeDisabled();
    expect(input).toHaveValue(null);
    const save = screen.getByRole("button", { name: "Save target" });
    expect(save).toBeDisabled();
    fireEvent.click(save);
    expect(puts).toHaveLength(0);

    failing = false;
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    await waitFor(() => expect(screen.getByLabelText(/speaking target/i)).toHaveValue(300));
    expect(screen.getByLabelText(/speaking target/i)).toBeEnabled();
    expect(screen.queryByRole("alert")).toBeNull();
    expect(puts).toHaveLength(0);
  });

  it("shows Unavailable, not Not set, when the study budget fails to load", async () => {
    server.use(http.get(GATE_URL, () => HttpResponse.json({ message: "boom" }, { status: 500 })));
    useStatus(300);
    renderSection(false);
    expect(await screen.findByText("Unavailable")).toBeInTheDocument();
    expect(screen.queryByText("Not set")).toBeNull();
    expect(await screen.findByLabelText(/speaking target/i)).toHaveValue(300);
  });

  it("shows a guest the read-only default and a sign-in hint, with no speaking request", async () => {
    useGate(undefined);
    const requests: string[] = [];
    server.events.on("request:start", ({ request }) => requests.push(request.url));
    renderSection(true);
    expect(await screen.findByText(/120 minutes per week \(read-only\)/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /sign in to set a target/i })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Save target" })).toBeNull();
    expect(screen.getByText("Not set")).toBeInTheDocument();
    expect(requests.some((url) => url.includes("/speaking/"))).toBe(false);
    server.events.removeAllListeners();
  });
});
