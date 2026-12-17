/**
 * @file AppErrorBoundary.test.tsx
 * @description Tests for the root error boundary (Epic 33 / Story 33-6):
 * children passthrough, full-page fallback composition (main → h1 → alert
 * message → Reload page), consent-gated `react-boundary` capture, and reload.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { ROUTE_PATTERNS } from "@mandarin/shared-constants";
import { apiClient } from "shared/api";
import { AppErrorBoundary } from "../AppErrorBoundary";
import { __resetClientErrorCaptureState } from "../clientErrorCapture";
import { ERROR_CAPTURE_CONSENT_STORAGE_KEY } from "../errorCaptureConsent";

function ThrowingChild(): never {
  throw new Error("render exploded");
}

describe("AppErrorBoundary (Story 33-6)", () => {
  let postSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    localStorage.clear();
    __resetClientErrorCaptureState();
    postSpy = vi.spyOn(apiClient, "post").mockResolvedValue({ data: {} } as never);
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("renders its children when nothing throws", () => {
    render(
      <AppErrorBoundary>
        <p>healthy content</p>
      </AppErrorBoundary>,
    );

    expect(screen.getByText("healthy content")).toBeInTheDocument();
  });

  it("renders the full-page fallback on a render error", () => {
    render(
      <AppErrorBoundary>
        <ThrowingChild />
      </AppErrorBoundary>,
    );

    expect(screen.getByRole("main")).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 1, name: "Something went wrong" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Something went wrong while showing this page. Reloading usually fixes it.",
    );
    expect(screen.getByRole("button", { name: "Reload page" })).toBeInTheDocument();
    expect(screen.queryByText("healthy content")).not.toBeInTheDocument();
  });

  it("does not capture when consent is absent", () => {
    render(
      <AppErrorBoundary>
        <ThrowingChild />
      </AppErrorBoundary>,
    );

    expect(postSpy).not.toHaveBeenCalled();
  });

  it("captures a react-boundary error when consent is granted", async () => {
    localStorage.setItem(ERROR_CAPTURE_CONSENT_STORAGE_KEY, "granted");

    render(
      <AppErrorBoundary>
        <ThrowingChild />
      </AppErrorBoundary>,
    );

    await waitFor(() => expect(postSpy).toHaveBeenCalledTimes(1));
    const [url, payload, config] = postSpy.mock.calls[0] as [
      string,
      Record<string, string>,
      { _skipRetry?: boolean; headers?: Record<string, string> },
    ];

    expect(url).toBe(ROUTE_PATTERNS.clientErrors);
    expect(payload).toMatchObject({
      name: "Error",
      message: "render exploded",
      source: "react-boundary",
    });
    expect(payload.route).toMatch(/^\//);
    expect(payload.requestId).toMatch(/^[A-Za-z0-9._-]{8,64}$/);
    expect(config._skipRetry).toBe(true);
    expect(config.headers?.["X-Request-Id"]).toBe(payload.requestId);
  });

  it("reloads the page when the retry button is clicked", () => {
    const reload = vi.fn();
    vi.stubGlobal("location", { reload });

    render(
      <AppErrorBoundary>
        <ThrowingChild />
      </AppErrorBoundary>,
    );

    fireEvent.click(screen.getByRole("button", { name: "Reload page" }));

    expect(reload).toHaveBeenCalledTimes(1);
  });
});
