/**
 * @file apps/backend/tests/integration/admin-routes-no-encrypted-pii.test.ts
 * @description DB-backed proof for Epic 48 / Story 48-3 AC4: no admin route returns the encrypted PII
 *   profile. It boots the real `AppModule` against the test database and:
 *   - enumerates every `/v1/admin/*` route (any method) from Nest controller metadata;
 *   - seeds a positive-control user whose `encryptedPiiProfile` is non-null, with a unique value;
 *   - drives every admin route with an ADMIN-role token, so the handler runs, and checks that no
 *     response body contains the `encryptedPiiProfile` field name, the column name, or the control
 *     value. Bodies that fail validation (for example a PUT with `{}`) write nothing;
 *   - proves the detector itself: it must flag the control value when that value is in a body, so a
 *     leak in any route would fail the sweep rather than pass silently.
 *
 *   The control user is removed in `afterAll`. No `describe.skipIf`: an unreachable test database
 *   fails this file instead of skipping it.
 */

import "reflect-metadata";
import crypto from "node:crypto";
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import request from "supertest";
import type { INestApplication } from "@nestjs/common";
import { RequestMethod } from "@nestjs/common";
import { METHOD_METADATA, PATH_METADATA } from "@nestjs/common/constants";
import { DiscoveryService, MetadataScanner, ModulesContainer, NestFactory } from "@nestjs/core";
import { prisma } from "../../src/shared/infrastructure/database/client.js";
import { JwtService } from "../../src/shared/infrastructure/security/JwtService.js";
import { checkDatabase, disconnectDatabase } from "./helpers/db.js";

const db = await checkDatabase();
if (!db.available) {
  throw new Error("Failed to reach the integration test database for the Story 48-3 AC4 suite");
}

const { AppModule } = await import("../../src/nest/app.module.js");
const { configureNestShellApp } = await import("../../src/nest/configure-app.js");

const GLOBAL_PREFIX = "/api";
const ADMIN_PATH_PREFIX = "/v1/admin";
const FIELD_NAMES = ["encryptedPiiProfile", "encrypted_pii_profile"];

interface EnumeratedRoute {
  method: string;
  path: string;
}

function joinPaths(...parts: string[]): string {
  const segments = parts
    .map((part) => part.replace(/^\/+|\/+$/g, ""))
    .filter((part) => part.length > 0);
  return `/${segments.join("/")}`;
}

function enumerateRoutes(discovery: DiscoveryService): EnumeratedRoute[] {
  const scanner = new MetadataScanner();
  const routes: EnumeratedRoute[] = [];
  for (const wrapper of discovery.getControllers()) {
    const { metatype, instance } = wrapper;
    if (!metatype || !instance) {
      continue;
    }
    const controllerPath =
      (Reflect.getMetadata(PATH_METADATA, metatype) as string | undefined) ?? "";
    const prototype = Object.getPrototypeOf(instance) as object;
    for (const methodName of scanner.getAllMethodNames(prototype)) {
      const handler = (instance as Record<string, unknown>)[methodName];
      if (typeof handler !== "function") {
        continue;
      }
      const methodCode: unknown = Reflect.getMetadata(METHOD_METADATA, handler);
      if (methodCode === undefined) {
        continue;
      }
      const handlerPath = (Reflect.getMetadata(PATH_METADATA, handler) as string | undefined) ?? "";
      routes.push({
        method: RequestMethod[methodCode as RequestMethod],
        path: joinPaths(controllerPath, handlerPath),
      });
    }
  }
  return routes;
}

function concretePath(path: string): string {
  return path.replace(/:[A-Za-z_]+/g, "matrix-param");
}

/** True when the serialized body carries the field name, the column name, or the control value. */
function bodyLeaksPii(body: unknown, controlValue: string): boolean {
  const serialized = JSON.stringify(body) ?? "";
  return FIELD_NAMES.some((name) => serialized.includes(name)) || serialized.includes(controlValue);
}

const adminUserId = crypto.randomUUID();
const controlEmail = `story-48-3-control-${crypto.randomUUID()}@test.invalid`;
const controlValue = `control-pii-${crypto.randomUUID()}`;

let app: INestApplication;
let adminToken: string;
let adminRoutes: EnumeratedRoute[] = [];

describe("no admin route returns the encrypted PII profile against the test database (Epic 48 / Story 48-3 AC4, DB)", () => {
  beforeAll(async () => {
    await prisma.user.create({
      data: {
        email: controlEmail,
        passwordHash: "not-used",
        encryptedPiiProfile: controlValue,
      },
    });

    app = await NestFactory.create(AppModule, { logger: false });
    configureNestShellApp(app);
    await app.init();

    adminToken = app.get(JwtService, { strict: false }).generateAccessToken(adminUserId, "ADMIN");

    const discovery = new DiscoveryService(app.get(ModulesContainer, { strict: false }));
    adminRoutes = enumerateRoutes(discovery).filter(
      (route) => route.path === ADMIN_PATH_PREFIX || route.path.startsWith(`${ADMIN_PATH_PREFIX}/`),
    );
  }, 60000);

  afterAll(async () => {
    await app?.close();
    await prisma.user.deleteMany({ where: { email: controlEmail } });
    await disconnectDatabase();
  });

  it("has a positive control: the seeded user carries a non-null encryptedPiiProfile", async () => {
    const row = await prisma.user.findUniqueOrThrow({ where: { email: controlEmail } });
    expect(row.encryptedPiiProfile).toBe(controlValue);
  });

  it("enumerates at least the known admin routes", () => {
    const keys = adminRoutes.map((route) => `${route.method} ${route.path}`).sort();
    expect(keys).toEqual(
      expect.arrayContaining([
        "GET /v1/admin/telemetry/kpis",
        "PUT /v1/admin/flags/:flagKey",
        "PUT /v1/admin/curriculum/words/:wordId/hsk-level",
        "PUT /v1/admin/curriculum/characters/:characterId/hsk-level",
        "GET /v1/admin/carryover/weight",
        "PUT /v1/admin/carryover/weight",
      ]),
    );
  });

  it("the leak detector flags the control value when it appears in a body", () => {
    expect(bodyLeaksPii({ user: { encryptedPiiProfile: controlValue } }, controlValue)).toBe(true);
    expect(bodyLeaksPii({ user: { encrypted_pii_profile: "x" } }, controlValue)).toBe(true);
    expect(bodyLeaksPii({ user: { id: "x" } }, controlValue)).toBe(false);
  });

  it("no admin route response body contains the encrypted PII profile", async () => {
    const leaks: string[] = [];
    const statuses: string[] = [];
    for (const route of adminRoutes) {
      const method = route.method.toLowerCase() as "get" | "put" | "post" | "patch" | "delete";
      const call = request(app.getHttpServer())
        [method](`${GLOBAL_PREFIX}${concretePath(route.path)}`)
        .set("Authorization", `Bearer ${adminToken}`);
      if (method !== "get" && method !== "delete") {
        call.send({});
      }
      const res = await call;
      statuses.push(`${route.method} ${route.path} -> ${res.status}`);
      if (bodyLeaksPii(res.body, controlValue)) {
        leaks.push(`${route.method} ${route.path}`);
      }
    }
    expect(statuses.length).toBe(adminRoutes.length);
    expect(leaks).toEqual([]);
  }, 60000);
});
