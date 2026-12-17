/**
 * @file shared/errors/clientErrorCapture.ts
 * @description Consent-gated, PII-safe client error capture (Epic 33 / Story
 * 33-6; architect D16/D17, UIUX D-4).
 *
 * Strict payload — nothing else leaves the browser:
 *   { name (≤100), message (≤200, scrubbed), route (pathname only, ≤120),
 *     source: "error" | "unhandledrejection" | "react-boundary", requestId }
 * No stack, no user id, no email, no free text, no cookies, no DOM.
 *
 * Guards:
 * - Consent is checked at event time (no pre-consent buffer/queue).
 * - Identical `name + message` is deduped within 60 s.
 * - At most 5 captures per session (in-memory; resets on reload).
 * - Transport is fire-and-forget (`_skipRetry`, failures swallowed) so a
 *   failing capture can never start an unhandled-rejection loop.
 *
 * The endpoint (`ROUTE_PATTERNS.clientErrors`, `POST /api/v1/client-errors`)
 * lands in Story 33-8; the route constant was declared in 33-1.
 */
import { ROUTE_PATTERNS } from "@mandarin/shared-constants";
import { apiClient, generateRequestId } from "shared/api";
import { getConsentStatus } from "./errorCaptureConsent";

/** Where the uncaught error came from. */
export type ClientErrorSource = "error" | "unhandledrejection" | "react-boundary";

/** Strict wire payload accepted by `POST /api/v1/client-errors`. */
export type ClientErrorPayload = {
  name: string;
  message: string;
  route: string;
  source: ClientErrorSource;
  requestId: string;
};

const NAME_MAX_LENGTH = 100;
const MESSAGE_MAX_LENGTH = 200;
const ROUTE_MAX_LENGTH = 120;
const DEDUPE_WINDOW_MS = 60_000;
const SESSION_CAP = 5;

/** Captures sent this session (page lifetime); the cap keeps failures bounded. */
let sessionCount = 0;
/** Dedupe ledger: `name\0message` → timestamp of the last capture. */
const lastCapturedAt = new Map<string, number>();

/** Replace C0/C1 control characters (incl. newlines/tabs/DEL) with spaces. */
function stripControlChars(value: string): string {
  let out = "";
  for (const char of value) {
    const code = char.codePointAt(0) ?? 0;
    const isControl = code <= 0x1f || (code >= 0x7f && code <= 0x9f);
    out += isControl ? " " : char;
  }
  return out;
}

/**
 * Strip control characters, URLs and email addresses, collapse whitespace,
 * and truncate to the field's bound.
 */
function scrubText(value: string, maxLength: number): string {
  return stripControlChars(value)
    .replace(/\bhttps?:\/\/\S+/gi, " ")
    .replace(/\bwww\.\S+/gi, " ")
    .replace(/\b[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}\b/gi, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, maxLength);
}

/** Extract the name/message pair from any thrown value without serialising it. */
function toErrorParts(error: unknown): { name: string; message: string } {
  if (error instanceof Error) {
    return { name: error.name || "Error", message: error.message || error.name || "Error" };
  }
  if (typeof error === "string") {
    return { name: "Error", message: error };
  }
  if (error && typeof error === "object") {
    const maybe = error as { name?: unknown; message?: unknown };
    if (typeof maybe.message === "string") {
      return {
        name: typeof maybe.name === "string" ? maybe.name : "Error",
        message: maybe.message || "Error",
      };
    }
  }
  return { name: "Error", message: "Unknown error" };
}

/** Current route pathname only — never query or hash. */
function currentRoute(): string {
  try {
    if (typeof window === "undefined") return "/";
    const pathname = window.location?.pathname ?? "";
    const route = scrubText(pathname, ROUTE_MAX_LENGTH);
    return route || "/";
  } catch {
    return "/";
  }
}

/**
 * Capture one uncaught client error. No-op unless consent is `"granted"` at
 * event time; deduped, capped, and fire-and-forget. Never throws.
 */
export function captureClientError(error: unknown, source: ClientErrorSource): void {
  try {
    if (getConsentStatus() !== "granted") return;

    const parts = toErrorParts(error);
    const name = scrubText(parts.name, NAME_MAX_LENGTH) || "Error";
    const message = scrubText(parts.message, MESSAGE_MAX_LENGTH) || "Error";

    const now = Date.now();
    const dedupeKey = `${name}\u0000${message}`;
    const last = lastCapturedAt.get(dedupeKey);
    if (last !== undefined && now - last < DEDUPE_WINDOW_MS) return;
    if (sessionCount >= SESSION_CAP) return;

    const payload: ClientErrorPayload = {
      name,
      message,
      route: currentRoute(),
      source,
      requestId: generateRequestId(),
    };

    sessionCount += 1;
    lastCapturedAt.set(dedupeKey, now);

    void apiClient
      .post(ROUTE_PATTERNS.clientErrors, payload, {
        _skipRetry: true,
        headers: { "X-Request-Id": payload.requestId },
      })
      .catch(() => undefined);
  } catch {
    // Capture is best-effort — never throw into the global handler or boundary.
  }
}

/**
 * TEST-ONLY: clear the in-memory dedupe ledger and session cap so tests can
 * re-drive capture. Not used in production code paths.
 */
export function __resetClientErrorCaptureState(): void {
  sessionCount = 0;
  lastCapturedAt.clear();
}
