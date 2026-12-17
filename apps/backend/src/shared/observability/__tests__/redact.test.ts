/**
 * Unit tests for the log-context redactor (Epic 33 / Story 33-1, D5):
 * sensitive-key masking, depth bound, cycle safety and string capping.
 */
import { describe, expect, it } from "vitest";
import { MAX_REDACT_DEPTH, MAX_STRING_LENGTH, REDACTED, redact } from "../redact.js";

describe("redact — sensitive keys", () => {
  it("redacts every sensitive key case-insensitively", () => {
    const input = {
      authorization: "Bearer abc",
      Cookie: "sid=1",
      "set-cookie": "sid=1",
      password: "hunter2",
      accessToken: "tok",
      clientSecret: "shh",
      userEmail: "learner@example.com",
      jwt: "a.b.c",
      apiKey: "k1",
      api_key: "k2",
      "api-key": "k3",
      credentials: { raw: "x" },
    };

    expect(redact(input)).toEqual({
      authorization: REDACTED,
      Cookie: REDACTED,
      "set-cookie": REDACTED,
      password: REDACTED,
      accessToken: REDACTED,
      clientSecret: REDACTED,
      userEmail: REDACTED,
      jwt: REDACTED,
      apiKey: REDACTED,
      api_key: REDACTED,
      "api-key": REDACTED,
      credentials: REDACTED,
    });
  });

  it("redacts nested keys inside objects and arrays while keeping safe fields", () => {
    const input = {
      userId: "u-1",
      nested: {
        name: "Bo",
        email: "bo@example.com",
        items: [{ token: "secret-token", label: "ok" }],
      },
    };

    expect(redact(input)).toEqual({
      userId: "u-1",
      nested: {
        name: "Bo",
        email: REDACTED,
        items: [{ token: REDACTED, label: "ok" }],
      },
    });
  });

  it("does not mutate the input object", () => {
    const input = { email: "a@b.com", nested: { token: "t" } };
    const snapshot = structuredClone(input);

    redact(input);

    expect(input).toEqual(snapshot);
  });
});

describe("redact — bounds and safety", () => {
  it("caps strings at 500 characters", () => {
    const long = "x".repeat(MAX_STRING_LENGTH + 250);
    const result = redact({ long, nested: [long] }) as {
      long: string;
      nested: string[];
    };

    expect(result.long).toHaveLength(MAX_STRING_LENGTH);
    expect(result.nested[0]).toHaveLength(MAX_STRING_LENGTH);
  });

  it("stops walking at max depth and replaces deeper values", () => {
    let deep: Record<string, unknown> = { leaf: "ok" };
    for (let i = 0; i < MAX_REDACT_DEPTH + 3; i++) {
      deep = { next: deep };
    }

    const result = JSON.stringify(redact(deep));

    expect(result).toContain("[MaxDepth]");
    // The untouched depth-0 wrapper is still walked.
    expect(result).not.toContain("leaf");
  });

  it("handles circular references without throwing", () => {
    const node: Record<string, unknown> = { name: "root" };
    node.self = node;

    const result = redact(node) as { name: string; self: string };

    expect(result.name).toBe("root");
    expect(result.self).toBe("[Circular]");
  });

  it("preserves shared non-cyclic references as copies (not [Circular])", () => {
    const shared = { label: "shared" };
    const result = redact({ a: shared, b: shared }) as {
      a: { label: string };
      b: { label: string };
    };

    expect(result.a).toEqual({ label: "shared" });
    expect(result.b).toEqual({ label: "shared" });
  });

  it("serializes Error values as { name, message, stack }", () => {
    const error = new Error("boom");
    const result = redact({ error }) as {
      error: { name: string; message: string; stack: string };
    };

    expect(result.error.name).toBe("Error");
    expect(result.error.message).toBe("boom");
    expect(result.error.stack).toContain("Error: boom");
    expect(result.error.stack.endsWith("\n")).toBe(false);
  });

  it("converts bigint, Date, function and undefined values to JSON-safe values", () => {
    const result = redact({
      big: 10n,
      date: new Date("2026-12-17T12:00:00.000Z"),
      fn: () => undefined,
      undef: undefined,
      nil: null,
    }) as Record<string, unknown>;

    expect(result.big).toBe("10");
    expect(result.date).toBe("2026-12-17T12:00:00.000Z");
    expect(result.fn).toBe("[Function]");
    expect(result.undef).toBeUndefined();
    expect(result.nil).toBeNull();
  });

  it("passes primitives through unchanged under the string cap", () => {
    expect(redact("hello")).toBe("hello");
    expect(redact(42)).toBe(42);
    expect(redact(true)).toBe(true);
    expect(redact(null)).toBeNull();
  });
});
