/**
 * @file components/__tests__/SpeakHub.test.tsx
 * @description The log sheet after an offline save: it closes as saved only once its own queued entry is accepted.
 */
import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { MemoryRouter } from "react-router-dom";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { ROUTE_PATTERNS } from "@mandarin/shared-constants";
import { server } from "src/mocks/server";
import { LOG_PROBLEM_COPY, LOG_SHEET_TITLE, LOG_TIME_LABEL, savedLine } from "../../constants";
import { enqueuePendingLog, listPendingLogs } from "../../stores/pendingLogQueue";
import type { SpeakingLogRequest } from "../../types";
import { SpeakHub } from "../SpeakHub";

const BASE = "http://localhost:3001/api";
const LOG_URL = `${BASE}${ROUTE_PATTERNS.speakingLog}`;
const USER = "user-a";

/** `offline` fails every send; otherwise `reject` refuses the listed ids for good. */
let offline = true;
let reject: (entry: SpeakingLogRequest) => boolean = () => false;

beforeAll(() => server.listen({ onUnhandledRequest: "bypass" }));
beforeEach(() => {
  localStorage.clear();
  offline = true;
  reject = () => false;
  server.use(
    http.get(`${BASE}${ROUTE_PATTERNS.speakingStatus}`, () =>
      HttpResponse.json({ weekMinutes: 45, targetMinutes: 120, tutorLinks: [] }),
    ),
    http.post(LOG_URL, async ({ request }) => {
      if (offline) return HttpResponse.error();
      const body = (await request.json()) as SpeakingLogRequest;
      if (reject(body)) return HttpResponse.json({ message: "no" }, { status: 400 });
      return HttpResponse.json({ id: "row", ...body, isoWeekKey: "2026-W53", replayed: true });
    }),
  );
});
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

async function saveOffline() {
  const user = userEvent.setup();
  render(
    <MemoryRouter>
      <SpeakHub isGuest={false} userId={USER} />
    </MemoryRouter>,
  );
  await user.click(await screen.findByRole("button", { name: LOG_TIME_LABEL }));
  await user.click(screen.getByRole("button", { name: "Save" }));
  await screen.findByText(LOG_PROBLEM_COPY.queued);
}

const reconnect = () =>
  act(async () => {
    offline = false;
    window.dispatchEvent(new Event("online"));
  });

describe("SpeakHub log sheet after an offline save", () => {
  it("closes as saved, with focus back on Log time, once its entry is sent", async () => {
    await saveOffline();
    const [{ durationMinutes }] = listPendingLogs(USER);
    await reconnect();

    expect(await screen.findByText(savedLine(durationMinutes))).toBeInTheDocument();
    expect(screen.queryByRole("dialog", { name: LOG_SHEET_TITLE })).not.toBeInTheDocument();
    await waitFor(() => expect(screen.getByRole("button", { name: LOG_TIME_LABEL })).toHaveFocus());
  });

  it("does not show Saved when the server rejects its entry on replay", async () => {
    await saveOffline();
    reject = () => true;
    await reconnect();

    expect(await screen.findByText(LOG_PROBLEM_COPY.failed)).toBeInTheDocument();
    expect(screen.queryByText(/^Saved /)).not.toBeInTheDocument();
  });

  it("stays queued when only another entry is sent", async () => {
    enqueuePendingLog(USER, {
      clientLogId: "other",
      sessionType: "prompt",
      durationMinutes: 5,
      completedAt: "2027-01-01T10:00:00.000Z",
    });
    await saveOffline();
    server.use(
      http.post(LOG_URL, async ({ request }) => {
        const body = (await request.json()) as SpeakingLogRequest;
        return body.clientLogId === "other"
          ? HttpResponse.json({ id: "row", ...body, isoWeekKey: "2026-W53", replayed: false })
          : HttpResponse.error();
      }),
    );
    await reconnect();
    await waitFor(() => expect(listPendingLogs(USER)).toHaveLength(1));

    expect(screen.getByText(LOG_PROBLEM_COPY.queued)).toBeInTheDocument();
    expect(screen.queryByText(/^Saved /)).not.toBeInTheDocument();
  });
});
