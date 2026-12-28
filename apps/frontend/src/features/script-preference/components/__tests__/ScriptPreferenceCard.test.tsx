/**
 * @file components/__tests__/ScriptPreferenceCard.test.tsx
 * @description Integration tests (MSW) for the settings "Characters" card (Story 49-3): every design
 * note state, the guest path, identity changes, and the lazy script map.
 */
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { MemoryRouter } from "react-router-dom";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { AuthContext, type AuthContextValue } from "features/auth";
import type { ScriptMap } from "shared/script/convert";
import { useHanzi } from "shared/hooks";
import { SCRIPT_CACHE_KEY, useScriptStore } from "shared/store";
import {
  SCRIPT_PREFERENCE_URL,
  scriptPreferenceHandlers,
} from "src/mocks/handlers/script-preference-handlers";
import { server } from "src/mocks/server";
import { ScriptPreferenceCard } from "../ScriptPreferenceCard";
import { ScriptPreferenceSync } from "../ScriptPreferenceSync";

const loader = vi.hoisted(() => ({ load: vi.fn() }));
vi.mock("shared/script/loadScriptMap", () => ({ loadScriptMap: loader.load }));

const MAP: ScriptMap = {
  chars: { 爱: "愛" },
  words: {},
  reverseChars: { 愛: "爱" },
  aliases: {},
  radicals: {},
};

function Probe() {
  const { text, lang } = useHanzi();
  return <p data-testid="probe">{`${text("爱")}|${lang ?? ""}`}</p>;
}

function authValue(userId: string | null): AuthContextValue {
  return {
    user: userId
      ? { id: userId, email: "a@b.c", displayName: null, createdAt: "", updatedAt: "" }
      : null,
    isLoading: false,
    isAuthenticated: userId !== null,
    login: async () => {},
    register: async () => ({
      id: "u-test",
      email: "test@example.com",
      displayName: null,
      createdAt: "",
      updatedAt: "",
    }),
    logout: async () => {},
    refreshTokens: async () => "",
  };
}

function tree(userId: string | null) {
  return (
    <MemoryRouter>
      <AuthContext.Provider value={authValue(userId)}>
        <ScriptPreferenceSync />
        <ScriptPreferenceCard isGuest={userId === null} />
        <Probe />
      </AuthContext.Provider>
    </MemoryRouter>
  );
}

const getSwitch = () => screen.getByRole("switch", { name: "Traditional characters" });
const probe = () => screen.getByTestId("probe").textContent;
const ready = () => waitFor(() => expect(getSwitch()).not.toBeDisabled());

function countRequests() {
  const seen: string[] = [];
  server.events.on("request:start", ({ request }) => seen.push(request.method));
  return seen;
}

beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
beforeEach(() => {
  sessionStorage.clear();
  useScriptStore.getState().reset();
  loader.load.mockResolvedValue(MAP);
});
afterEach(() => {
  server.resetHandlers();
  server.events.removeAllListeners();
  vi.restoreAllMocks();
});
afterAll(() => server.close());

describe("ScriptPreferenceCard", () => {
  it("defaults off, shows the preview and attribution, and does not download the map", async () => {
    render(tree("user-a"));
    await ready();
    expect(getSwitch()).not.toBeChecked();
    expect(screen.getByRole("status")).toHaveTextContent("Off");
    expect(screen.getByText("爱学语言")).toHaveAttribute("lang", "zh-Hans");
    expect(screen.getByText("愛學語言")).toHaveAttribute("lang", "zh-Hant");
    expect(screen.getByRole("link", { name: "CC-CEDICT (MDBG)" })).toHaveAttribute(
      "rel",
      "noopener noreferrer",
    );
    expect(screen.getByRole("link", { name: "CC BY-SA 4.0" })).toBeInTheDocument();
    expect(loader.load).not.toHaveBeenCalled();
    expect(probe()).toBe("爱|");
  });

  it("shows a stored traditional choice and converts text", async () => {
    server.use(scriptPreferenceHandlers.get("traditional"));
    render(tree("user-a"));
    await waitFor(() => expect(probe()).toBe("愛|zh-Hant"));
    expect(getSwitch()).toBeChecked();
    expect(screen.getByRole("status")).toHaveTextContent("On");
  });

  it("is disabled, busy and Loading... while the preference loads", () => {
    server.use(http.get(SCRIPT_PREFERENCE_URL, () => new Promise(() => undefined)));
    render(tree("user-a"));
    expect(getSwitch()).toBeDisabled();
    expect(getSwitch().closest("[aria-busy]")).toHaveAttribute("aria-busy", "true");
    expect(screen.getByRole("status")).toHaveTextContent("Loading...");
    expect(screen.getByRole("link", { name: "CC BY-SA 4.0" })).toBeInTheDocument();
  });

  it("shows a load error and recovers on Retry", async () => {
    server.use(
      http.get(SCRIPT_PREFERENCE_URL, () => HttpResponse.json({}, { status: 500 }), { once: true }),
    );
    render(tree("user-a"));
    expect(await screen.findByText("Could not load your choice")).toBeInTheDocument();
    expect(getSwitch()).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    await ready();
    expect(screen.queryByText("Could not load your choice")).toBeNull();
  });

  it("switches at once, shows Saving... and sends the choice", async () => {
    let release: () => void = () => undefined;
    const gate = new Promise<void>((resolve) => (release = resolve));
    const bodies: unknown[] = [];
    server.use(
      http.put(SCRIPT_PREFERENCE_URL, async ({ request }) => {
        bodies.push(await request.json());
        await gate;
        return HttpResponse.json({ success: true, data: { script: "traditional" } });
      }),
    );
    render(tree("user-a"));
    await ready();
    fireEvent.click(getSwitch());
    expect(getSwitch()).toBeChecked();
    expect(getSwitch()).toBeDisabled();
    expect(screen.getByRole("status")).toHaveTextContent("Saving...");
    release();
    await ready();
    expect(bodies).toEqual([{ script: "traditional" }]);
    expect(probe()).toBe("愛|zh-Hant");
  });

  it("reverts and shows an Alert when the save fails", async () => {
    server.use(http.put(SCRIPT_PREFERENCE_URL, () => HttpResponse.json({}, { status: 500 })));
    render(tree("user-a"));
    await ready();
    fireEvent.click(getSwitch());
    expect(await screen.findByText("Could not save your choice")).toBeInTheDocument();
    expect(getSwitch()).not.toBeChecked();
    expect(probe()).toBe("爱|");
  });

  it("offline disables a registered learner's switch", async () => {
    vi.spyOn(navigator, "onLine", "get").mockReturnValue(false);
    render(tree("user-a"));
    await waitFor(() => expect(useScriptStore.getState().isLoading).toBe(false));
    expect(getSwitch()).toBeDisabled();
    expect(screen.getByText(/Nothing was sent\./)).toBeInTheDocument();
  });

  it("lets a guest switch, offline too, for the session with no request", async () => {
    vi.spyOn(navigator, "onLine", "get").mockReturnValue(false);
    const requests = countRequests();
    render(tree(null));
    fireEvent.click(getSwitch());
    await waitFor(() => expect(probe()).toBe("愛|zh-Hant"));
    expect(screen.getByRole("link", { name: "Create an account" })).toBeInTheDocument();
    expect(JSON.parse(sessionStorage.getItem(SCRIPT_CACHE_KEY) ?? "")).toEqual({
      owner: "guest",
      script: "traditional",
    });
    expect(requests).toEqual([]);
  });

  it("keeps a guest's choice after a reload in the same session", async () => {
    sessionStorage.setItem(
      SCRIPT_CACHE_KEY,
      JSON.stringify({ owner: "guest", script: "traditional" }),
    );
    render(tree(null));
    await waitFor(() => expect(probe()).toBe("愛|zh-Hant"));
  });

  it("resets to simplified on an identity change, then fetches the new preference", async () => {
    const view = render(tree(null));
    fireEvent.click(getSwitch());
    await waitFor(() => expect(getSwitch()).toBeChecked());

    let release: () => void = () => undefined;
    const gate = new Promise<void>((resolve) => (release = resolve));
    server.use(
      http.get(SCRIPT_PREFERENCE_URL, async () => {
        await gate;
        return HttpResponse.json({ success: true, data: { script: "traditional" } });
      }),
    );
    view.rerender(tree("user-a"));
    expect(getSwitch()).not.toBeChecked();
    expect(probe()).toBe("爱|");
    release();
    await waitFor(() => expect(getSwitch()).toBeChecked());

    view.rerender(tree(null));
    expect(getSwitch()).not.toBeChecked();
    expect(probe()).toBe("爱|");
  });

  it("drops a response that arrives after the identity changed", async () => {
    let release: () => void = () => undefined;
    const gate = new Promise<void>((resolve) => (release = resolve));
    let answered = false;
    server.use(
      http.get(SCRIPT_PREFERENCE_URL, async () => {
        await gate;
        answered = true;
        return HttpResponse.json({ success: true, data: { script: "traditional" } });
      }),
    );
    const view = render(tree("user-a"));
    view.rerender(tree(null));
    release();
    await waitFor(() => expect(answered).toBe(true));
    await act(() => new Promise((resolve) => setTimeout(resolve, 50)));
    expect(getSwitch()).not.toBeChecked();
  });

  it("shows Loading... while the map loads, with both preview strings", () => {
    loader.load.mockReturnValue(new Promise(() => undefined));
    render(tree(null));
    fireEvent.click(getSwitch());
    expect(screen.getByRole("status")).toHaveTextContent("Loading...");
    expect(getSwitch().closest("[aria-busy]")).toHaveAttribute("aria-busy", "true");
    expect(screen.getByText("爱学语言")).toBeInTheDocument();
    expect(screen.getByText("愛學語言")).toBeInTheDocument();
    expect(probe()).toBe("爱|");
  });

  it("stays on and simplified when the map chunk fails, and Retry reloads the page", async () => {
    const reload = vi.fn();
    vi.stubGlobal("location", { ...window.location, href: window.location.href, reload });
    loader.load.mockRejectedValueOnce(new Error("chunk"));
    const page = render(tree(null));
    fireEvent.click(getSwitch());
    expect(await screen.findByText("Could not load traditional characters")).toBeInTheDocument();
    expect(getSwitch()).toBeChecked();
    expect(getSwitch()).not.toBeDisabled();
    expect(probe()).toBe("爱|");
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    expect(reload).toHaveBeenCalledTimes(1);
    // The new document: an empty store, with the guest's choice still in the session.
    page.unmount();
    useScriptStore.getState().reset();
    render(tree(null));
    await waitFor(() => expect(probe()).toBe("愛|zh-Hant"));
    expect(screen.queryByText("Could not load traditional characters")).toBeNull();
    vi.unstubAllGlobals();
  });

  it("offers no Retry for a failed map chunk while offline", async () => {
    vi.spyOn(navigator, "onLine", "get").mockReturnValue(false);
    loader.load.mockRejectedValueOnce(new Error("chunk"));
    render(tree(null));
    fireEvent.click(getSwitch());
    expect(await screen.findByText("Could not load traditional characters")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Retry" })).toBeNull();
  });
});
