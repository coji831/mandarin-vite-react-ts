/**
 * @file apps/backend/src/modules/activity/__tests__/activity-event-pii.test.ts
 * @description Recursive no-PII key tests for Epic 32 / Story 32-3: the
 *   `findPiiKeys` walker (objects and arrays at any depth, normalized keys),
 *   the `PII_KEY_DENYLIST` contents, allowed `sessionId`/`itemId` keys and the
 *   `parseActivityEvent` integration.
 */
import { describe, it, expect } from "vitest";
import {
  findPiiKeys,
  isPiiKey,
  normalizeActivityEventKey,
  parseActivityEvent,
  PII_KEY_DENYLIST,
} from "../schemas/activity-event.schema.js";

describe("ActivityEvent recursive no-PII rule (Story 32-3)", () => {
  it("PII_KEY_DENYLIST covers the contract denylist tokens (normalized)", () => {
    expect([...PII_KEY_DENYLIST]).toEqual([
      "email",
      "password",
      "passwordhash",
      "displayname",
      "name",
      "phone",
      "phonenumber",
      "audio",
      "audiobuffer",
      "f0",
      "transcript",
      "text",
      "message",
      "content",
      "prompt",
      "response",
      "token",
      "ip",
      "ipaddress",
      "useragent",
      "cookie",
    ]);
    for (const key of PII_KEY_DENYLIST) {
      expect(normalizeActivityEventKey(key), `denylist token ${key} is normalized`).toBe(key);
    }
  });

  it("normalizes keys by lowercasing and stripping _, - and whitespace", () => {
    expect(normalizeActivityEventKey("User_Email")).toBe("useremail");
    expect(normalizeActivityEventKey("pass-word")).toBe("password");
    expect(normalizeActivityEventKey("Pass Word")).toBe("password");
    expect(normalizeActivityEventKey("sessionId")).toBe("sessionid");
    expect(normalizeActivityEventKey("itemId")).toBe("itemid");
  });

  it("isPiiKey accepts exact and normalized variant matches without false positives", () => {
    expect(isPiiKey("email")).toBe(true);
    expect(isPiiKey("user_email")).toBe(true);
    expect(isPiiKey("pass-word")).toBe(true);
    expect(isPiiKey("response")).toBe(true);

    expect(isPiiKey("responseMs")).toBe(false);
    expect(isPiiKey("sessionId")).toBe(false);
    expect(isPiiKey("itemId")).toBe(false);
    expect(isPiiKey("experimentId")).toBe(false);
    expect(isPiiKey("variant")).toBe(false);
  });

  it("detects every denylisted token at the top level", () => {
    for (const token of PII_KEY_DENYLIST) {
      expect(findPiiKeys({ [token]: "x" }), `top-level ${token}`).toEqual([token]);
    }
  });

  it("detects PII keys in nested objects at any depth", () => {
    expect(
      findPiiKeys({
        payload: {
          meta: {
            user_email: "learner@example.com",
          },
        },
      }),
    ).toEqual(["payload.meta.user_email"]);

    expect(findPiiKeys({ a: { b: { c: { d: { audioBuffer: "..." } } } } })).toEqual([
      "a.b.c.d.audioBuffer",
    ]);
  });

  it("detects PII keys inside arrays (including arrays of objects and nested arrays)", () => {
    expect(
      findPiiKeys({
        payload: {
          items: [{ sessionId: "s-1" }, { nested: [{ transcript: "你好" }] }],
        },
      }),
    ).toEqual(["payload.items.1.nested.0.transcript"]);

    expect(findPiiKeys([{ f0: [120, 130] }, ["ok", { phone: "555" }]])).toEqual([
      "0.f0",
      "1.1.phone",
    ]);
  });

  it("detects normalized key variants (user_email, pass-word, camelCase, spaced)", () => {
    const variants: Record<string, string> = {
      user_email: "user_email",
      "pass-word": "pass-word",
      "Pass Word": "Pass Word",
      PASSWORD_HASH: "PASSWORD_HASH",
      "display-name": "display-name",
      UserAgent: "UserAgent",
      ipAddress: "ipAddress",
      phoneNumber: "phoneNumber",
      "audio-buffer": "audio-buffer",
      F0: "F0",
    };

    const result = findPiiKeys(variants);
    expect(result.sort()).toEqual(Object.values(variants).sort());
  });

  it("allows sessionId, itemId and other non-PII payload keys", () => {
    expect(
      findPiiKeys({
        sessionId: "session-1",
        itemId: "word-1",
        experimentId: "exp-1",
        variant: "variant-a",
        responseMs: 1200,
        nested: { sessionId: "session-2", itemId: "item-2" },
      }),
    ).toEqual([]);
  });

  it("returns an empty array for primitives, null and cyclic objects", () => {
    expect(findPiiKeys(null)).toEqual([]);
    expect(findPiiKeys(undefined)).toEqual([]);
    expect(findPiiKeys("email")).toEqual([]);
    expect(findPiiKeys(42)).toEqual([]);
    expect(findPiiKeys(["email", "password"])).toEqual([]);

    const cyclic: Record<string, unknown> = { sessionId: "s-1" };
    cyclic.self = cyclic;
    expect(findPiiKeys(cyclic)).toEqual([]);
  });

  it("parseActivityEvent rejects nested object/array PII keys with a PII issue path", () => {
    const nestedObject = parseActivityEvent({
      type: "account_registered",
      payload: { meta: { user_email: "learner@example.com" } },
    });
    expect(nestedObject.success).toBe(false);
    if (!nestedObject.success) {
      expect(nestedObject.error.issues[0].path).toEqual(["payload", "meta", "user_email"]);
      expect(nestedObject.error.issues[0].message).toContain("PII key");
    }

    const nestedArray = parseActivityEvent({
      type: "account_registered",
      payload: { items: [{ sessionId: "s-1" }, { "pass-word": "hunter2" }] },
    });
    expect(nestedArray.success).toBe(false);
    if (!nestedArray.success) {
      expect(nestedArray.error.issues[0].path).toEqual(["payload", "items", 1, "pass-word"]);
    }
  });

  it("parseActivityEvent still accepts valid events carrying sessionId/itemId-style keys", () => {
    expect(
      parseActivityEvent({
        type: "review_rating",
        payload: {
          itemType: "vocab",
          itemId: "word-1",
          rating: "good",
          source: "srs",
          responseMs: 0,
        },
      }).success,
    ).toBe(true);
    expect(
      parseActivityEvent({ type: "account_registered", payload: { experimentId: "exp-1" } })
        .success,
    ).toBe(true);
  });
});
