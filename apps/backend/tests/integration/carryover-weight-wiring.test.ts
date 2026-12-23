/**
 * @file apps/backend/tests/integration/carryover-weight-wiring.test.ts
 * @description DB-backed proof for Epic 48 / Story 48-2 (carryover weight wired into the carryover maths). It boots
 *   the real `AppModule` against the test database and drives:
 *   - `GET /api/v1/bridge/carryover` for a learner with two recognised items: with no stored weight the carried
 *     recognition count is 2 (the default 1.0);
 *   - one real admin write `PUT /api/v1/admin/carryover/weight` with 2.5, then the same carryover read: the carried
 *     recognition count is 5 (2 x 2.5, rounded to a whole number), so the stored weight changes the result.
 *
 *   The suite writes to the test branch only. `afterAll` removes the learner's SRS rows and the admin's audit rows,
 *   and deletes the `CarryoverWeight` row so the weight returns to the code default 1.0. No `describe.skipIf`: an
 *   unreachable test database fails this file.
 *
 *   The carryover read sits behind `bridge_enabled`, and a missing row evaluates OFF (404). This suite sets the
 *   flag ON in `beforeAll` and restores its prior state in `afterAll`, so the result does not depend on the
 *   state an earlier suite left on the test branch.
 */

import "reflect-metadata";
import crypto from "node:crypto";
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import request from "supertest";
import type { INestApplication } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { prisma } from "../../src/shared/infrastructure/database/client.js";
import { JwtService } from "../../src/shared/infrastructure/security/JwtService.js";
import { checkDatabase, disconnectDatabase } from "./helpers/db.js";

const db = await checkDatabase();
if (!db.available) {
  throw new Error(
    "Failed to reach the integration test database for the Story 48-2 carryover weight wiring suite",
  );
}

const { AppModule } = await import("../../src/nest/app.module.js");
const { configureNestShellApp } = await import("../../src/nest/configure-app.js");

const WEIGHT_PATH = "/api/v1/admin/carryover/weight";
const CARRYOVER_PATH = "/api/v1/bridge/carryover";
const ROW_ID = "default";
const STORED_WEIGHT = 2.5;

const adminUserId = crypto.randomUUID();
const learnerUserId = crypto.randomUUID();
const recognisedItemIds = [
  `wt-${crypto.randomUUID().slice(0, 8)}`,
  `wt-${crypto.randomUUID().slice(0, 8)}`,
];

const BRIDGE_FLAG_KEY = "bridge_enabled";

let app: INestApplication;
let adminToken: string;
let learnerToken: string;
let priorBridgeFlag: {
  isEnabled: boolean;
  rolloutCohort: string[];
  updatedByAdminId: string | null;
} | null = null;
/** True only once the prior-state read has resolved. A thrown read leaves `priorBridgeFlag` null, which must not mean "row absent". */
let priorBridgeFlagRead = false;

/** Puts `bridge_enabled` ON for every learner so the carryover read reaches its handler. */
async function setBridgeFlagOn(): Promise<void> {
  await prisma.featureFlag.upsert({
    where: { flagKey: BRIDGE_FLAG_KEY },
    update: { isEnabled: true, rolloutCohort: [] },
    create: { flagKey: BRIDGE_FLAG_KEY, isEnabled: true, rolloutCohort: [] },
  });
}

/** Restores the `bridge_enabled` row to the state read in `beforeAll`; removes it when none existed. */
async function restoreBridgeFlag(): Promise<void> {
  if (priorBridgeFlag === null) {
    await prisma.featureFlag.deleteMany({ where: { flagKey: BRIDGE_FLAG_KEY } });
    return;
  }
  await prisma.featureFlag.upsert({
    where: { flagKey: BRIDGE_FLAG_KEY },
    update: priorBridgeFlag,
    create: { flagKey: BRIDGE_FLAG_KEY, ...priorBridgeFlag },
  });
}

/** The carried recognition count from `GET /v1/bridge/carryover`, which returns `{ carryover: summary }`. */
function carriedRecognition(body: {
  carryover: { carriedRecognitionCount: number } | null;
}): number {
  if (body.carryover === null) {
    throw new Error("Failed to read carryover: the learner returned no summary");
  }
  return body.carryover.carriedRecognitionCount;
}

describe("carryover weight wired into the carryover read against the test database (Epic 48 / Story 48-2, DB)", () => {
  beforeAll(async () => {
    priorBridgeFlag = await prisma.featureFlag.findUnique({
      where: { flagKey: BRIDGE_FLAG_KEY },
      select: { isEnabled: true, rolloutCohort: true, updatedByAdminId: true },
    });
    priorBridgeFlagRead = true;
    await setBridgeFlagOn();

    await prisma.carryoverWeight.deleteMany({ where: { id: ROW_ID } });
    await prisma.srsCardState.createMany({
      data: recognisedItemIds.map((itemId) => ({
        userId: learnerUserId,
        itemType: "character",
        itemId,
        skillDimension: "digital_recognition",
        studyCount: 1,
      })),
    });

    app = await NestFactory.create(AppModule, { logger: false });
    configureNestShellApp(app);
    await app.init();

    const jwt = app.get(JwtService, { strict: false });
    adminToken = jwt.generateAccessToken(adminUserId, "ADMIN");
    learnerToken = jwt.generateAccessToken(learnerUserId, "LEARNER");
  });

  afterAll(async () => {
    try {
      await app?.close();
      await prisma.srsCardState.deleteMany({ where: { userId: learnerUserId } });
      await prisma.auditLog.deleteMany({ where: { actorUserId: adminUserId } });
      await prisma.carryoverWeight.deleteMany({ where: { id: ROW_ID } });
    } finally {
      try {
        if (priorBridgeFlagRead) {
          await restoreBridgeFlag();
        }
      } finally {
        await disconnectDatabase();
      }
    }
  });

  it("the carryover read uses the default weight 1.0 when no row is stored", async () => {
    const res = await request(app.getHttpServer())
      .get(CARRYOVER_PATH)
      .set("Authorization", `Bearer ${learnerToken}`);

    expect(res.status).toBe(200);
    expect(carriedRecognition(res.body)).toBe(recognisedItemIds.length);
  });

  it("an admin write of 2.5 changes the carryover read: 2 recognised items carry 5", async () => {
    const put = await request(app.getHttpServer())
      .put(WEIGHT_PATH)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ weight: STORED_WEIGHT });
    expect(put.status).toBe(200);

    const res = await request(app.getHttpServer())
      .get(CARRYOVER_PATH)
      .set("Authorization", `Bearer ${learnerToken}`);

    expect(res.status).toBe(200);
    expect(carriedRecognition(res.body)).toBe(Math.round(recognisedItemIds.length * STORED_WEIGHT));
  });
});
