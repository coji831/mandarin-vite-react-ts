/**
 * @file apps/backend/src/modules/ai/guest/guest-identity.ts
 * @description Server-derived guest identity hash (Epic 34 / Story 34-5).
 *   `guestKey = sha256(deviceUserId + "|" + ip + "|" + fingerprint).slice(0, 16)`
 *   from `X-Device-Id`, `req.ip` and `X-Client-Fingerprint`; a missing part
 *   becomes `"na"`. The raw device id / fingerprint is never logged; only this
 *   opaque 16-hex hash leaves the function.
 */

import crypto from "node:crypto";

export const AI_GUEST_DEVICE_HEADER = "X-Device-Id";
export const AI_GUEST_FINGERPRINT_HEADER = "X-Client-Fingerprint";

export interface AIGuestIdentityRequest {
  ip?: string | null;
  headers?: Record<string, string | string[] | undefined>;
  socket?: { remoteAddress?: string | null };
}

function headerValue(raw: string | string[] | undefined): string {
  const value = Array.isArray(raw) ? raw[0] : raw;
  if (typeof value !== "string") return "";
  return value.trim();
}

function firstNonEmpty(...values: Array<string | null | undefined>): string {
  for (const value of values) {
    if (typeof value === "string" && value.trim().length > 0) {
      return value.trim();
    }
  }
  return "na";
}

export function resolveAIGuestKey(req: AIGuestIdentityRequest): string {
  const headers = req.headers ?? {};
  const device = firstNonEmpty(
    headerValue(headers[AI_GUEST_DEVICE_HEADER]),
    headerValue(headers[AI_GUEST_DEVICE_HEADER.toLowerCase()]),
  );
  const fingerprint = firstNonEmpty(
    headerValue(headers[AI_GUEST_FINGERPRINT_HEADER]),
    headerValue(headers[AI_GUEST_FINGERPRINT_HEADER.toLowerCase()]),
  );
  const ip = firstNonEmpty(req.ip, req.socket?.remoteAddress);

  return crypto
    .createHash("sha256")
    .update(`${device}|${ip}|${fingerprint}`)
    .digest("hex")
    .slice(0, 16);
}
