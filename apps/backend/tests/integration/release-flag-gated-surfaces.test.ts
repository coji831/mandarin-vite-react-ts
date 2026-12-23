/**
 * @file apps/backend/tests/integration/release-flag-gated-surfaces.test.ts
 * @description DB-backed proof for Epic 48 / Story 48-4 surface gating. It boots the real `AppModule`
 *   against the test database and checks, for each gated live surface, that the router refuses with
 *   404 NOT_FOUND when its flag row is OFF, and reaches the handler when the row is ON:
 *   - `guardrail_nudges_enabled` gates `GET /v1/speaking/status` (speaking guardrail);
 *   - `writing_surface_enabled` gates `POST /v1/study/handwriting/rate` (writing surface);
 *   - `bridge_enabled` gates `GET /v1/bridge/queue` (guest policy `follow`: a guest reads the row);
 *   - `month4_pivot_enabled` gates `GET /v1/progression/pivot-status` (guest policy `follow`).
 *   A guest on the guardrail route is still refused with 401 by the auth guard, whatever the flag.
 *
 *   The test writes the two flag rows and restores their prior state in `afterAll`. No
 *   `describe.skipIf`: an unreachable test database fails this file instead of skipping it.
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
  throw new Error("Failed to reach the integration test database for the Story 48-4 gating suite");
}

const { AppModule } = await import("../../src/nest/app.module.js");
const { configureNestShellApp } = await import("../../src/nest/configure-app.js");

const GUARDRAIL_FLAG = "guardrail_nudges_enabled";
const WRITING_FLAG = "writing_surface_enabled";
const BRIDGE_FLAG = "bridge_enabled";
const PIVOT_FLAG = "month4_pivot_enabled";
const GUARDRAIL_PATH = "/api/v1/speaking/status";
const WRITING_PATH = "/api/v1/study/handwriting/rate";
const BRIDGE_PATH = "/api/v1/bridge/queue";
const PIVOT_PATH = "/api/v1/progression/pivot-status";

const learnerId = crypto.randomUUID();

let app: INestApplication;
let learnerToken: string;
const priorRows = new Map<
  string,
  { isEnabled: boolean; rolloutCohort: string[]; updatedByAdminId: string | null } | null
>();

async function setFlag(flagKey: string, isEnabled: boolean): Promise<void> {
  await prisma.featureFlag.upsert({
    where: { flagKey },
    update: { isEnabled, rolloutCohort: [] },
    create: { flagKey, isEnabled, rolloutCohort: [] },
  });
}

describe("release flags gate the live surfaces against the test database (Epic 48 / Story 48-4, DB)", () => {
  beforeAll(async () => {
    for (const flagKey of [GUARDRAIL_FLAG, WRITING_FLAG, BRIDGE_FLAG, PIVOT_FLAG]) {
      priorRows.set(
        flagKey,
        await prisma.featureFlag.findUnique({
          where: { flagKey },
          select: { isEnabled: true, rolloutCohort: true, updatedByAdminId: true },
        }),
      );
    }

    app = await NestFactory.create(AppModule, { logger: false });
    configureNestShellApp(app);
    await app.init();

    learnerToken = app.get(JwtService, { strict: false }).generateAccessToken(learnerId, "LEARNER");
  });

  afterAll(async () => {
    await app?.close();
    for (const [flagKey, prior] of priorRows) {
      if (prior) {
        await prisma.featureFlag.upsert({
          where: { flagKey },
          update: prior,
          create: { flagKey, ...prior },
        });
      } else {
        await prisma.featureFlag.deleteMany({ where: { flagKey } });
      }
    }
    await disconnectDatabase();
  });

  it("refuses the guardrail surface with 404 NOT_FOUND when its flag is OFF, and reaches it when ON", async () => {
    await setFlag(GUARDRAIL_FLAG, false);
    const off = await request(app.getHttpServer())
      .get(GUARDRAIL_PATH)
      .set("Authorization", `Bearer ${learnerToken}`);
    expect(off.status).toBe(404);
    expect(off.body).toMatchObject({
      code: RELEASE_FLAG_OFF_ERROR.code,
      message: RELEASE_FLAG_OFF_ERROR.message,
    });

    await setFlag(GUARDRAIL_FLAG, true);
    const on = await request(app.getHttpServer())
      .get(GUARDRAIL_PATH)
      .set("Authorization", `Bearer ${learnerToken}`);
    expect(on.status).toBe(200);
  });

  it("refuses the writing surface with 404 NOT_FOUND when its flag is OFF, and reaches the handler when ON", async () => {
    await setFlag(WRITING_FLAG, false);
    const off = await request(app.getHttpServer())
      .post(WRITING_PATH)
      .set("Authorization", `Bearer ${learnerToken}`)
      .send({});
    expect(off.status).toBe(404);
    expect(off.body).toMatchObject({
      code: RELEASE_FLAG_OFF_ERROR.code,
      message: RELEASE_FLAG_OFF_ERROR.message,
    });

    await setFlag(WRITING_FLAG, true);
    const on = await request(app.getHttpServer())
      .post(WRITING_PATH)
      .set("Authorization", `Bearer ${learnerToken}`)
      .send({});
    expect(on.status).not.toBe(404);
    expect(on.body?.message).not.toBe(RELEASE_FLAG_OFF_ERROR.message);
  });

  it("refuses the bridge surface with 404 NOT_FOUND when its flag is OFF, and serves a signed-in learner when ON", async () => {
    await setFlag(BRIDGE_FLAG, false);
    const off = await request(app.getHttpServer())
      .get(BRIDGE_PATH)
      .set("Authorization", `Bearer ${learnerToken}`);
    expect(off.status).toBe(404);
    expect(off.body).toMatchObject({
      code: RELEASE_FLAG_OFF_ERROR.code,
      message: RELEASE_FLAG_OFF_ERROR.message,
    });

    await setFlag(BRIDGE_FLAG, true);
    const on = await request(app.getHttpServer())
      .get(BRIDGE_PATH)
      .set("Authorization", `Bearer ${learnerToken}`);
    expect(on.status).toBe(200);
    expect(on.body).toHaveProperty("queue");
  });

  it("follows the row for a guest on the bridge surface: 200 with the guest body when ON, 404 when OFF", async () => {
    await setFlag(BRIDGE_FLAG, true);
    const on = await request(app.getHttpServer()).get(BRIDGE_PATH);
    expect(on.status).toBe(200);
    expect(on.body).toEqual({ queue: null });

    await setFlag(BRIDGE_FLAG, false);
    const off = await request(app.getHttpServer()).get(BRIDGE_PATH);
    expect(off.status).toBe(404);
    expect(off.body).toMatchObject({ code: RELEASE_FLAG_OFF_ERROR.code });
  });

  it("answers the pivot status with 200 and the empty pre-pivot body when its flag is OFF (contract change: was 404), and serves a signed-in learner when ON", async () => {
    await setFlag(PIVOT_FLAG, false);
    const off = await request(app.getHttpServer())
      .get(PIVOT_PATH)
      .set("Authorization", `Bearer ${learnerToken}`);
    expect(off.status).toBe(200);
    expect(off.body).toMatchObject({ pivoted: false, eligible: false, track: null });

    await setFlag(PIVOT_FLAG, true);
    const on = await request(app.getHttpServer())
      .get(PIVOT_PATH)
      .set("Authorization", `Bearer ${learnerToken}`);
    expect(on.status).toBe(200);
  });

  it("follows the row for a guest on the pivot surface: 200 when ON, 200 with the empty body when OFF (contract change: was 404)", async () => {
    await setFlag(PIVOT_FLAG, true);
    expect((await request(app.getHttpServer()).get(PIVOT_PATH)).status).toBe(200);

    await setFlag(PIVOT_FLAG, false);
    const off = await request(app.getHttpServer()).get(PIVOT_PATH);
    expect(off.status).toBe(200);
    expect(off.body).toMatchObject({ pivoted: false, eligible: false, track: null });
  });

  it("keeps the auth guard first: a guest gets 401 on the guardrail surface whatever the flag says", async () => {
    await setFlag(GUARDRAIL_FLAG, true);
    const guest = await request(app.getHttpServer()).get(GUARDRAIL_PATH);
    expect(guest.status).toBe(401);
  });
});
