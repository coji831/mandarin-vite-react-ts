/**
 * @file router/__tests__/legacyRedirects.test.tsx
 * @description Epic 50 Story 50-1: every old address lands on its new one with
 * path parameters, query, hash and navigation state intact, and replaces the
 * history entry.
 *
 * The table is written out here, not imported, so it checks the redirect list
 * against the route table in the epic README instead of against itself.
 */
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
  MemoryRouter,
  Route,
  Routes,
  useLocation,
  useNavigate,
  type InitialEntry,
} from "react-router-dom";
import { describe, expect, it } from "vitest";
import { LegacyRedirect } from "../LegacyRedirect";
import { LEGACY_REDIRECTS } from "../legacyRedirects";

const TABLE: [string, string][] = [
  ["/dashboard", "/"],
  ["/learn/goal-router", "/start"],
  ["/learn/tone-gate", "/start/tone"],
  ["/practices", "/session"],
  ["/practices/review", "/session"],
  ["/practices/anything-else", "/session"],
  ["/learn/review", "/session"],
  ["/practices/quiz", "/test/quiz"],
  ["/learn/quiz", "/test/quiz"],
  ["/learn/exam-prep/mock", "/test/mock"],
  ["/learn/exam-prep/results", "/test/results"],
  ["/learn/readers", "/read"],
  ["/learn/readers/p_00001", "/read/p_00001"],
  ["/learn/readers/a%20b%3Fc", "/read/a%20b%3Fc"],
  ["/learn/made-for-you", "/read"],
  ["/read/made-for-you", "/read"],
  ["/learn/speaking", "/speak"],
  ["/learn/speaking-prompt", "/speak/prompt"],
  ["/learn/exam-prep", "/hsk"],
  ["/learn/bridge/transition", "/hsk/bridge"],
  ["/learn/writing-practice", "/write"],
  ["/learn/radicals", "/library/radicals"],
  ["/learn/grammar", "/library/grammar"],
  ["/learn/phonetic-clusters", "/library/sounds"],
  ["/learn/chengyu", "/library/idioms"],
  ["/learn/foundations", "/library/foundations"],
  ["/learn/foundations/reference", "/library/foundations/reference"],
  ["/learn", "/library/foundations"],
  ["/learn/basic", "/library/foundations"],
  ["/learn/flashcards", "/library/foundations"],
  ["/learn/flashcards/deck/1", "/library/foundations"],
  ["/learn/assistant", "/assistant"],
];

function Landing() {
  const { pathname, search, hash, state } = useLocation();
  const navigate = useNavigate();
  return (
    <>
      <div data-testid="location">{pathname + search + hash}</div>
      <div data-testid="state">{JSON.stringify(state)}</div>
      <button onClick={() => navigate(-1)}>Back</button>
    </>
  );
}

function renderAt(entries: InitialEntry[]) {
  return render(
    <MemoryRouter initialEntries={entries} initialIndex={entries.length - 1}>
      <Routes>
        {LEGACY_REDIRECTS.map(({ from, to }) => (
          <Route key={from} path={from} element={<LegacyRedirect to={to} />} />
        ))}
        <Route path="*" element={<Landing />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe("legacy address redirects", () => {
  it.each(TABLE)("%s lands on %s with the query and hash intact", (from, to) => {
    renderAt([`${from}?type=radical&filter=due#top`]);
    expect(screen.getByTestId("location").textContent).toBe(`${to}?type=radical&filter=due#top`);
  });

  it("carries the navigation state to the new address", () => {
    renderAt([{ pathname: "/learn/readers/p_00001", state: { from: "/progress" } }]);
    expect(screen.getByTestId("location").textContent).toBe("/read/p_00001");
    expect(screen.getByTestId("state").textContent).toBe('{"from":"/progress"}');
  });

  it("replaces the old entry, so Back does not loop", async () => {
    renderAt(["/progress", "/practices/review"]);
    expect(screen.getByTestId("location").textContent).toBe("/session");

    await userEvent.click(screen.getByRole("button", { name: "Back" }));

    expect(screen.getByTestId("location").textContent).toBe("/progress");
  });
});
