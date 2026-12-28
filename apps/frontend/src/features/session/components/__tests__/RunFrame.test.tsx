/**
 * @file features/session/components/__tests__/RunFrame.test.tsx
 * @description The run frame's heading follows the wireframe per step (Epic 51 / Story 51-10): "Read" on the read steps,
 *   "Write it from memory" on write, "Use it" on the sentence step, and "Review" on the other steps.
 */
import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { RunFrame } from "../RunFrame";
import type { RunStep } from "../../utils/runStep";

function frameHeading(step: RunStep): string | null {
  render(
    <MemoryRouter>
      <RunFrame step={step}>
        <p>body</p>
      </RunFrame>
    </MemoryRouter>,
  );
  return screen.getByRole("heading", { level: 1, hidden: true }).textContent;
}

describe("RunFrame heading per step (story 51-10)", () => {
  it.each([
    ["read", "Read"],
    ["readRated", "Read"],
    ["write", "Write it from memory"],
    ["sentence", "Use it"],
  ] as const)("names the %s step as the wireframe does", (step, heading) => {
    expect(frameHeading(step)).toBe(heading);
  });

  it("keeps Review on the front step, which the wireframe also titles Review", () => {
    expect(frameHeading("front")).toBe("Review");
  });
});
