/**
 * @file ErrorScreen.test.tsx
 * @description Unit tests for the shared ErrorScreen (Epic 33 / Story 33-6):
 * default h2 / root-fallback h1 heading levels, retryLabel override,
 * `role="alert"` message announcement, retry click, and the decorative Icon.
 */
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { ErrorScreen } from "../ErrorScreen";

describe("ErrorScreen", () => {
  it("renders the default h2 heading, alert message and Try Again button", () => {
    const onRetry = vi.fn();
    render(<ErrorScreen error="Something broke." onRetry={onRetry} />);

    expect(
      screen.getByRole("heading", { level: 2, name: "Something went wrong" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent("Something broke.");

    fireEvent.click(screen.getByRole("button", { name: "Try Again" }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it("renders an h1 when headingLevel='h1'", () => {
    render(<ErrorScreen error="Boom" onRetry={vi.fn()} headingLevel="h1" />);

    expect(
      screen.getByRole("heading", { level: 1, name: "Something went wrong" }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("heading", { level: 2 })).not.toBeInTheDocument();
  });

  it("uses retryLabel when provided", () => {
    render(<ErrorScreen error="Boom" onRetry={vi.fn()} retryLabel="Reload page" />);

    expect(screen.getByRole("button", { name: "Reload page" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Try Again" })).not.toBeInTheDocument();
  });

  it("honors a custom title and renders the alert icon decoratively", () => {
    const { container } = render(
      <ErrorScreen error="Boom" onRetry={vi.fn()} title="Failed to load" />,
    );

    expect(screen.getByRole("heading", { level: 2, name: "Failed to load" })).toBeInTheDocument();
    const icon = container.querySelector("svg");
    expect(icon).toBeInTheDocument();
    expect(icon).toHaveAttribute("aria-hidden", "true");
  });
});
