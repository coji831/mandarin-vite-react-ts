/**
 * Tests for axiosClient
 * Comprehensive coverage: config, error handling, request transformation
 *
 * Story 14.2a: Industry-standard test coverage using axios-mock-adapter
 * Story 33-6: X-Request-Id propagation + NormalizedError.requestId
 */

import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import axios from "axios";
import MockAdapter from "axios-mock-adapter";
import { apiClient, generateRequestId } from "../axiosClient";
import { API_CONFIG } from "shared/config";
import type { NormalizedError } from "@mandarin/shared-types";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

describe("axiosClient", () => {
  let mock: MockAdapter;

  beforeEach(() => {
    mock = new MockAdapter(apiClient);
    // The token refresh uses the plain axios instance; without this it leaves the test.
    new MockAdapter(axios).onPost().networkError();
    // Clear console.error spy between tests
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    mock.restore();
    vi.restoreAllMocks();
  });

  describe("Configuration", () => {
    it("should be configured with correct baseURL", () => {
      expect(apiClient.defaults.baseURL).toBe(API_CONFIG.baseURL);
    });

    it("should be configured with correct timeout", () => {
      expect(apiClient.defaults.timeout).toBe(API_CONFIG.timeout);
    });

    it("should be configured with withCredentials from API_CONFIG", () => {
      expect(apiClient.defaults.withCredentials).toBe(API_CONFIG.withCredentials);
    });

    it("should have Content-Type header set to application/json", () => {
      expect(apiClient.defaults.headers["Content-Type"]).toBe("application/json");
    });
  });

  describe("Request Transformation", () => {
    it("should automatically add Content-Type header to requests", async () => {
      mock.onPost("/test").reply((config) => {
        expect(config.headers!["Content-Type"]).toBe("application/json");
        return [200, { success: true, data: {} }];
      });

      await apiClient.post("/test", { data: "test" });
    });

    it("should send JSON body correctly", async () => {
      const testData = { name: "Alice", age: 30 };

      mock.onPost("/test").reply((config) => {
        expect(JSON.parse(config.data)).toEqual(testData);
        return [200, { success: true, data: {} }];
      });

      await apiClient.post("/test", testData);
    });

    it("should include credentials in requests when withCredentials is true", async () => {
      if (API_CONFIG.withCredentials) {
        mock.onGet("/test").reply((config) => {
          expect(config.withCredentials).toBe(true);
          return [200, { success: true, data: {} }];
        });

        await apiClient.get("/test");
      } else {
        // If withCredentials is false (untrusted domain), verify it's false
        expect(apiClient.defaults.withCredentials).toBe(false);
      }
    });
  });

  describe("Error Handling - Network Errors", () => {
    it("should normalize timeout errors", async () => {
      mock.onGet("/slow").timeout();

      try {
        // `_skipRetry` because this asserts NORMALIZATION: reaching the error through the real
        // 1s/2s/4s backoff cost 7 s (measured) for an assertion about the error's shape. The
        // chain itself is asserted in "Network Retry Logic" below.
        await apiClient.get("/slow", { _skipRetry: true });
        expect.fail("Should have thrown error");
      } catch (error) {
        const normalized = error as NormalizedError;
        expect(normalized.code).toBe("ECONNABORTED");
        expect(normalized.message).toContain("timeout");
        expect(normalized.originalError).toBeDefined();
      }
    });

    it("should normalize network errors", async () => {
      mock.onGet("/network-error").networkError();

      try {
        await apiClient.get("/network-error");
        expect.fail("Should have thrown error");
      } catch (error) {
        const normalized = error as NormalizedError;
        expect(normalized.code).toBe("ERR_NETWORK");
        expect(normalized.message).toBeTruthy();
        expect(normalized.originalError).toBeDefined();
      }
    });
  });

  describe("Error Handling - HTTP Errors", () => {
    it("should normalize 500 server errors", async () => {
      mock.onGet("/server-error").reply(500, {
        message: "Internal server error",
      });

      try {
        await apiClient.get("/server-error");
        expect.fail("Should have thrown error");
      } catch (error) {
        const normalized = error as NormalizedError;
        expect(normalized.status).toBe(500);
        expect(normalized.message).toBe("Internal server error");
        expect(normalized.originalError).toBeDefined();
      }
    });

    it("should normalize 404 not found errors", async () => {
      mock.onGet("/not-found").reply(404, {
        message: "Resource not found",
      });

      try {
        await apiClient.get("/not-found");
        expect.fail("Should have thrown error");
      } catch (error) {
        const normalized = error as NormalizedError;
        expect(normalized.status).toBe(404);
        expect(normalized.message).toBe("Resource not found");
      }
    });

    it("should use fallback message if response has no message", async () => {
      mock.onGet("/error-no-message").reply(400, {});

      try {
        await apiClient.get("/error-no-message");
        expect.fail("Should have thrown error");
      } catch (error) {
        const normalized = error as NormalizedError;
        expect(normalized.status).toBe(400);
        expect(normalized.message).toBe("An unexpected error occurred");
      }
    });

    it("should not log to console (errors are normalized, not logged)", async () => {
      const consoleErrorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
      mock.onGet("/error").reply(500, { message: "Server error" });

      try {
        await apiClient.get("/error");
      } catch {
        // Expected — the interceptor rejects with a normalized error.
      }

      expect(consoleErrorSpy).not.toHaveBeenCalled();
    });
  });

  describe("Successful Requests", () => {
    it("should handle successful GET requests", async () => {
      mock.onGet("/success").reply(200, {
        success: true,
        data: { id: "123", name: "Test" },
      });

      const response = await apiClient.get("/success");

      expect(response.status).toBe(200);
      expect(response.data).toEqual({
        success: true,
        data: { id: "123", name: "Test" },
      });
    });

    it("should handle successful POST requests", async () => {
      mock.onPost("/create").reply(201, {
        success: true,
        data: { id: "456" },
      });

      const response = await apiClient.post("/create", { name: "New Item" });

      expect(response.status).toBe(201);
      expect(response.data.success).toBe(true);
    });
  });

  describe("Type Safety", () => {
    it("should support generic type parameters", async () => {
      interface TestData {
        id: string;
        value: number;
      }

      mock.onGet("/typed").reply(200, {
        success: true,
        data: { id: "789", value: 42 },
      });

      // TypeScript will enforce this at compile time
      const response = await apiClient.get<{ success: boolean; data: TestData }>("/typed");

      expect(response.data.data.id).toBe("789");
      expect(response.data.data.value).toBe(42);
    });
  });

  describe("Exports", () => {
    it("should export named apiClient", () => {
      expect(apiClient).toBeDefined();
      expect(typeof apiClient.get).toBe("function");
    });

    it("should export default export", async () => {
      const defaultImport = (await import("../axiosClient")).default;
      expect(defaultImport).toBe(apiClient);
    });
  });

  describe("Auth Interceptors (Story 14.3)", () => {
    beforeEach(() => {
      localStorage.clear();
      vi.clearAllMocks();
    });

    it("should add Authorization header when token exists", async () => {
      const validToken = createMockJWT({ exp: Date.now() / 1000 + 3600 }); // Valid 1h
      localStorage.setItem("accessToken", validToken);

      mock.onGet("/protected").reply((config) => {
        expect(config.headers!.Authorization).toBe(`Bearer ${validToken}`);
        return [200, { success: true, data: {} }];
      });

      await apiClient.get("/protected");
    });

    it("should make request without Authorization header when no token", async () => {
      mock.onGet("/public").reply((config) => {
        expect(config.headers!.Authorization).toBeUndefined();
        return [200, { success: true, data: {} }];
      });

      await apiClient.get("/public");
    });

    it("should handle 401 error and normalize message", async () => {
      localStorage.setItem("accessToken", "invalid-token");

      mock.onGet("/protected").reply(401, { message: "Token invalid" });
      mock.onPost("/api/v1/auth/refresh").reply(401, { message: "Refresh failed" });

      try {
        await apiClient.get("/protected");
        expect.fail("Should have thrown error");
      } catch (error) {
        const normalized = error as NormalizedError;
        expect(normalized.status).toBe(401);
        expect(normalized.message).toBe("Token invalid");
      }
    });
  });

  describe("Network Retry Logic (Story 14.3)", () => {
    // These two assert the NORMALIZED error, not the retry chain — and reaching that error
    // through the real 1s/2s/4s backoff cost 7 s each (measured: 14 s of the file's 14 s).
    // `_skipRetry` is the documented fail-fast path (same as radicalsService.test.ts); the
    // chain itself is asserted by the test below, on fake timers.
    it("should handle network errors gracefully", async () => {
      mock.onGet("/network-fail").networkError();

      try {
        await apiClient.get("/network-fail", { _skipRetry: true });
        expect.fail("Should have thrown error");
      } catch (error) {
        const normalized = error as NormalizedError;
        expect(normalized.code).toBe("ERR_NETWORK");
        expect(normalized.message).toBeTruthy();
      }
    });

    it("should normalize timeout errors with proper code", async () => {
      mock.onGet("/timeout").timeout();

      try {
        await apiClient.get("/timeout", { _skipRetry: true });
        expect.fail("Should have thrown error");
      } catch (error) {
        const normalized = error as NormalizedError;
        expect(normalized.code).toBe("ECONNABORTED");
        expect(normalized.message).toContain("timeout");
      }
    });

    it("retries a network error three times at 1s/2s/4s, then gives up", async () => {
      // The one place the backoff chain is asserted, and it costs a deliberate 7 s: the chain
      // cannot be observed without letting it run. Fake timers do not drive this path (the mock
      // adapter's attempt is itself timer-scheduled), which is why every OTHER retry test uses
      // `_skipRetry` and stays instant.
      //
      // `.timeout()` rather than `.networkError()`: the adapter's synthesized network error
      // carries no `config`, so the interceptor has no request to retry and the chain never
      // starts. A timeout is the path that actually exercises it.
      mock.onGet("/always-down").timeout();

      const started = Date.now();
      await apiClient.get("/always-down").catch(() => undefined);
      const elapsed = Date.now() - started;

      // Original attempt + 3 retries, and never a 5th: that is the cap in the interceptor.
      expect(mock.history.get).toHaveLength(4);
      // The interceptor increments `_retryCount` on the request config it holds, so history
      // reports the value at observation time: retries 1, 2, 3 and then the capped 3 again.
      // Cast because the adapter types its history as plain `AxiosRequestConfig`, and the
      // augmentation that adds `_retryCount` lives on the client, not the adapter.
      const counts = mock.history.get.map((r) => (r as { _retryCount?: number })._retryCount);
      expect(counts).toEqual([1, 2, 3, 3]);
      // 1 + 2 + 4 s of backoff, with no extra delay appended.
      expect(elapsed).toBeGreaterThanOrEqual(7000);
      expect(elapsed).toBeLessThan(9000);
    });
  });

  describe("Network Retry Opt-Out (_skipRetry)", () => {
    it("should NOT retry network errors when _skipRetry is set (fail-fast)", async () => {
      mock.onGet("/no-retry").networkError();

      try {
        await apiClient.get("/no-retry", { _skipRetry: true });
        expect.fail("Should have thrown error");
      } catch (error) {
        const normalized = error as NormalizedError;
        expect(normalized.code).toBe("ERR_NETWORK");
      }

      // Exactly one attempt — no exponential-backoff retry chain
      const attempts = mock.history.get.filter((c) => c.url === "/no-retry").length;
      expect(attempts).toBe(1);
    });
  });

  describe("Request ID Propagation (Story 33-6)", () => {
    it("sends a generated X-Request-Id header (UUID) on every request", async () => {
      let sent: string | undefined;
      mock.onGet("/rid").reply((config) => {
        sent = String(config.headers?.["X-Request-Id"] ?? "");
        return [200, { success: true }];
      });

      await apiClient.get("/rid");

      expect(sent).toMatch(UUID_RE);
    });

    it("preserves a caller-supplied X-Request-Id header", async () => {
      let sent: string | undefined;
      mock.onGet("/rid-custom").reply((config) => {
        sent = String(config.headers?.["X-Request-Id"] ?? "");
        return [200, { success: true }];
      });

      await apiClient.get("/rid-custom", {
        headers: { "X-Request-Id": "caller-supplied-id-123" },
      });

      expect(sent).toBe("caller-supplied-id-123");
    });

    it("attaches the response x-request-id to the normalized error", async () => {
      mock
        .onGet("/rid-error")
        .reply(500, { message: "Server error" }, { "x-request-id": "server-request-id-123" });

      try {
        await apiClient.get("/rid-error");
        expect.fail("Should have thrown error");
      } catch (error) {
        const normalized = error as NormalizedError;
        expect(normalized.requestId).toBe("server-request-id-123");
      }
    });

    it("falls back to the sent X-Request-Id when the response does not echo one", async () => {
      let sent: string | undefined;
      mock.onGet("/rid-error-fallback").reply((config) => {
        sent = String(config.headers?.["X-Request-Id"] ?? "");
        return [500, { message: "Server error" }];
      });

      try {
        await apiClient.get("/rid-error-fallback");
        expect.fail("Should have thrown error");
      } catch (error) {
        const normalized = error as NormalizedError;
        expect(normalized.requestId).toBe(sent);
        expect(normalized.requestId).toMatch(UUID_RE);
      }
    });

    it("generateRequestId falls back safely when crypto.randomUUID is unavailable", () => {
      vi.stubGlobal("crypto", {});
      try {
        const id = generateRequestId();
        expect(id).toMatch(/^[A-Za-z0-9._-]{8,64}$/);
      } finally {
        vi.unstubAllGlobals();
      }
    });
  });
});

// Helper: Create mock JWT
function createMockJWT(payload: { exp: number }): string {
  const header = btoa(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const body = btoa(JSON.stringify(payload));
  const signature = "mock-signature";
  return `${header}.${body}.${signature}`;
}
