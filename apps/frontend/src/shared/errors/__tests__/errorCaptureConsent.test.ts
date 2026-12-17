/**
 * @file errorCaptureConsent.test.ts
 * @description Consent-gate tests for error capture (Epic 33 / Story 33-6):
 * versioned key, default-deny when absent/unrecognised, persisted choices, and
 * blocked-storage degradation.
 */
import { describe, it, expect, beforeEach, vi } from "vitest";
import {
  ERROR_CAPTURE_CONSENT_STORAGE_KEY,
  getConsentStatus,
  setConsentStatus,
} from "../errorCaptureConsent";

describe("errorCaptureConsent (Story 33-6)", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("uses the versioned consent key", () => {
    expect(ERROR_CAPTURE_CONSENT_STORAGE_KEY).toBe("mandarin:error-capture-consent:v1");
  });

  it("treats absent storage as undecided (default deny)", () => {
    expect(getConsentStatus()).toBe("undecided");
  });

  it("treats an unrecognised stored value as undecided", () => {
    localStorage.setItem(ERROR_CAPTURE_CONSENT_STORAGE_KEY, "maybe");
    expect(getConsentStatus()).toBe("undecided");
  });

  it("persists granted and denied choices and reports success", () => {
    expect(setConsentStatus("granted")).toBe(true);
    expect(localStorage.getItem(ERROR_CAPTURE_CONSENT_STORAGE_KEY)).toBe("granted");
    expect(getConsentStatus()).toBe("granted");

    expect(setConsentStatus("denied")).toBe(true);
    expect(localStorage.getItem(ERROR_CAPTURE_CONSENT_STORAGE_KEY)).toBe("denied");
    expect(getConsentStatus()).toBe("denied");
  });

  it("degrades to denied when storage read throws", () => {
    // jsdom's localStorage is a Proxy — patch the Storage prototype, not the instance.
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("storage blocked");
    });

    expect(getConsentStatus()).toBe("denied");
  });

  it("swallows storage write failures and reports failure (default-deny stands)", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("storage blocked");
    });

    expect(() => setConsentStatus("granted")).not.toThrow();
    expect(setConsentStatus("granted")).toBe(false);
    expect(getConsentStatus()).toBe("undecided");
  });

  it("reports failure when storage silently drops the write", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      // Blocked Storage can no-op instead of throwing — the read-back catches it.
    });

    expect(setConsentStatus("granted")).toBe(false);
    expect(getConsentStatus()).toBe("undecided");
  });
});
