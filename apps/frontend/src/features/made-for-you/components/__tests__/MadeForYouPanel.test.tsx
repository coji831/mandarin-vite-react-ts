/**
 * MadeForYouPanel.test.tsx — Epic 44 / Story 44-07. Each panel state renders its copy, its focus behaviour and exactly
 * one primary button. The panel is presentational: the handlers are spies.
 */
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import type { GeneratedItem } from "@mandarin/shared-types";
import { MadeForYouPanel } from "../MadeForYouPanel";
import type { MadeForYouPanelProps } from "../MadeForYouPanel";

const ITEMS: GeneratedItem[] = [
  { kind: "word", contentId: "w-1", text: "学习 (xuéxí) to study" },
  { kind: "grammar", contentId: "g-1", text: "把 + object + verb" },
];

function renderPanel(overrides: Partial<MadeForYouPanelProps> = {}) {
  const props: MadeForYouPanelProps = {
    status: "idle",
    items: [],
    guestNotice: null,
    submitDisabled: false,
    submitReason: null,
    onBuild: vi.fn(),
    onStudy: vi.fn(),
    ...overrides,
  };
  const view = render(<MadeForYouPanel {...props} />);
  return { ...view, props };
}

function primaryButtons(container: HTMLElement) {
  return container.querySelectorAll(".sp-btn-primary");
}

describe("MadeForYouPanel", () => {
  it("default: one primary Build my lesson button", () => {
    const { container, props } = renderPanel();
    expect(primaryButtons(container)).toHaveLength(1);
    fireEvent.click(screen.getByRole("button", { name: "Build my lesson" }));
    expect(props.onBuild).toHaveBeenCalledTimes(1);
  });

  it("loading: polite status with copy, aria-busy and the button disabled", () => {
    const { container } = renderPanel({ status: "loading", submitDisabled: true });
    const status = screen.getByRole("status");
    expect(status.textContent).toBe("Building your lesson. This can take a few seconds.");
    expect(document.activeElement).toBe(status);
    expect(container.querySelector("[aria-busy='true']")).not.toBeNull();
    expect(screen.getByRole("button", { name: "Build my lesson" }).hasAttribute("disabled")).toBe(
      true,
    );
  });

  it("populated: lesson rows (not interactive), Start lesson primary and a ghost Build a new one", () => {
    const { container, props } = renderPanel({ status: "populated", items: ITEMS });
    expect(screen.getByText("学习 (xuéxí) to study")).toBeTruthy();
    expect(screen.getByText("把 + object + verb")).toBeTruthy();
    expect(container.querySelectorAll("li")).toHaveLength(2);
    expect(container.querySelectorAll("li button")).toHaveLength(0);
    expect(primaryButtons(container)).toHaveLength(1);
    fireEvent.click(screen.getByRole("button", { name: "Build a new one" }));
    expect(props.onBuild).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("button", { name: "Start lesson" })).toBeTruthy();
  });

  it("empty: the cold start shows an Empty with a study TextLink and no generate button", () => {
    const { props } = renderPanel({ status: "empty" });
    expect(screen.getByText("Study characters first")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Build my lesson" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Start studying" }));
    expect(props.onStudy).toHaveBeenCalledTimes(1);
  });

  it("error: an error Alert with Try again, focused on failure", () => {
    const { props } = renderPanel({ status: "error" });
    expect(screen.getByText("We could not build this lesson")).toBeTruthy();
    expect(document.activeElement?.getAttribute("tabindex")).toBe("-1");
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(props.onBuild).toHaveBeenCalledTimes(1);
  });

  it("guest: shows the server-driven notice and the remaining count", () => {
    renderPanel({ guestNotice: "Guest lessons left: 2." });
    expect(screen.getByText("Guest lessons left: 2.")).toBeTruthy();
  });

  it("disabled submit: the reason is stated in text and the button is disabled", () => {
    renderPanel({
      submitDisabled: true,
      submitReason: "No guest lessons left. Sign in for more.",
    });
    expect(screen.getByText("No guest lessons left. Sign in for more.")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Build my lesson" }).hasAttribute("disabled")).toBe(
      true,
    );
  });

  it("offline: a warn Alert and the submit disabled", () => {
    renderPanel({
      status: "offline",
      submitDisabled: true,
      submitReason: "You are offline. Reconnect to build a lesson.",
    });
    expect(screen.getByText("You are offline")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Build my lesson" }).hasAttribute("disabled")).toBe(
      true,
    );
  });
});
