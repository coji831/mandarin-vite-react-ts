/**
 * @file ErrorCaptureConsentBanner.test.tsx
 * @description Unit tests for the shared ErrorCaptureConsentBanner
 * (Epic 33 / Story 33-7): renders the title + body copy, both buttons call
 * their handlers, spine `Alert` supplies `role="status"` + `aria-live="polite"`,
 * and there is no dismiss control.
 */
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { ErrorCaptureConsentBanner } from "../ErrorCaptureConsentBanner";

const BODY =
  "Share anonymous crash details (error type, page, request ID) so we can fix problems faster. No account details or text you type are ever included.";

describe("ErrorCaptureConsentBanner", () => {
  it("renders the title and body inside spine Alert's status region", () => {
    render(<ErrorCaptureConsentBanner onAllow={vi.fn()} onDecline={vi.fn()} />);

    const status = screen.getByRole("status");
    expect(status).toHaveTextContent("Help improve PinyinPal");
    expect(status).toHaveTextContent(BODY);
    expect(status).toHaveAttribute("aria-live", "polite");
  });

  it("renders the two action buttons in DOM order Allow → No thanks", () => {
    render(<ErrorCaptureConsentBanner onAllow={vi.fn()} onDecline={vi.fn()} />);

    const buttons = screen.getAllByRole("button");
    expect(buttons.map((button) => button.textContent)).toEqual([
      "Allow error reports",
      "No thanks",
    ]);
  });

  it("calls onAllow when 'Allow error reports' is clicked", () => {
    const onAllow = vi.fn();
    render(<ErrorCaptureConsentBanner onAllow={onAllow} onDecline={vi.fn()} />);

    fireEvent.click(screen.getByRole("button", { name: "Allow error reports" }));
    expect(onAllow).toHaveBeenCalledTimes(1);
  });

  it("calls onDecline when 'No thanks' is clicked", () => {
    const onDecline = vi.fn();
    render(<ErrorCaptureConsentBanner onAllow={vi.fn()} onDecline={onDecline} />);

    fireEvent.click(screen.getByRole("button", { name: "No thanks" }));
    expect(onDecline).toHaveBeenCalledTimes(1);
  });

  it("renders no dismiss control — explicit choice only", () => {
    const { container } = render(
      <ErrorCaptureConsentBanner onAllow={vi.fn()} onDecline={vi.fn()} />,
    );

    expect(screen.getAllByRole("button")).toHaveLength(2);
    expect(container.querySelector("[aria-label*='dismiss' i]")).toBeNull();
    expect(screen.queryByRole("button", { name: /dismiss|close/i })).not.toBeInTheDocument();
  });
});
