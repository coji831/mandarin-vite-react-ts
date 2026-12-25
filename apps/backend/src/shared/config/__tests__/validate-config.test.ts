/**
 * `validateConfig` reports every problem at once, and never echoes a value.
 */
import { describe, it, expect, afterEach, vi } from "vitest";

const account = JSON.stringify({ client_email: "sa@example.com", private_key: "key" });

const VALID: Record<string, string> = {
  NODE_ENV: "production",
  DATABASE_URL: "postgresql://localhost:5432/test",
  JWT_ACCESS_SECRET: "first-secret",
  JWT_REFRESH_SECRET: "second-secret",
  GCS_BUCKET_NAME: "bucket",
  GCS_SERVICE_ACCOUNT_JSON: account,
  TTS_SERVICE_ACCOUNT_JSON: account,
  GEMINI_API_CREDENTIALS_RAW: account,
  APP_ORIGIN: "https://pinyin-pal.com",
  REDIS_URL: "rediss://default:test@localhost:6379",
};

async function validateWith(overrides: Record<string, string>) {
  vi.resetModules();
  for (const [name, value] of Object.entries({ ...VALID, ...overrides })) {
    vi.stubEnv(name, value);
  }
  const { validateConfig } = await import("../index.js");
  return validateConfig;
}

describe("validateConfig", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it("accepts a complete configuration", async () => {
    expect(await validateWith({})).not.toThrow();
  });

  it("lists every missing value in one error", async () => {
    const validate = await validateWith({
      JWT_ACCESS_SECRET: "",
      GCS_BUCKET_NAME: "",
      APP_ORIGIN: "",
    });

    expect(validate).toThrow(/JWT_ACCESS_SECRET .*GCS_BUCKET_NAME .*APP_ORIGIN/);
  });

  it("rejects a service account without a private key", async () => {
    const validate = await validateWith({
      GEMINI_API_CREDENTIALS_RAW: JSON.stringify({ client_email: "sa@example.com" }),
    });

    expect(validate).toThrow(/GEMINI_API_CREDENTIALS_RAW/);
  });

  it("accepts a Gemini authorization key in place of the service account", async () => {
    const validate = await validateWith({
      GEMINI_API_CREDENTIALS_RAW: "",
      GEMINI_API_KEY: "test-authorization-key",
    });

    expect(validate).not.toThrow();
  });

  it.each([
    ["DATABASE_URL", "mysql://localhost/x", /postgresql/],
    ["JWT_REFRESH_SECRET", "first-secret", /must differ/],
    ["REDIS_URL", "not a url", /REDIS_URL/],
  ])("rejects a bad %s without echoing it", async (name, value, message) => {
    const validate = await validateWith({ [name]: value });

    expect(validate).toThrow(message);
    expect(validate).not.toThrow(value);
  });
});
