/**
 * Unit tests for the AsyncLocalStorage request context (Epic 33 / Story 33-1, D4).
 */
import { describe, expect, it } from "vitest";
import { currentRequestId, requestContext, runWithRequestId } from "../request-context.js";

describe("request-context (AsyncLocalStorage)", () => {
  it("currentRequestId() is undefined outside a request context", () => {
    expect(currentRequestId()).toBeUndefined();
    expect(requestContext.getStore()).toBeUndefined();
  });

  it("runWithRequestId returns the callback result and binds requestId", () => {
    const result = runWithRequestId("req-12345678", () => {
      expect(currentRequestId()).toBe("req-12345678");
      expect(requestContext.getStore()).toEqual({
        requestId: "req-12345678",
        chargeKey: expect.any(String),
      });
      return "ok";
    });

    expect(result).toBe("ok");
    expect(currentRequestId()).toBeUndefined();
  });

  it("propagates through promises and timers created inside the context", async () => {
    const seen = await runWithRequestId("req-async-1234", async () => {
      await Promise.resolve();
      const afterMicrotask = currentRequestId();
      const afterTimer = await new Promise<string | undefined>((resolve) => {
        setTimeout(() => resolve(currentRequestId()), 0);
      });
      return { afterMicrotask, afterTimer };
    });

    expect(seen).toEqual({
      afterMicrotask: "req-async-1234",
      afterTimer: "req-async-1234",
    });
    expect(currentRequestId()).toBeUndefined();
  });

  it("nested runs override and then restore the outer requestId", () => {
    runWithRequestId("req-outer-1234", () => {
      expect(currentRequestId()).toBe("req-outer-1234");
      runWithRequestId("req-inner-1234", () => {
        expect(currentRequestId()).toBe("req-inner-1234");
      });
      expect(currentRequestId()).toBe("req-outer-1234");
    });
  });
});
