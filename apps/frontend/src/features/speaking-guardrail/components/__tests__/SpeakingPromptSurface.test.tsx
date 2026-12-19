/**
 * @file components/__tests__/SpeakingPromptSurface.test.tsx
 * @description Integration tests (MSW, pinned clock) for the prompt page surface
 * (Epic 37 Story 37-6): completed and early-finish logging, exit logging, the
 * external log form bounds / failure / guest no-network, and tutor links.
 */
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { MemoryRouter } from "react-router-dom";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { ROUTE_PATTERNS } from "@mandarin/shared-constants";
import { server } from "src/mocks/server";
import { getGuestSpeakingLogs } from "../../stores/guestSpeakingStore";
import { listPendingLogs } from "../../stores/pendingLogQueue";
import { MS_PER_MINUTE } from "../../utils/promptTimer";
import { SpeakingPromptSurface } from "../SpeakingPromptSurface";

// The chime has its own tests (useCompletionChime.test.tsx); jsdom has no media playback.
vi.mock("../../hooks/useCompletionChime", () => ({ useCompletionChime: () => () => undefined }));

const LOG_URL = `http://localhost:3001/api${ROUTE_PATTERNS.speakingLog}`;

const USER_ID = "user-1";

function renderSurface(isGuest: boolean) {
  return render(
    <MemoryRouter>
      <SpeakingPromptSurface isGuest={isGuest} userId={isGuest ? null : USER_ID} />
    </MemoryRouter>,
  );
}

function captureLogs() {
  const bodies: Record<string, unknown>[] = [];
  server.use(
    http.post(LOG_URL, async ({ request }) => {
      bodies.push((await request.json()) as Record<string, unknown>);
      return HttpResponse.json({ ok: true });
    }),
  );
  return bodies;
}

beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
});
afterEach(() => {
  server.resetHandlers();
  vi.useRealTimers();
});
afterAll(() => server.close());

describe("SpeakingPromptSurface timer", () => {
  it("moves focus to the entry anchor, not a button, and starts at 15:00", () => {
    renderSurface(false);
    expect(screen.getByRole("timer")).toHaveTextContent("15:00");
    expect(document.activeElement).toHaveTextContent("Speaking prompt ready");
  });

  it("logs a completed prompt as 15 prompt minutes", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: false });
    vi.setSystemTime(new Date("2026-12-14T10:00:00Z"));
    const bodies = captureLogs();
    renderSurface(false);
    fireEvent.click(screen.getByRole("button", { name: "Start" }));
    await act(async () => {
      vi.advanceTimersByTime(15 * MS_PER_MINUTE);
    });
    vi.useRealTimers();
    await waitFor(() => expect(bodies).toHaveLength(1));
    expect(bodies[0]).toMatchObject({ sessionType: "prompt", durationMinutes: 15 });
    expect(await screen.findByRole("status")).toHaveTextContent("15 minutes logged");
  });

  it("finish early logs only the whole elapsed minutes as external", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: false });
    vi.setSystemTime(new Date("2026-12-14T10:00:00Z"));
    const bodies = captureLogs();
    renderSurface(false);
    fireEvent.click(screen.getByRole("button", { name: "Start" }));
    await act(async () => {
      vi.advanceTimersByTime(4 * MS_PER_MINUTE + 30_000);
    });
    fireEvent.click(screen.getByRole("button", { name: "Pause" }));
    fireEvent.click(screen.getByRole("button", { name: "Finish early" }));
    vi.useRealTimers();
    await waitFor(() => expect(bodies).toHaveLength(1));
    expect(bodies[0]).toMatchObject({ sessionType: "external", durationMinutes: 4 });
  });

  it("logs nothing when stopped under one minute", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: false });
    vi.setSystemTime(new Date("2026-12-14T10:00:00Z"));
    const bodies = captureLogs();
    renderSurface(false);
    fireEvent.click(screen.getByRole("button", { name: "Start" }));
    await act(async () => {
      vi.advanceTimersByTime(20_000);
    });
    fireEvent.click(screen.getByRole("button", { name: "Finish early" }));
    expect(screen.getByRole("status")).toHaveTextContent("Under one minute");
    expect(bodies).toHaveLength(0);
  });

  it("queues the whole elapsed minutes when the page unloads mid-session", () => {
    vi.useFakeTimers({ shouldAdvanceTime: false });
    vi.setSystemTime(new Date("2026-12-14T10:00:00Z"));
    renderSurface(false);
    fireEvent.click(screen.getByRole("button", { name: "Start" }));
    act(() => {
      vi.advanceTimersByTime(6 * MS_PER_MINUTE + 10_000);
    });
    act(() => {
      window.dispatchEvent(new Event("pagehide"));
    });
    const queued = listPendingLogs(USER_ID);
    expect(queued).toHaveLength(1);
    expect(queued[0]).toMatchObject({ sessionType: "external", durationMinutes: 6 });
  });

  it("a guest prompt log stays on this device with no request", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: false });
    vi.setSystemTime(new Date("2026-12-14T10:00:00Z"));
    renderSurface(true);
    fireEvent.click(screen.getByRole("button", { name: "Start" }));
    await act(async () => {
      vi.advanceTimersByTime(15 * MS_PER_MINUTE);
    });
    expect(getGuestSpeakingLogs()).toHaveLength(1);
    expect(screen.getByRole("status")).toHaveTextContent("Logged on this device only");
  });
});

describe("ExternalLogForm", () => {
  it("rejects minutes outside 1..240 without a request", () => {
    const bodies = captureLogs();
    renderSurface(false);
    const input = screen.getByLabelText("Minutes spoken");
    for (const bad of ["0", "241"]) {
      fireEvent.change(input, { target: { value: bad } });
      fireEvent.click(screen.getByRole("button", { name: "Log minutes" }));
      expect(screen.getByRole("alert")).toHaveTextContent("between 1 and 240");
    }
    expect(bodies).toHaveLength(0);
  });

  it("posts an external session", async () => {
    const bodies = captureLogs();
    renderSurface(false);
    fireEvent.change(screen.getByLabelText("Minutes spoken"), { target: { value: "30" } });
    fireEvent.click(screen.getByRole("button", { name: "Log minutes" }));
    await waitFor(() => expect(bodies).toHaveLength(1));
    expect(bodies[0]).toMatchObject({ sessionType: "external", durationMinutes: 30 });
    expect(await screen.findByText("Logged. Thank you.")).toBeInTheDocument();
  });

  it("shows role=alert and queues the entry when the post fails", async () => {
    server.use(http.post(LOG_URL, () => HttpResponse.json({ error: "x" }, { status: 500 })));
    renderSurface(false);
    fireEvent.change(screen.getByLabelText("Minutes spoken"), { target: { value: "20" } });
    fireEvent.click(screen.getByRole("button", { name: "Log minutes" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Could not save");
    expect(listPendingLogs(USER_ID)).toHaveLength(1);
  });

  it("guests see 'Logged on this device only' and make no request", async () => {
    const bodies = captureLogs();
    renderSurface(true);
    fireEvent.change(screen.getByLabelText("Minutes spoken"), { target: { value: "25" } });
    fireEvent.click(screen.getByRole("button", { name: "Log minutes" }));
    expect(await screen.findByText("Logged on this device only")).toBeInTheDocument();
    expect(bodies).toHaveLength(0);
    expect(getGuestSpeakingLogs()).toHaveLength(1);
  });
});

describe("TutorLinks", () => {
  it("renders plain outbound links labelled external with no tracking parameter", () => {
    renderSurface(true);
    for (const name of ["iTalki (external)", "Preply (external)"]) {
      const link = screen.getByRole("link", { name });
      expect(link).toHaveAttribute("target", "_blank");
      expect(link).toHaveAttribute("rel", "noopener noreferrer");
      const url = new URL(link.getAttribute("href") ?? "");
      expect(url.search).toBe("");
      expect(url.protocol).toBe("https:");
    }
  });
});
