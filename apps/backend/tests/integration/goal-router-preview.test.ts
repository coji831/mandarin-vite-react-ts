/**
 * @file apps/backend/tests/integration/goal-router-preview.test.ts
 * @description DB-backed proof for Epic 35 / Story 35-13 (preview-does-not-commit):
 *   `GET /api/v1/goal-router/preview` is public and read-only — it returns the
 *   deterministic `standard_hsk` preview (`fastCasual: null`) and leaves
 *   `PhaseGate.track` unchanged with no `LearnerTrackHistory` row created.
 *
 * WRITES ROWS (synthetic PhaseGate fixture) -> opt-in with
 * `RUN_DB_WRITE_TESTS=1`, one synthetic userId, cleaned up in `afterAll`.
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
const writesAllowed = process.env.RUN_DB_WRITE_TESTS === "1";
const USER = "integration-test-epic35-goal-router-preview";

async function resetUser(): Promise<void> {
  await prisma.learnerTrackHistory.deleteMany({ where: { userId: USER } });
  await prisma.phaseGate.deleteMany({ where: { userId: USER } });
}

describe.skipIf(!db.available || !writesAllowed)(
  "goal router preview does not commit (Story 35-13, DB)",
  () => {
    let app: INestApplication | undefined;
    let server: Server;

    beforeAll(async () => {
      await resetUser();
      // Pre-existing track that differs from standard_hsk, so a mistaken write
      // on preview would be caught.
      await prisma.phaseGate.create({ data: { userId: USER, track: "fast_casual" } });

      app = await NestFactory.create(AppModule, {
        logger: false,
        bufferLogs: false,
        bodyParser: false,
      });
      configureNestShellApp(app);
      mountExpressErrorBridge(app);
      await app.init();
      server = app.getHttpServer() as Server;
    });

    afterAll(async () => {
      await resetUser();
      await app?.close();
      await disconnectDatabase();
    });

    it("GET /api/v1/goal-router/preview is public, serves standard_hsk and commits nothing", async () => {
      const res = await request(server).get("/api/v1/goal-router/preview");

      expect(res.status).toBe(200);
      // The fastCasual slot is filled by FastCasualLoopPreviewProvider (Story 38-5); it is no longer null.
      expect(res.body.fastCasual).toMatchObject({ track: "fast_casual" });
      expect(res.body.standardHsk).toMatchObject({ track: "standard_hsk" });
      expect(res.body.standardHsk.composition).toHaveLength(3);
      expect(res.body.standardHsk.sampleItems.length).toBeGreaterThanOrEqual(4);
      expect(res.body.standardHsk.sampleItems.length).toBeLessThanOrEqual(6);

      const gate = await prisma.phaseGate.findUnique({ where: { userId: USER } });
      expect(gate?.track).toBe("fast_casual");

      const history = await prisma.learnerTrackHistory.findMany({ where: { userId: USER } });
      expect(history).toHaveLength(0);
    });
  },
);
