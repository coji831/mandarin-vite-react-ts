/**
 * @file WritingPracticePage.reset.test.tsx
 * @description Regression: switching the `?char=` character remounts the trace wizard at step 1.
 */
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, useNavigate } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { WritingPracticePage } from "../../../../pages/learn/writing-practice/WritingPracticePage";

vi.mock("shared/components", async (orig) => ({
  ...(await orig<object>()),
  CharacterStrokePlayer: ({ character }: { character: string }) => (
    <div data-testid="player">{character}</div>
  ),
}));

function Switcher() {
  const navigate = useNavigate();
  return <button onClick={() => navigate("?char=学")}>switch</button>;
}

describe("WritingPracticePage character change", () => {
  it("returns to the first step with no grade state after switching character", () => {
    render(
      <MemoryRouter initialEntries={["/?char=好"]}>
        <Switcher />
        <WritingPracticePage />
      </MemoryRouter>,
    );
    for (const name of ["Start tracing", "Reveal reference", "Grade my trace"]) {
      fireEvent.click(screen.getByRole("button", { name }));
    }
    expect(screen.getByText("Step 4 of 4")).toBeInTheDocument();

    fireEvent.click(screen.getByText("switch"));
    expect(screen.getByText("Step 1 of 4")).toBeInTheDocument();
    expect(screen.getByTestId("player")).toHaveTextContent("学");
    expect(screen.queryByRole("button", { name: "Got it" })).toBeNull();
    expect(document.querySelectorAll(".trace-overlay__stroke")).toHaveLength(0);
  });
});
