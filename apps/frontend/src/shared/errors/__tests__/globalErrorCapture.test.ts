/**
 * @file globalErrorCapture.test.ts
 * @description Tests for the global uncaught-error listeners (Epic 33 / Story
 * 33-6): install-once StrictMode guard, `error` + `unhandledrejection` capture
 * under consent, no capture without consent, and handlers that never throw.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { apiClient } from "shared/api";
import { __resetClientErrorCaptureState } from "../clientErrorCapture";
import { ERROR_CAPTURE_CONSENT_STORAGE_KEY } from "../errorCaptureConsent";
import { __resetGlobalErrorCapture, installGlobalErrorCapture } from "../globalErrorCapture";

describe("globalErrorCapture (Story 33-6)", () => {
  let postSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    localStorage.clear();
    __resetClientErrorCaptureState();
    __resetGlobalErrorCapture();
    postSpy = vi.spyOn(apiClient, "post").mockResolvedValue({ data: {} } as never);
  });

  afterEach(() => {
    __resetGlobalErrorCapture();
    vi.restoreAllMocks();
  });

  it("installs the error and unhandledrejection listeners once", () => {
    const addSpy = vi.spyOn(window, "addEventListener");

    installGlobalErrorCapture();
    installGlobalErrorCapture();

    const errorCalls = addSpy.mock.calls.filter(([type]) => type === "error");
    const rejectionCalls = addSpy.mock.calls.filter(([type]) => type === "unhandledrejection");
    expect(errorCalls).toHaveLength(1);
    expect(rejectionCalls).toHaveLength(1);
  });

  it("captures window error events when consent is granted", () => {
    localStorage.setItem(ERROR_CAPTURE_CONSENT_STORAGE_KEY, "granted");
    installGlobalErrorCapture();

    window.dispatchEvent(
      new ErrorEvent("error", { error: new Error("window boom"), message: "window boom" }),
    );

    expect(postSpy).toHaveBeenCalledTimes(1);
    const [, payload] = postSpy.mock.calls[0] as [string, Record<string, string>];
    expect(payload).toMatchObject({
      name: "Error",
      message: "window boom",
      source: "error",
    });
  });

  it("captures unhandledrejection events when consent is granted", () => {
    localStorage.setItem(ERROR_CAPTURE_CONSENT_STORAGE_KEY, "granted");
    installGlobalErrorCapture();

    const event = new Event("unhandledrejection");
    Object.defineProperty(event, "reason", { value: new Error("rejected boom") });
    window.dispatchEvent(event);

    expect(postSpy).toHaveBeenCalledTimes(1);
    const [, payload] = postSpy.mock.calls[0] as [string, Record<string, string>];
    expect(payload).toMatchObject({
      name: "Error",
      message: "rejected boom",
      source: "unhandledrejection",
    });
  });

  it("does not capture when consent is absent", () => {
    installGlobalErrorCapture();

    window.dispatchEvent(new ErrorEvent("error", { error: new Error("no consent") }));

    expect(postSpy).not.toHaveBeenCalled();
  });

  it("never throws from a global handler, even when reading the event throws", () => {
    localStorage.setItem(ERROR_CAPTURE_CONSENT_STORAGE_KEY, "granted");
    installGlobalErrorCapture();

    const event = new Event("unhandledrejection");
    Object.defineProperty(event, "reason", {
      get() {
        throw new Error("hostile event");
      },
    });

    expect(() => window.dispatchEvent(event)).not.toThrow();
  });
});
