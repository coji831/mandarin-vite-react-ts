/**
 * @file apps/backend/tests/integration/grammar-by-level.test.ts
 * @description HTTP integration test for `GET /api/v1/grammar/patterns?hskLevel=1|2`
 * (Epic 55 / Story 55-3). Boots the Nest shell against the seeded local test
 * database and asserts that the level filter returns only patterns of that level,
 * that the unfiltered route is unchanged, and that other levels are rejected with
 * the project's `{ code, message, requestId }` validation envelope.
 *
 * Requires TEST_DATABASE_URL (the local disposable database). Run via:
 *   cd apps/backend && npm run test:integration
 */
import "reflect-metadata";
import type { Server } from "node:http";
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import request from "supertest";
import type { INestApplication } from "@nestjs/common";

process.env.PORT = "0";

const { NestFactory } = await import("@nestjs/core");
const { AppModule } = await import("../../src/nest/app.module.js");
const { configureNestShellApp } = await import("../../src/nest/configure-app.js");
const { mountExpressErrorBridge } = await import("../../src/nest/exception.filter.js");
const { prisma } = await import("../../src/shared/infrastructure/database/client.js");
const { checkDatabase, disconnectDatabase } = await import("./helpers/db.js");

const db = await checkDatabase();

const BASE = "/api/v1/grammar/patterns";

describe.skipIf(!db.available)("GET /v1/grammar/patterns hskLevel filter (integration, DB)", () => {
  let nestApp: INestApplication | undefined;
  let server: Server;
  let seededCounts: Record<"1" | "2", number> = { "1": 0, "2": 0 };

  beforeAll(async () => {
    nestApp = await NestFactory.create(AppModule, {
      logger: false,
      bufferLogs: false,
      bodyParser: false,
    });
    configureNestShellApp(nestApp);
    mountExpressErrorBridge(nestApp);
    await nestApp.init();
    server = nestApp.getHttpServer() as Server;

    seededCounts = {
      "1": await prisma.grammarPattern.count({ where: { hskLevel: 1 } }),
      "2": await prisma.grammarPattern.count({ where: { hskLevel: 2 } }),
    };
  });

  afterAll(async () => {
    await nestApp?.close();
    await disconnectDatabase();
  });

  it.each([1, 2] as const)(
    "hskLevel=%d returns only patterns of that level, matching the seed count",
    async (level) => {
      const res = await request(server).get(`${BASE}?hskLevel=${level}&pageSize=100`);

      expect(res.status).toBe(200);
      expect(res.body.total).toBe(seededCounts[String(level) as "1" | "2"]);
      expect(res.body.items.length).toBeGreaterThan(0);
      expect(res.body.items.every((item: { hskLevel: number }) => item.hskLevel === level)).toBe(
        true,
      );
    },
  );

  it("unfiltered route keeps its current behaviour (all levels, paginated envelope)", async () => {
    const res = await request(server).get(`${BASE}?pageSize=5`);

    expect(res.status).toBe(200);
    expect(res.body.page).toBe(1);
    expect(res.body.pageSize).toBe(5);
    expect(res.body.total).toBe(await prisma.grammarPattern.count());
  });

  it.each(["3", "0", "abc"])(
    "hskLevel=%s is rejected with 400 and the validation envelope",
    async (value) => {
      const res = await request(server).get(`${BASE}?hskLevel=${value}`);

      expect(res.status).toBe(400);
      expect(res.body).toMatchObject({ code: "VALIDATION_ERROR" });
      expect(typeof res.body.message).toBe("string");
      expect(res.body.message).toMatch(/^Failed to /);
    },
  );
});
