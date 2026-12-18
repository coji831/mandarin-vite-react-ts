/**
 * @file TraceWizard.test.tsx
 * @description Component tests for the trace cycle (Story 36-3), the grade call, and the
 * assertion that no stroke-coordinate validation exists in the path.
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { http, HttpResponse } from "msw";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { server } from "src/mocks/server";
import { TraceWizard } from "../TraceWizard/TraceWizard";

vi.mock("shared/components", async (orig) => ({
  ...(await orig<object>()),
  CharacterStrokePlayer: ({ character, autoPlay }: { character: string; autoPlay?: boolean }) => (
    <div data-testid="player" data-autoplay={String(autoPlay)}>
      {character}
    </div>
  ),
}));

const RATE_URL = "http://localhost:3001/api/v1/study/handwriting/rate";

beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

function renderWizard(character = "我") {
  return render(
    <MemoryRouter>
      <TraceWizard character={character} />
    </MemoryRouter>,
  );
}

describe("TraceWizard", () => {
  it("shows an empty state without a character", () => {
    renderWizard("");
    expect(screen.getByText("Choose a character to practise.")).toBeInTheDocument();
    expect(screen.queryByTestId("player")).toBeNull();
  });

  it("runs the full cycle and posts the self-grade", async () => {
    let body: unknown;
    server.use(
      http.post(RATE_URL, async ({ request }) => {
        body = await request.json();
        return HttpResponse.json({ ok: true });
      }),
    );
    renderWizard();
    expect(screen.getByText("Step 1 of 4")).toBeInTheDocument();
    expect(screen.queryByTestId("trace-overlay")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Start tracing" }));
    expect(screen.getByText("Step 2 of 4")).toBeInTheDocument();
    expect(screen.getByTestId("player").dataset.autoplay).toBe("false");
    fireEvent.pointerDown(screen.getByTestId("trace-overlay"), { clientX: 5, clientY: 5 });
    fireEvent.pointerUp(screen.getByTestId("trace-overlay"));
    expect(document.querySelectorAll(".trace-overlay__stroke")).toHaveLength(1);

    fireEvent.click(screen.getByRole("button", { name: "Reveal reference" }));
    expect(screen.getByText("Step 3 of 4")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Grade my trace" }));
    expect(screen.getByText("Step 4 of 4")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Got it" }));
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("Grade saved."));
    expect(body).toEqual({
      itemType: "character",
      itemId: "我",
      mode: "guided_trace",
      self_grade: "got_it",
    });
  });

  it("does not autoplay the guide under prefers-reduced-motion", () => {
    const original = window.matchMedia;
    window.matchMedia = ((q: string) => ({
      matches: q.includes("reduce"),
      addEventListener: () => {},
      removeEventListener: () => {},
    })) as unknown as typeof window.matchMedia;
    try {
      renderWizard();
      expect(screen.getByTestId("player").dataset.autoplay).toBe("false");
    } finally {
      window.matchMedia = original;
    }
  });

  it("keeps the grade control and announces an alert when the POST fails", async () => {
    server.use(http.post(RATE_URL, () => HttpResponse.json({}, { status: 500 })));
    renderWizard();
    for (const name of ["Start tracing", "Reveal reference", "Grade my trace"]) {
      fireEvent.click(screen.getByRole("button", { name }));
    }
    fireEvent.click(screen.getByRole("button", { name: "Needs practice" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Could not save your grade");
    expect(screen.getByRole("button", { name: "Got it" })).toBeEnabled();
  });
});

describe("no stroke-coordinate validation in the trace path", () => {
  const roots = [
    join(__dirname, "..", ".."),
    join(__dirname, "..", "..", "..", "..", "pages", "learn", "writing-practice"),
  ];
  const sources: string[] = [];
  const walk = (dir: string) => {
    for (const name of readdirSync(dir)) {
      const full = join(dir, name);
      if (statSync(full).isDirectory()) {
        if (name !== "__tests__") walk(full);
      } else if (/\.(ts|tsx)$/.test(name)) {
        sources.push(readFileSync(full, "utf8"));
      }
    }
  };
  roots.forEach(walk);

  it("never matches, scores or validates strokes against reference data", () => {
    expect(sources.length).toBeGreaterThan(0);
    const forbidden =
      /(validateStroke|matchStroke|strokeMatch|quiz\(|onCorrectStroke|onMistake|leniency|isStrokeCorrect|hanzi-writer)/;
    for (const src of sources) expect(src).not.toMatch(forbidden);
  });
});
