/**
 * @file apps/backend/src/shared/config/__tests__/root-env-loading.test.ts
 * @description Unit runs never read the root `.env.local`; only the integration config does.
 *   `dotenv` is mocked, so no env file is read here.
 */

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

const loadEnvFile = vi.hoisted(() => vi.fn());
vi.mock("dotenv", () => ({ default: { config: loadEnvFile } }));

describe("root env loading under Vitest", () => {
  beforeEach(() => {
    vi.resetModules();
    loadEnvFile.mockClear();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("is skipped by the test setup and the config loader in a unit run", async () => {
    await import("../../../../tests/setup.js");
    await import("../index.js");

    expect(loadEnvFile).not.toHaveBeenCalled();
  });

  it("reads the local database file, then .env.local, when the integration flag is set", async () => {
    vi.stubEnv("LOAD_ROOT_ENV", "true");
    // The integration guard in tests/setup.ts requires TEST_DATABASE_URL and refuses when it equals
    // DATABASE_URL. dotenv is mocked here, so both values are stubbed with distinct fake URLs.
    vi.stubEnv("DATABASE_URL", "postgresql://localhost:5432/unused_dev");
    vi.stubEnv("TEST_DATABASE_URL", "postgresql://localhost:5432/unused_test");

    await import("../../../../tests/setup.js");
    await import("../index.js");

    expect(loadEnvFile.mock.calls.map(([options]) => String(options.path))).toEqual([
      expect.stringMatching(/\.env\.db\.local$/),
      expect.stringMatching(/\.env\.local$/),
    ]);
  });
});
