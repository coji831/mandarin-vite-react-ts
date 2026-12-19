/**
 * @file components/__tests__/SpeakingGuardrailPanel.test.tsx
 * @description Integration tests (MSW + real routing) for the dashboard speaking
 * panel and the banner (Epic 37 Story 37-5): banner copy/CTA/no dismiss, nudge
 * shown once per week, guest parity with no nudges and no request, and no route
 * gating (the dashboard stays navigable beside the banner).
 */
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { ROUTE_PATTERNS } from "@mandarin/shared-constants";
import type { SpeakingStatus } from "@mandarin/shared-types";
import { server } from "src/mocks/server";
import { addGuestSpeakingLog } from "../../stores/guestSpeakingStore";
import { SpeakingGuardrailPanel } from "../SpeakingGuardrailPanel";
import { SpeakingNudgeBanner } from "../SpeakingNudgeBanner";

const STATUS_URL = `http://localhost:3001/api${ROUTE_PATTERNS.speakingStatus}`;

const STATUS: SpeakingStatus = {
  isoWeekKey: "2026-W51",
  weekMinutes: 45,
  targetMinutes: 120,
  consecutiveZeroWeeks: 0,
  guardrailActive: false,
  belowPace: false,
  paceMinutes: 60,
  tutorLinks: [
    { id: "italki", label: "iTalki", url: "https://www.italki.com/en/teachers/chinese" },
  ],
};

function renderPanel(isGuest: boolean) {
  return render(
    <MemoryRouter initialEntries={["/dashboard"]}>
      <Routes>
        <Route path="/dashboard" element={<SpeakingGuardrailPanel isGuest={isGuest} />} />
        <Route path="/learn/speaking-prompt" element={<p>prompt page</p>} />
      </Routes>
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

describe("SpeakingGuardrailPanel", () => {
  it("shows a loading skeleton then the readout", async () => {
    server.use(http.get(STATUS_URL, () => HttpResponse.json(STATUS)));
    const { container } = renderPanel(false);
    expect(container.querySelector("[aria-busy='true']")).not.toBeNull();
    expect(await screen.findByText("45 / 120 min")).toBeInTheDocument();
  });

  it("shows the error state with Retry when the status read fails", async () => {
    server.use(http.get(STATUS_URL, () => HttpResponse.json({ error: "x" }, { status: 500 })));
    renderPanel(false);
    expect(await screen.findByRole("alert")).toHaveTextContent("Could not load");
    server.use(http.get(STATUS_URL, () => HttpResponse.json(STATUS)));
    await userEvent.click(screen.getByRole("button", { name: "Retry" }));
    expect(await screen.findByText("45 / 120 min")).toBeInTheDocument();
  });

  it("shows the empty 0 / 120 gauge with the prompt CTA", async () => {
    server.use(
      http.get(STATUS_URL, () => HttpResponse.json({ ...STATUS, weekMinutes: 0, paceMinutes: 0 })),
    );
    renderPanel(false);
    expect(await screen.findByText("0 / 120 min")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Start a 15-minute prompt" })).toBeInTheDocument();
  });

  it("raises the two-week banner without a dismiss and links to the prompt", async () => {
    server.use(
      http.get(STATUS_URL, () =>
        HttpResponse.json({ ...STATUS, consecutiveZeroWeeks: 2, guardrailActive: true }),
      ),
    );
    renderPanel(false);
    const cta = await screen.findByRole("button", { name: "Start 15-Min Guided Prompt Now" });
    expect(screen.queryByText("Dismiss")).toBeNull();
    const tutor = screen.getByRole("link", { name: "iTalki (external)" });
    expect(tutor).toHaveAttribute("rel", "noopener noreferrer");
    expect(tutor.getAttribute("href")).not.toContain("?");
    await userEvent.click(cta);
    expect(await screen.findByText("prompt page")).toBeInTheDocument();
  });

  it("shows the below-pace nudge once per week, as a polite status", async () => {
    server.use(http.get(STATUS_URL, () => HttpResponse.json({ ...STATUS, belowPace: true })));
    const first = renderPanel(false);
    const nudge = await screen.findByText("You are behind this week's speaking pace");
    expect(nudge.closest("[role='status']")).not.toBeNull();
    first.unmount();

    renderPanel(false);
    expect(await screen.findByText("45 / 120 min")).toBeInTheDocument();
    expect(screen.queryByText("You are behind this week's speaking pace")).toBeNull();
  });

  it("guest parity: session-local minutes, no nudges, no request", async () => {
    const requested = vi.fn();
    server.use(
      http.get(STATUS_URL, () => {
        requested();
        return HttpResponse.json({ ...STATUS, guardrailActive: true, belowPace: true });
      }),
    );
    addGuestSpeakingLog({
      clientLogId: "g1",
      sessionType: "prompt",
      durationMinutes: 15,
      completedAt: new Date().toISOString(),
    });
    renderPanel(true);
    expect(await screen.findByText("15 / 120 min")).toBeInTheDocument();
    expect(screen.queryByText("Start 15-Min Guided Prompt Now")).toBeNull();
    expect(screen.queryByText("You are behind this week's speaking pace")).toBeNull();
    await waitFor(() => expect(requested).not.toHaveBeenCalled());
  });

  it("does not block navigation: the banner leaves other routes reachable", async () => {
    render(
      <MemoryRouter initialEntries={["/dashboard"]}>
        <SpeakingNudgeBanner kind="zero-output" onStartPrompt={() => {}} />
        <Routes>
          <Route path="/dashboard" element={<a href="/elsewhere">elsewhere</a>} />
        </Routes>
      </MemoryRouter>,
    );
    expect(screen.getByRole("link", { name: "elsewhere" })).toBeEnabled();
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});
