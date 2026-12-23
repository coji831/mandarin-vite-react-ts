/**
 * @file apps/backend/tests/integration/admin-carryover-weight-audit.test.ts
 * @description DB-backed proof for Epic 48 / Story 48-2 (carryover-weight change) with the audit trail. It boots
 *   the real `AppModule` against the test database and drives `GET` and `PUT /api/v1/admin/carryover/weight`:
 *   - with no stored row the read returns the default weight (1.0);
 *   - one real admin write stores the `CarryoverWeight` row and appends exactly one `AuditLog` row (who,
 *     when, what, with the before value being the default and the after value the new weight) in the same
 *     transaction;
 *   - a value outside the documented range is refused with 400 and writes neither the row nor an audit row;
 *   - a Learner token is refused with 403 on both routes and writes nothing;
 *   - an anonymous request is refused with 401 and writes nothing.
 *
 *   The suite writes to the test branch only. `afterAll` restores the prior `CarryoverWeight` row (or removes
 *   the row it created) and removes the audit rows it created (keyed by its synthetic actor ids). No
 *   `describe.skipIf`: an unreachable test database fails this file.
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
    "Failed to reach the integration test database for the Story 48-2 carryover weight suite",
  );
}

const { AppModule } = await import("../../src/nest/app.module.js");
const { configureNestShellApp } = await import("../../src/nest/configure-app.js");

const WEIGHT_PATH = "/api/v1/admin/carryover/weight";
const ROW_ID = "default";
const DEFAULT_WEIGHT = 1.0;
const NEW_WEIGHT = 2.5;

const adminUserId = crypto.randomUUID();
const learnerUserId = crypto.randomUUID();

let app: INestApplication;
let adminToken: string;
let learnerToken: string;
let priorRow: { weight: number; updatedByAdminId: string | null } | null = null;

async function auditRowsFor(actorUserId: string) {
  return prisma.auditLog.findMany({ where: { actorUserId }, orderBy: { occurredAt: "asc" } });
}

async function weightRow() {
  return prisma.carryoverWeight.findUnique({ where: { id: ROW_ID } });
}

describe("admin carryover weight with AuditLog against the test database (Epic 48 / Story 48-2, DB)", () => {
  beforeAll(async () => {
    priorRow = await prisma.carryoverWeight.findUnique({ where: { id: ROW_ID } });
    await prisma.carryoverWeight.deleteMany({ where: { id: ROW_ID } });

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
    await prisma.carryoverWeight.deleteMany({ where: { id: ROW_ID } });
    if (priorRow) {
      await prisma.carryoverWeight.create({
        data: {
          id: ROW_ID,
          weight: priorRow.weight,
          updatedByAdminId: priorRow.updatedByAdminId,
        },
      });
    }
    await disconnectDatabase();
  });

  it("reads the default weight when no row is stored", async () => {
    const res = await request(app.getHttpServer())
      .get(WEIGHT_PATH)
      .set("Authorization", `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ success: true, data: { weight: DEFAULT_WEIGHT } });
    expect(await weightRow()).toBeNull();
  });

  it("stores the weight and appends one AuditLog row with who, when and what", async () => {
    const before = Date.now();
    const res = await request(app.getHttpServer())
      .put(WEIGHT_PATH)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ weight: NEW_WEIGHT });
    const after = Date.now();

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ success: true, data: { weight: NEW_WEIGHT } });

    const row = await weightRow();
    expect(row).toMatchObject({ weight: NEW_WEIGHT, updatedByAdminId: adminUserId });

    const rows = await auditRowsFor(adminUserId);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      actorUserId: adminUserId,
      action: "CARRYOVER_WEIGHT_CHANGE",
      targetType: "carryover_weight",
      targetId: ROW_ID,
      details: { previousWeight: DEFAULT_WEIGHT, weight: NEW_WEIGHT },
    });
    const occurredAt = rows[0].occurredAt.getTime();
    expect(occurredAt).toBeGreaterThanOrEqual(before - 1000);
    expect(occurredAt).toBeLessThanOrEqual(after + 1000);

    const read = await request(app.getHttpServer())
      .get(WEIGHT_PATH)
      .set("Authorization", `Bearer ${adminToken}`);
    expect(read.body).toEqual({ success: true, data: { weight: NEW_WEIGHT } });
  });

  it("refuses an out-of-range value with 400 and writes neither the row change nor an audit row", async () => {
    const rowBefore = await weightRow();
    const auditBefore = await auditRowsFor(adminUserId);

    const res = await request(app.getHttpServer())
      .put(WEIGHT_PATH)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ weight: 11 });

    expect(res.status).toBe(400);
    expect(res.body.code).toBe("VALIDATION_ERROR");
    expect(await weightRow()).toEqual(rowBefore);
    expect(await auditRowsFor(adminUserId)).toHaveLength(auditBefore.length);
  });

  it("refuses a Learner token with 403 on both routes and writes nothing", async () => {
    const rowBefore = await weightRow();
    const auditBefore = await auditRowsFor(learnerUserId);

    const putRes = await request(app.getHttpServer())
      .put(WEIGHT_PATH)
      .set("Authorization", `Bearer ${learnerToken}`)
      .send({ weight: 5 });
    const getRes = await request(app.getHttpServer())
      .get(WEIGHT_PATH)
      .set("Authorization", `Bearer ${learnerToken}`);

    expect(putRes.status).toBe(403);
    expect(putRes.body.code).toBe("FORBIDDEN");
    expect(getRes.status).toBe(403);
    expect(getRes.body.code).toBe("FORBIDDEN");
    expect(await weightRow()).toEqual(rowBefore);
    expect(await auditRowsFor(learnerUserId)).toEqual(auditBefore);
  });

  it("refuses an anonymous request with 401 and writes nothing", async () => {
    const rowBefore = await weightRow();
    const auditBefore = await prisma.auditLog.count();

    const res = await request(app.getHttpServer()).put(WEIGHT_PATH).send({ weight: 5 });

    expect(res.status).toBe(401);
    expect(await weightRow()).toEqual(rowBefore);
    expect(await prisma.auditLog.count()).toBe(auditBefore);
  });
});
