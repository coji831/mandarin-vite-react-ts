/**
 * @file apps/backend/tests/integration/admin-flag-toggle-audit.test.ts
 * @description DB-backed proof for Epic 48 / Story 48-4 (flag toggle) with the 48-2 audit trail. It
 *   boots the real `AppModule` against the test database and drives `PUT /api/v1/admin/flags/:flagKey`:
 *   - one real admin write sets the `FeatureFlag` row and appends exactly one `AuditLog` row with
 *     who (admin id), when (occurred_at inside the request window) and what (action, target and the
 *     before and after values), in the same transaction;
 *   - a Learner token is refused with 403 and writes neither the flag nor an audit row;
 *   - a body that fails validation is refused with 400 and writes no audit row;
 *   - an anonymous request is refused with 401 and writes nothing.
 *
 *   The test writes the `bridge_enabled` row and its `AuditLog` rows to the test branch only. `afterAll`
 *   restores the flag's prior state and removes the audit rows this file created (keyed by its own
 *   synthetic actor ids). No `describe.skipIf`: an unreachable test database fails this file.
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
  throw new Error("Failed to reach the integration test database for the Story 48-4 toggle suite");
}

const { AppModule } = await import("../../src/nest/app.module.js");
const { configureNestShellApp } = await import("../../src/nest/configure-app.js");

const FLAG_KEY = "bridge_enabled";
const FLAG_PATH = `/api/v1/admin/flags/${FLAG_KEY}`;

const adminUserId = crypto.randomUUID();
const learnerUserId = crypto.randomUUID();

let app: INestApplication;
let adminToken: string;
let learnerToken: string;
let priorFlag: {
  isEnabled: boolean;
  rolloutCohort: string[];
  updatedByAdminId: string | null;
} | null = null;

async function auditRowsFor(actorUserId: string) {
  return prisma.auditLog.findMany({ where: { actorUserId }, orderBy: { occurredAt: "asc" } });
}

async function flagRow() {
  return prisma.featureFlag.findUnique({ where: { flagKey: FLAG_KEY } });
}

describe("admin flag toggle with AuditLog against the test database (Epic 48 / Story 48-4, DB)", () => {
  beforeAll(async () => {
    priorFlag = await prisma.featureFlag.findUnique({ where: { flagKey: FLAG_KEY } });
    await prisma.featureFlag.deleteMany({ where: { flagKey: FLAG_KEY } });

    app = await NestFactory.create(AppModule, { logger: false });
    configureNestShellApp(app);
    await app.init();

    const jwt = app.get(JwtService, { strict: false });
    adminToken = jwt.generateAccessToken(adminUserId, "ADMIN");
    learnerToken = jwt.generateAccessToken(learnerUserId, "LEARNER");
  });

  afterAll(async () => {
    await app?.close();
    await prisma.auditLog.deleteMany({
      where: { actorUserId: { in: [adminUserId, learnerUserId] } },
    });
    await prisma.featureFlag.deleteMany({ where: { flagKey: FLAG_KEY } });
    if (priorFlag) {
      await prisma.featureFlag.create({
        data: {
          flagKey: FLAG_KEY,
          isEnabled: priorFlag.isEnabled,
          rolloutCohort: priorFlag.rolloutCohort,
          updatedByAdminId: priorFlag.updatedByAdminId,
        },
      });
    }
    await disconnectDatabase();
  });

  it("writes the flag and appends one AuditLog row with who, when and what", async () => {
    const before = Date.now();
    const res = await request(app.getHttpServer())
      .put(FLAG_PATH)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ isEnabled: true, rolloutCohort: [] });
    const after = Date.now();

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      success: true,
      data: { flagKey: FLAG_KEY, isEnabled: true, rolloutCohort: [] },
    });

    const row = await flagRow();
    expect(row).toMatchObject({
      isEnabled: true,
      rolloutCohort: [],
      updatedByAdminId: adminUserId,
    });

    const rows = await auditRowsFor(adminUserId);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      actorUserId: adminUserId,
      action: "FLAG_TOGGLE",
      targetType: "feature_flag",
      targetId: FLAG_KEY,
      // beforeAll removes the row, so the write sees no prior row: the before values are null.
      details: {
        previousIsEnabled: null,
        isEnabled: true,
        previousRolloutCohort: null,
        rolloutCohort: "",
      },
    });
    const occurredAt = rows[0].occurredAt.getTime();
    expect(occurredAt).toBeGreaterThanOrEqual(before - 1000);
    expect(occurredAt).toBeLessThanOrEqual(after + 1000);
  });

  it("refuses a Learner token with 403 and writes neither the flag nor an audit row", async () => {
    const rowBefore = await flagRow();
    const res = await request(app.getHttpServer())
      .put(FLAG_PATH)
      .set("Authorization", `Bearer ${learnerToken}`)
      .send({ isEnabled: false, rolloutCohort: [] });

    expect(res.status).toBe(403);
    expect(res.body.code).toBe("FORBIDDEN");
    expect(await flagRow()).toEqual(rowBefore);
    expect(await auditRowsFor(learnerUserId)).toHaveLength(0);
  });

  it("refuses an invalid body with 400 and writes no audit row for the admin", async () => {
    const rowBefore = await flagRow();
    const auditBefore = await auditRowsFor(adminUserId);

    const res = await request(app.getHttpServer())
      .put(FLAG_PATH)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ isEnabled: "false", rolloutCohort: [] });

    expect(res.status).toBe(400);
    expect(res.body.code).toBe("VALIDATION_ERROR");
    expect(await flagRow()).toEqual(rowBefore);
    expect(await auditRowsFor(adminUserId)).toHaveLength(auditBefore.length);
  });

  it("refuses an anonymous request with 401 and writes nothing", async () => {
    const rowBefore = await flagRow();
    const auditBefore = await prisma.auditLog.count();

    const res = await request(app.getHttpServer())
      .put(FLAG_PATH)
      .send({ isEnabled: false, rolloutCohort: [] });

    expect(res.status).toBe(401);
    expect(await flagRow()).toEqual(rowBefore);
    expect(await prisma.auditLog.count()).toBe(auditBefore);
  });
});
