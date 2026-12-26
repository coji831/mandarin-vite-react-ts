/**
 * @file shared/constants/__tests__/pageChrome.test.ts
 * @description Unit tests for the mode/chrome derivation (dual-mode chrome law,
 * page-archetypes.md §0). Mode derives from archetype; chrome follows mode.
 */
import { describe, it, expect } from "vitest";
import { modeForArchetype, chromeForMode, resolveArchetype, resolvePageMode } from "../pageChrome";

describe("modeForArchetype", () => {
  it("maps focus archetypes (detail, wizard) to focus", () => {
    expect(modeForArchetype("detail")).toBe("focus");
    expect(modeForArchetype("wizard")).toBe("focus");
  });

  it("maps auth to the explicit neither mode", () => {
    expect(modeForArchetype("auth")).toBe("auth");
  });

  it("maps every other archetype to browse", () => {
    for (const a of ["overview", "list", "settings", "profile", "search", "reports", "empty"]) {
      expect(modeForArchetype(a)).toBe("browse");
    }
  });

  it("defaults null/undefined (unassigned) to browse", () => {
    expect(modeForArchetype(null)).toBe("browse");
    expect(modeForArchetype(undefined)).toBe("browse");
  });
});

describe("chromeForMode", () => {
  it("focus = collapsed rail + recessed top bar", () => {
    expect(chromeForMode("focus")).toEqual({ rail: "collapsed", topbar: "recessed" });
  });

  it("browse = expanded rail + standard top bar", () => {
    expect(chromeForMode("browse")).toEqual({ rail: "expanded", topbar: "standard" });
  });

  it("auth = no rail + standard top bar (UserMenu stays reachable)", () => {
    expect(chromeForMode("auth")).toEqual({ rail: "none", topbar: "standard" });
  });
});

describe("resolvePageMode", () => {
  it("resolves the Browse exemplars", () => {
    expect(resolvePageMode("/")).toBe("browse");
    expect(resolvePageMode("/session")).toBe("browse");
    expect(resolvePageMode("/test/quiz")).toBe("browse");
    expect(resolvePageMode("/library")).toBe("browse");
    expect(resolvePageMode("/progress")).toBe("browse");
  });

  it("resolves the Focus exemplars (the sessions)", () => {
    // A session is a route with a bounded start/end, so it is Focus. The two
    // practice sessions live on a query (rework-proposal §4/§7), so the query
    // is what decides the mode.
    expect(resolvePageMode("/session", "?type=character-radical&filter=due")).toBe("focus");
    expect(resolvePageMode("/test/quiz", "?type=audio-to-pinyin-tone")).toBe("focus");
    expect(resolvePageMode("/library/foundations")).toBe("focus"); // Blueprint = wizard
    expect(resolvePageMode("/start")).toBe("focus"); // Goal Router = wizard
    expect(resolveArchetype("/start")).toBe("wizard");
    expect(resolvePageMode("/start/tone")).toBe("focus"); // Tone Gate = wizard
    expect(resolveArchetype("/start/tone")).toBe("wizard");
    expect(resolvePageMode("/speak")).toBe("focus"); // Speaking practice = detail
    expect(resolveArchetype("/speak")).toBe("detail");
    expect(resolvePageMode("/speak/prompt")).toBe("focus"); // Speaking prompt = detail
    expect(resolveArchetype("/speak/prompt")).toBe("detail");
    expect(resolvePageMode("/read/p_00001")).toBe("focus"); // reading = detail
  });

  it("keeps the entry surface of a session route in Browse until the session starts", () => {
    // Choosing a deck (or landing on the quiz with no type) is not a change of
    // intent — the picker stays Browse so the rail never collapses mid-choice.
    expect(resolvePageMode("/session")).toBe("browse");
    expect(resolvePageMode("/session", "?type=character-radical")).toBe("browse");
    expect(resolvePageMode("/test/quiz")).toBe("browse");
  });

  it("keeps every content surface in Browse — a lookup is not a change of intent", () => {
    // The hub is a cross-page PEEK, not a route (rework-proposal §0.3): no
    // hub path exists, so opening one never flips chrome to Focus.
    expect(resolvePageMode("/library/grammar")).toBe("browse");
    expect(resolvePageMode("/library")).toBe("browse");
    // The dense reference index is a Browse scan, not the sequential task.
    expect(resolvePageMode("/library/foundations/reference")).toBe("browse");
    expect(resolvePageMode("/read")).toBe("browse");
  });

  // Epic 50 Story 50-1: each new address keeps the archetype its old one had.
  it.each([
    ["/", "overview"],
    ["/start", "wizard"],
    ["/start/tone", "wizard"],
    ["/session", "overview"],
    ["/test/quiz", "empty"],
    ["/test/mock", "detail"],
    ["/test/results", "reports"],
    ["/read", "overview"],
    ["/read/p_00001", "detail"],
    ["/read/made-for-you", "detail"],
    ["/speak", "detail"],
    ["/speak/prompt", "detail"],
    ["/hsk", "list"],
    ["/hsk/bridge", "wizard"],
    ["/write", "wizard"],
    ["/library", "list"],
    ["/library/radicals", "overview"],
    ["/library/grammar", "overview"],
    ["/library/sounds", "overview"],
    ["/library/idioms", "overview"],
    ["/library/foundations", "wizard"],
    ["/library/foundations/reference", "reports"],
    ["/assistant", "detail"],
  ])("gives %s the %s archetype", (path, archetype) => {
    expect(resolveArchetype(path)).toBe(archetype);
  });

  it("resolves auth routes to auth (no rail)", () => {
    expect(resolvePageMode("/auth/login")).toBe("auth");
    expect(resolvePageMode("/auth/register")).toBe("auth");
  });

  it("defaults unknown routes to browse", () => {
    expect(resolvePageMode("/does-not-exist")).toBe("browse");
  });
});
