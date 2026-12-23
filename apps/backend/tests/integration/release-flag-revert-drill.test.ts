/**
 * @file apps/backend/tests/integration/release-flag-revert-drill.test.ts
 * @description Epic 48 / Story 48-8 (AC2, in-repo part): the flag-revert drill on the test branch.
 *   It boots the real `AppModule` against the test database and drives the admin toggle route
 *   `PUT /api/v1/admin/flags/bridge_enabled` through one full cycle:
 *   1. ON (baseline): the bridge surface serves (guest 200 `{ queue: null }`, learner 200 with `queue`).
 *   2. OFF (revert): the surface returns the prior-state behaviour, 404 `RELEASE_FLAG_OFF`, for a
 *      guest and a learner; the row counts of the affected tables (`PathTransitionEvent`,
 *      `BridgeQueueItem`, `FeatureFlag`) are unchanged, and `AuditLog` gains exactly one row.
 *   3. ON (restore): the surface serves again; row counts are unchanged again.
 *   4. The `AuditLog` holds one `FLAG_TOGGLE` row per toggle for this run's admin actor, with the
 *      before and after values in `details`.
 *
 *   WRITES ROWS -> opt-in with `RUN_DB_WRITE_TESTS=1`. The admin and learner actor ids are random per
 *   run, so the `AuditLog` rows are this run's own evidence on the test branch and are left in place.
 *   `afterAll` restores `bridge_enabled` to ON on every exit path, including a failed run.
 */

import "reflect-metadata";
import crypto from "node:crypto";
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import request from "supertest";
import type { INestApplication } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { prisma } from "../../src/shared/infrastructure/database/client.js";
import { JwtService } from "../../src/shared/infrastructure/security/JwtService.js";
import { RELEASE_FLAG_OFF_ERROR } from "../../src/modules/release-flags/index.js";
import { checkDatabase, disconnectDatabase } from "./helpers/db.js";

const db = await checkDatabase();
if (!db.available) {
  throw new Error(
    "Failed to reach the integration test database for the Story 48-8 flag-revert drill",
  );
}

const writesAllowed = process.env.RUN_DB_WRITE_TESTS === "1";

const { AppModule } = await import("../../src/nest/app.module.js");
const { configureNestShellApp } = await import("../../src/nest/configure-app.js");

const FLAG_KEY = "bridge_enabled";
const FLAG_PATH = `/api/v1/admin/flags/${FLAG_KEY}`;
const SURFACE_PATH = "/api/v1/bridge/queue";

const adminUserId = crypto.randomUUID();
const learnerUserId = crypto.randomUUID();

interface AffectedCounts {
  pathTransitionEvents: number;
  bridgeQueueItems: number;
  featureFlags: number;
  auditLogs: number;
}

let app: INestApplication;
let adminToken: string;
let learnerToken: string;
let countsBeforeRevert: AffectedCounts;
let countsAfterRevert: AffectedCounts;
let countsAfterRestore: AffectedCounts;

async function tableCounts(): Promise<AffectedCounts> {
  const [pathTransitionEvents, bridgeQueueItems, featureFlags, auditLogs] = await Promise.all([
    prisma.pathTransitionEvent.count(),
    prisma.bridgeQueueItem.count(),
    prisma.featureFlag.count(),
    prisma.auditLog.count(),
  ]);
  return { pathTransitionEvents, bridgeQueueItems, featureFlags, auditLogs };
}

function toggle(isEnabled: boolean) {
  return request(app.getHttpServer())
    .put(FLAG_PATH)
    .set("Authorization", `Bearer ${adminToken}`)
    .send({ isEnabled, rolloutCohort: [] });
}

function guestRead() {
  return request(app.getHttpServer()).get(SURFACE_PATH);
}

function learnerRead() {
  return request(app.getHttpServer())
    .get(SURFACE_PATH)
    .set("Authorization", `Bearer ${learnerToken}`);
}

describe.skipIf(!writesAllowed)(
  "flag-revert drill for bridge_enabled against the test database (Epic 48 / Story 48-8 AC2, DB)",
  () => {
    beforeAll(async () => {
      app = await NestFactory.create(AppModule, { logger: false });
      configureNestShellApp(app);
      await app.init();

      const jwt = app.get(JwtService, { strict: false });
      adminToken = jwt.generateAccessToken(adminUserId, "ADMIN");
      learnerToken = jwt.generateAccessToken(learnerUserId, "LEARNER");
    });

    afterAll(async () => {
      try {
        // Restore the flag ON on every exit path, including a failed run. Written directly, not through
        // the route, so the restore is not an audited toggle of this drill.
        await prisma.featureFlag.upsert({
          where: { flagKey: FLAG_KEY },
          update: { isEnabled: true, rolloutCohort: [] },
          create: { flagKey: FLAG_KEY, isEnabled: true, rolloutCohort: [] },
        });
      } finally {
        await app?.close();
        await disconnectDatabase();
      }
    });

    it("step 1: sets the flag ON through the admin route and the surface serves", async () => {
      const res = await toggle(true);
      expect(res.status).toBe(200);
      expect(res.body).toEqual({
        success: true,
        data: { flagKey: FLAG_KEY, isEnabled: true, rolloutCohort: [] },
      });

      const guest = await guestRead();
      expect(guest.status).toBe(200);
      expect(guest.body).toEqual({ queue: null });

      const learner = await learnerRead();
      expect(learner.status).toBe(200);
      expect(learner.body).toHaveProperty("queue");

      countsBeforeRevert = await tableCounts();
    });

    it("step 2: reverts the flag OFF through the admin route; the surface returns 404 RELEASE_FLAG_OFF and no data changes", async () => {
      const res = await toggle(false);
      expect(res.status).toBe(200);
      expect(res.body.data).toEqual({ flagKey: FLAG_KEY, isEnabled: false, rolloutCohort: [] });

      const guest = await guestRead();
      expect(guest.status).toBe(404);
      expect(guest.body).toMatchObject({
        code: RELEASE_FLAG_OFF_ERROR.code,
        message: RELEASE_FLAG_OFF_ERROR.message,
      });

      const learner = await learnerRead();
      expect(learner.status).toBe(404);
      expect(learner.body).toMatchObject({
        code: RELEASE_FLAG_OFF_ERROR.code,
        message: RELEASE_FLAG_OFF_ERROR.message,
      });

      // Row counts: the toggle touches only the flag row (count unchanged) and appends one audit row.
      countsAfterRevert = await tableCounts();
      expect(countsAfterRevert).toEqual({
        ...countsBeforeRevert,
        auditLogs: countsBeforeRevert.auditLogs + 1,
      });
    });

    it("step 3: restores the flag ON through the admin route; the surface serves again and no data changes", async () => {
      const res = await toggle(true);
      expect(res.status).toBe(200);
      expect(res.body.data).toEqual({ flagKey: FLAG_KEY, isEnabled: true, rolloutCohort: [] });

      const guest = await guestRead();
      expect(guest.status).toBe(200);
      expect(guest.body).toEqual({ queue: null });

      const learner = await learnerRead();
      expect(learner.status).toBe(200);
      expect(learner.body).toHaveProperty("queue");

      countsAfterRestore = await tableCounts();
      expect(countsAfterRestore).toEqual({
        ...countsAfterRevert,
        auditLogs: countsAfterRevert.auditLogs + 1,
      });
    });

    it("step 4: the AuditLog holds one FLAG_TOGGLE row per toggle with the before and after values", async () => {
      const rows = await prisma.auditLog.findMany({
        where: { actorUserId: adminUserId },
        orderBy: { occurredAt: "asc" },
      });
      expect(rows).toHaveLength(3);
      for (const row of rows) {
        expect(row).toMatchObject({
          actorUserId: adminUserId,
          action: "FLAG_TOGGLE",
          targetType: "feature_flag",
          targetId: FLAG_KEY,
        });
      }

      // Step 1 sets the row ON; its prior row is whatever the test branch held before the drill.
      expect(rows[0].details).toMatchObject({ isEnabled: true, rolloutCohort: "" });
      // Step 2 (revert): before ON, after OFF.
      expect(rows[1].details).toEqual({
        previousIsEnabled: true,
        isEnabled: false,
        previousRolloutCohort: "",
        rolloutCohort: "",
      });
      // Step 3 (restore): before OFF, after ON.
      expect(rows[2].details).toEqual({
        previousIsEnabled: false,
        isEnabled: true,
        previousRolloutCohort: "",
        rolloutCohort: "",
      });
    });
  },
);
