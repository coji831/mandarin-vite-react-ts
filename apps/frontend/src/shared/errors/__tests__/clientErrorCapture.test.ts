/**
 * @file clientErrorCapture.test.ts
 * @description Tests for the consent-gated, PII-safe client error capture
 * (Epic 33 / Story 33-6): strict payload, scrubbing/truncation, no-consent
 * no-op, no pre-consent buffer, 60 s dedupe, 5/session cap, swallowed failures.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { ROUTE_PATTERNS } from "@mandarin/shared-constants";
import { apiClient } from "shared/api";
import { __resetClientErrorCaptureState, captureClientError } from "../clientErrorCapture";
import { ERROR_CAPTURE_CONSENT_STORAGE_KEY } from "../errorCaptureConsent";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type PostCall = [
  string,
  Record<string, string>,
  { _skipRetry?: boolean; headers?: Record<string, string> },
];

describe("clientErrorCapture (Story 33-6)", () => {
  let postSpy: ReturnType<typeof vi.spyOn>;

  const grantConsent = () => localStorage.setItem(ERROR_CAPTURE_CONSENT_STORAGE_KEY, "granted");

  beforeEach(() => {
    localStorage.clear();
    __resetClientErrorCaptureState();
    window.history.replaceState({}, "", "/");
    postSpy = vi.spyOn(apiClient, "post").mockResolvedValue({ data: { accepted: true } } as never);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("does not send anything when consent is absent (default deny)", () => {
    captureClientError(new Error("boom"), "error");
    expect(postSpy).not.toHaveBeenCalled();
  });

  it("does not send anything when consent is denied", () => {
    localStorage.setItem(ERROR_CAPTURE_CONSENT_STORAGE_KEY, "denied");
    captureClientError(new Error("boom"), "error");
    expect(postSpy).not.toHaveBeenCalled();
  });

  it("does not buffer pre-consent errors", () => {
    captureClientError(new Error("before consent"), "error");
    grantConsent();

    expect(postSpy).not.toHaveBeenCalled();

    captureClientError(new Error("after consent"), "error");
    expect(postSpy).toHaveBeenCalledTimes(1);
    const [, payload] = postSpy.mock.calls[0] as PostCall;
    expect(payload.message).toBe("after consent");
  });

  it("posts the strict PII-safe payload with consent granted", () => {
    grantConsent();
    window.history.replaceState({}, "", "/learn/quiz?token=secret#section");

    captureClientError(
      new TypeError("Failed at https://example.com/user?id=1 for alice@example.com"),
      "error",
    );

    expect(postSpy).toHaveBeenCalledTimes(1);
    const [url, payload, config] = postSpy.mock.calls[0] as PostCall;

    expect(url).toBe(ROUTE_PATTERNS.clientErrors);
    expect(Object.keys(payload).sort()).toEqual([
      "message",
      "name",
      "requestId",
      "route",
      "source",
    ]);
    expect(payload.name).toBe("TypeError");
    expect(payload.message).toBe("Failed at for");
    expect(payload.route).toBe("/learn/quiz");
    expect(payload.source).toBe("error");
    expect(payload.requestId).toMatch(UUID_RE);
    expect(config).toEqual({
      _skipRetry: true,
      headers: { "X-Request-Id": payload.requestId },
    });

    const serialised = JSON.stringify(payload);
    expect(serialised).not.toContain("https://");
    expect(serialised).not.toContain("alice@example.com");
    expect(serialised).not.toContain("token=secret");
    expect(serialised).not.toContain("stack");
  });

  it("truncates name to 100 and message to 200 characters", () => {
    grantConsent();
    const error = new Error("m".repeat(300));
    error.name = "N".repeat(150);

    captureClientError(error, "error");

    const [, payload] = postSpy.mock.calls[0] as PostCall;
    expect(payload.name).toHaveLength(100);
    expect(payload.message).toHaveLength(200);
  });

  it("strips control characters and collapses whitespace from the message", () => {
    grantConsent();

    captureClientError(new Error("line1\nline2\t\u0000end"), "error");

    const [, payload] = postSpy.mock.calls[0] as PostCall;
    expect(payload.message).toBe("line1 line2 end");
  });

  it("captures non-Error values without serialising arbitrary objects", () => {
    grantConsent();

    captureClientError("plain rejection", "unhandledrejection");
    const [, stringPayload] = postSpy.mock.calls[0] as PostCall;
    expect(stringPayload).toMatchObject({
      name: "Error",
      message: "plain rejection",
      source: "unhandledrejection",
    });

    captureClientError({ user: "alice", token: "secret" }, "unhandledrejection");
    const [, objectPayload] = postSpy.mock.calls[1] as PostCall;
    expect(objectPayload.message).toBe("Unknown error");
    expect(JSON.stringify(objectPayload)).not.toContain("alice");
    expect(JSON.stringify(objectPayload)).not.toContain("secret");
  });

  it("dedupes identical name+message within 60 s", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-17T12:00:00Z"));
    grantConsent();

    captureClientError(new Error("same"), "error");
    captureClientError(new Error("same"), "unhandledrejection");
    expect(postSpy).toHaveBeenCalledTimes(1);

    vi.setSystemTime(new Date("2026-12-17T12:00:59Z"));
    captureClientError(new Error("same"), "error");
    expect(postSpy).toHaveBeenCalledTimes(1);

    vi.setSystemTime(new Date("2026-12-17T12:01:01Z"));
    captureClientError(new Error("same"), "error");
    expect(postSpy).toHaveBeenCalledTimes(2);
  });

  it("caps captures at 5 per session", () => {
    grantConsent();

    for (let i = 0; i < 7; i += 1) {
      captureClientError(new Error(`failure ${i}`), "error");
    }

    expect(postSpy).toHaveBeenCalledTimes(5);
  });

  it("swallows rejected and synchronous transport failures", async () => {
    grantConsent();

    postSpy.mockRejectedValueOnce(new Error("offline"));
    expect(() => captureClientError(new Error("first"), "error")).not.toThrow();

    postSpy.mockImplementationOnce(() => {
      throw new Error("sync boom");
    });
    expect(() => captureClientError(new Error("second"), "error")).not.toThrow();

    // Flush the rejected-promise chain — handled by the internal `.catch`, so
    // no unhandled rejection escapes to the test runner.
    await Promise.resolve();
  });
});
