/**
 * @file apps/backend/tests/support/gemini-client-stub.ts
 * @description Epic 48 / Story 48-2 test support: a stand-in for the `GeminiClient` provider so the
 *   route-matrix suites never reach the Gemini endpoint. The provider is overridden at boot through
 *   `Test.createTestingModule(...).overrideProvider(GeminiClient)`. Every method records its call and
 *   throws, so a call that reaches the stub fails the request and the suite's zero-call assertion.
 *
 *   The boot path that would otherwise call Gemini is `GeminiHealthMonitor.onApplicationBootstrap`
 *   -> `GeminiService.healthCheck`. `GeminiService.healthCheck` returns `false` without calling the
 *   client when `HEALTH_PROBE_EXTERNAL_ENABLED=false`; the matrix suites set that variable before boot.
 *   No production code is changed for the stub.
 */

import { vi } from "vitest";

/** Message the stub throws. Carries the `Failed to {action} {resource}` form the backend uses. */
export const GEMINI_STUB_REFUSAL =
  "Failed to call Gemini: the route-matrix test stub refuses calls";

export interface GeminiClientStub {
  generateContent: ReturnType<typeof vi.fn>;
  generateText: ReturnType<typeof vi.fn>;
  healthCheck: ReturnType<typeof vi.fn>;
  /** Total calls across every stubbed method. Zero means no call reached the Gemini endpoint. */
  callCount(): number;
}

export function createGeminiClientStub(): GeminiClientStub {
  const refuse = () =>
    vi.fn(async () => {
      throw new Error(GEMINI_STUB_REFUSAL);
    });
  const generateContent = refuse();
  const generateText = refuse();
  const healthCheck = refuse();
  return {
    generateContent,
    generateText,
    healthCheck,
    callCount: () =>
      generateContent.mock.calls.length +
      generateText.mock.calls.length +
      healthCheck.mock.calls.length,
  };
}
