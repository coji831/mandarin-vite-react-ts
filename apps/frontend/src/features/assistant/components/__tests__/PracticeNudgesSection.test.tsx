/**
 * @file components/__tests__/PracticeNudgesSection.test.tsx
 * @description Integration tests (MSW) for the Settings "Practice nudges" row (Epic 46 / Story 46-2): default off,
 * stored value, loading, failed save reverts, offline sends nothing, guest sends nothing, timezone sent on toggle.
 */
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { MemoryRouter } from "react-router-dom";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { ROUTE_PATTERNS } from "@mandarin/shared-constants";
import { server } from "src/mocks/server";
import { useNudgePreferenceStore } from "../../stores/nudgePreferenceStore";
import { PracticeNudgesSection } from "../PracticeNudgesSection";

const URL_ = `http://localhost:3001/api${ROUTE_PATTERNS.assistantNudgePreference}`;
const ZONE = "Asia/Ho_Chi_Minh";

function useGet(optedIn: boolean) {
  const gets = { count: 0 };
  server.use(
    http.get(URL_, () => {
      gets.count += 1;
      return HttpResponse.json({ success: true, data: { optedIn, timeZone: null } });
    }),
  );
  return gets;
}

function usePut(status = 200, gate?: Promise<void>) {
  const bodies: { optedIn: boolean; timeZone: string }[] = [];
  server.use(
    http.put(URL_, async ({ request }) => {
      if (gate) await gate;
      const body = (await request.json()) as { optedIn: boolean; timeZone: string };
      bodies.push(body);
      return status === 200
        ? HttpResponse.json({ success: true, data: { optedIn: body.optedIn, timeZone: ZONE } })
        : HttpResponse.json({ message: "boom" }, { status });
    }),
  );
  return bodies;
}

function renderSection(isGuest = false) {
  return render(
    <MemoryRouter>
      <PracticeNudgesSection isGuest={isGuest} />
    </MemoryRouter>,
  );
}

const getSwitch = () => screen.findByRole("switch", { name: "Practice nudges" });

beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
beforeEach(() => {
  useNudgePreferenceStore.getState().reset();
  vi.spyOn(Intl, "DateTimeFormat").mockImplementation(
    () => ({ resolvedOptions: () => ({ timeZone: ZONE }) }) as unknown as Intl.DateTimeFormat,
  );
});
afterEach(() => {
  server.resetHandlers();
  vi.restoreAllMocks();
});
afterAll(() => server.close());

describe("PracticeNudgesSection", () => {
  it("defaults off and reads the stored value on mount", async () => {
    useGet(false);
    renderSection();
    const sw = await getSwitch();
    await waitFor(() => expect(sw).not.toBeDisabled());
    expect(sw).not.toBeChecked();
    expect(screen.getByText("Off")).toBeInTheDocument();
    expect(screen.getByText(/Quiet hours 21:00 to 08:00, your time/)).toBeInTheDocument();
  });

  it("shows a stored opt-in as on", async () => {
    useGet(true);
    renderSection();
    await waitFor(async () => expect(await getSwitch()).toBeChecked());
    expect(screen.getByText("On")).toBeInTheDocument();
  });

  it("is disabled and aria-busy while loading", async () => {
    server.use(http.get(URL_, () => new Promise(() => undefined)));
    renderSection();
    const sw = await getSwitch();
    expect(sw).toBeDisabled();
    expect(sw.closest("[aria-busy]")).toHaveAttribute("aria-busy", "true");
  });

  it("sends optedIn and the browser timezone on toggle, showing Saving... meanwhile", async () => {
    useGet(false);
    let release: () => void = () => undefined;
    const puts = usePut(200, new Promise<void>((r) => (release = r)));
    renderSection();
    const sw = await getSwitch();
    await waitFor(() => expect(sw).not.toBeDisabled());
    fireEvent.click(sw);
    expect(await screen.findByText("Saving...")).toBeInTheDocument();
    expect(sw).toBeDisabled();
    release();
    await waitFor(() => expect(sw).toBeChecked());
    expect(puts).toEqual([{ optedIn: true, timeZone: ZONE }]);
    expect(sw).not.toBeDisabled();
  });

  it("reverts the switch and shows an error Alert when the save fails", async () => {
    useGet(false);
    usePut(500);
    renderSection();
    const sw = await getSwitch();
    await waitFor(() => expect(sw).not.toBeDisabled());
    fireEvent.click(sw);
    expect(await screen.findByText("Could not save your choice")).toBeInTheDocument();
    expect(sw).not.toBeChecked();
    expect(sw).not.toBeDisabled();
  });

  it("offline disables the switch with a warn Alert and sends nothing", async () => {
    vi.spyOn(navigator, "onLine", "get").mockReturnValue(false);
    const gets = useGet(false);
    const puts = usePut();
    renderSection();
    const sw = await getSwitch();
    expect(sw).toBeDisabled();
    expect(screen.getByText("You are offline")).toBeInTheDocument();
    fireEvent.click(sw);
    await waitFor(() => expect(gets.count).toBe(1));
    expect(puts).toHaveLength(0);
  });

  it("a guest sees a register prompt, no switch and no request", () => {
    const gets = useGet(false);
    const puts = usePut();
    renderSection(true);
    expect(screen.queryByRole("switch")).toBeNull();
    expect(screen.getByRole("button", { name: /create an account/i })).toBeInTheDocument();
    expect(gets.count).toBe(0);
    expect(puts).toHaveLength(0);
  });
});
