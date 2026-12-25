/**
 * @file apps/backend/tests/integration/admin-guard-reads-role.test.ts
 * @description DB-backed proof for Epic 48 / Story 48-1 AC3: the admin guard reads `role`, not the
 *   interim `isAdmin` flag. It boots the real `AppModule` against the test database and drives the
 *   admin route `GET /api/v1/admin/telemetry/kpis`:
 *   - a token whose `role` claim is LEARNER but whose `isAdmin` claim is true is refused with 403
 *     FORBIDDEN, for a user row whose database `isAdmin` is true and `role` is LEARNER;
 *   - a token whose `role` claim is ADMIN but whose `isAdmin` claim is false is NOT refused (the
 *     positive control: the guard lets the request through on `role` alone).
 *
 *   The tokens are signed with the same secret and env claim `JwtService` uses. `JwtService` itself
 *   derives `isAdmin` from `role`, so it cannot mint the mismatched token the first case needs.
 *   The synthetic users are created on the test branch and removed in `afterAll`. No
 *   `describe.skipIf`: an unreachable test database fails this file instead of skipping it.
 */

import "reflect-metadata";
import crypto from "node:crypto";
import jwt from "jsonwebtoken";
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import request from "supertest";
import type { INestApplication } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { prisma } from "../../src/shared/infrastructure/database/client.js";
import { JwtService } from "../../src/shared/infrastructure/security/JwtService.js";
import { ADMIN_FORBIDDEN_ERROR } from "../../src/nest/guards/admin.guard.js";
import { checkDatabase, disconnectDatabase } from "./helpers/db.js";

const db = await checkDatabase();
if (!db.available) {
  throw new Error("Failed to reach the integration test database for the Story 48-1 guard suite");
}

const { AppModule } = await import("../../src/nest/app.module.js");
const { configureNestShellApp } = await import("../../src/nest/configure-app.js");

const ADMIN_ROUTE = "/api/v1/admin/telemetry/kpis";
const runTag = crypto.randomUUID();
const mismatchUserEmail = `story-48-1-guard-${runTag}@test.invalid`;

let app: INestApplication;
let mismatchUserId: string;

/** Sign an access token with the claims given. Mirrors `JwtService.generateAccessToken`'s env claim. */
function signClaims(
  jwtService: JwtService,
  userId: string,
  claims: { role: string; isAdmin: boolean },
) {
  return jwt.sign(
    { userId, env: process.env.APP_ENV ?? "production", ...claims },
    jwtService.JWT_ACCESS_SECRET,
    { expiresIn: "15m" },
  );
}

describe("admin guard reads role, not isAdmin, against the test database (Epic 48 / Story 48-1 AC3, DB)", () => {
  beforeAll(async () => {
    // A row whose interim flag says admin but whose role says learner: the state the guard must ignore.
    const user = await prisma.user.create({
      data: {
        email: mismatchUserEmail,
        passwordHash: "not-used",
        isAdmin: true,
        role: "LEARNER",
      },
    });
    mismatchUserId = user.id;

    app = await NestFactory.create(AppModule, { logger: false });
    configureNestShellApp(app);
    await app.init();
  });

  afterAll(async () => {
    await app?.close();
    await prisma.user.deleteMany({ where: { email: mismatchUserEmail } });
    await disconnectDatabase();
  });

  it("refuses a LEARNER-role token whose isAdmin claim is true with 403 FORBIDDEN", async () => {
    const jwtService = app.get(JwtService, { strict: false });
    const row = await prisma.user.findUniqueOrThrow({ where: { id: mismatchUserId } });
    expect(row).toMatchObject({ isAdmin: true, role: "LEARNER" });

    const token = signClaims(jwtService, mismatchUserId, { role: "LEARNER", isAdmin: true });
    const res = await request(app.getHttpServer())
      .get(ADMIN_ROUTE)
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(403);
    expect(res.body).toMatchObject({
      code: ADMIN_FORBIDDEN_ERROR.code,
      message: ADMIN_FORBIDDEN_ERROR.message,
    });
  });

  it("lets an ADMIN-role token through even when its isAdmin claim is false (guard reads role)", async () => {
    const jwtService = app.get(JwtService, { strict: false });
    const token = signClaims(jwtService, mismatchUserId, { role: "ADMIN", isAdmin: false });
    const res = await request(app.getHttpServer())
      .get(ADMIN_ROUTE)
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).not.toBe(401);
    expect(res.status).not.toBe(403);
  });
});
