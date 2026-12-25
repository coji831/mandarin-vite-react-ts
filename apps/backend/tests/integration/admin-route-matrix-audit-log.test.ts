/**
 * @file apps/backend/tests/integration/admin-route-matrix-audit-log.test.ts
 * @description DB-backed proof for Epic 48 / Story 48-2. It covers the three things the story's
 *   acceptance criteria need a live database for:
 *   - the `AuditLog` table exists and accepts a row built by `buildAuditRecord`. The insert runs
 *     inside a transaction that is rolled back, so the shared test branch keeps no row;
 *   - the admin route matrix runs against the real `AppModule` with a live Prisma client: every
 *     `/v1/admin/*` route is guarded by `AdminGuard`, refuses a Learner token with 403 FORBIDDEN and
 *     refuses an anonymous request with 401;
 *   - a refused admin request writes no `AuditLog` row.
 *
 *   Gemini is stubbed at the provider (`tests/support/gemini-client-stub.ts`); the last cases assert
 *   that zero calls reached it.
 *
 *   The admin write route `PUT /v1/admin/flags/:flagKey` and its AuditLog row are proved in
 *   `admin-flag-toggle-audit.test.ts`. Curriculum edit and carryover-weight change have no route yet
 *   (see the story's Status section).
 *
 *   No `describe.skipIf`: an unreachable test database fails this file instead of skipping it.
 */

import "reflect-metadata";
import crypto from "node:crypto";
import { describe, it, expect, afterAll } from "vitest";
import request from "supertest";
import { RequestMethod } from "@nestjs/common";
import type { INestApplication } from "@nestjs/common";
import { GUARDS_METADATA, METHOD_METADATA, PATH_METADATA } from "@nestjs/common/constants";
import { Test } from "@nestjs/testing";
import { DiscoveryService, MetadataScanner, ModulesContainer } from "@nestjs/core";
import { prisma } from "../../src/shared/infrastructure/database/client.js";
import { AdminGuard, ADMIN_FORBIDDEN_ERROR } from "../../src/nest/guards/admin.guard.js";
import { buildAuditRecord } from "../../src/modules/audit/index.js";
import { JwtService } from "../../src/shared/infrastructure/security/JwtService.js";
import { checkDatabase, disconnectDatabase } from "./helpers/db.js";
import { createGeminiClientStub } from "../support/gemini-client-stub.js";

const db = await checkDatabase();
if (!db.available) {
  throw new Error("Failed to reach the integration test database for the Story 48-2 suite");
}

const { AppModule } = await import("../../src/nest/app.module.js");
const { configureNestShellApp } = await import("../../src/nest/configure-app.js");

/** Path prefix that marks a route as an admin route. */
const ADMIN_PATH_PREFIX = "/v1/admin";

/** Global prefix `configureNestShellApp` mounts every route under. */
const GLOBAL_PREFIX = "/api";

/** Reviewed admin route inventory, as `METHOD path`. A new admin route fails until reviewed here. */
const ADMIN_ROUTE_INVENTORY = [
  "GET /v1/admin/telemetry/kpis",
  "PUT /v1/admin/flags/:flagKey",
  "PUT /v1/admin/curriculum/words/:wordId/hsk-level",
  "PUT /v1/admin/curriculum/characters/:characterId/hsk-level",
  "GET /v1/admin/carryover/weight",
  "PUT /v1/admin/carryover/weight",
];

/** Reviewed admin WRITE inventory. Each write appends one AuditLog row in the same transaction. */
const ADMIN_WRITE_INVENTORY = [
  "PUT /v1/admin/flags/:flagKey",
  "PUT /v1/admin/curriculum/words/:wordId/hsk-level",
  "PUT /v1/admin/curriculum/characters/:characterId/hsk-level",
  "PUT /v1/admin/carryover/weight",
];

/** Sentinel that rolls a transaction back after the assertions have read what they need. */
const ROLLBACK = new Error("rollback: AuditLog insert test leaves no rows behind");

interface EnumeratedRoute {
  method: string;
  path: string;
  guards: unknown[];
}

function readPath(metadata: unknown, label: string): string {
  if (metadata === undefined) {
    return "";
  }
  if (typeof metadata !== "string") {
    throw new Error(`Failed to enumerate admin routes: path metadata on ${label} is not a string`);
  }
  return metadata;
}

function joinPaths(...parts: string[]): string {
  const segments = parts
    .map((part) => part.replace(/^\/+|\/+$/g, ""))
    .filter((part) => part.length > 0);
  return `/${segments.join("/")}`;
}

/** Enumerate every HTTP route the Nest app registers, from controller metadata. */
function enumerateRoutes(discovery: DiscoveryService): EnumeratedRoute[] {
  const scanner = new MetadataScanner();
  const routes: EnumeratedRoute[] = [];

  for (const wrapper of discovery.getControllers()) {
    const { metatype, instance } = wrapper;
    if (!metatype || !instance) {
      continue;
    }
    const controllerName = metatype.name;
    const controllerPath = readPath(Reflect.getMetadata(PATH_METADATA, metatype), controllerName);
    const controllerGuards: unknown[] = Reflect.getMetadata(GUARDS_METADATA, metatype) ?? [];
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
      const label = `${controllerName}.${methodName}`;
      const handlerPath = readPath(Reflect.getMetadata(PATH_METADATA, handler), label);
      const handlerGuards: unknown[] = Reflect.getMetadata(GUARDS_METADATA, handler) ?? [];
      routes.push({
        method: RequestMethod[methodCode as RequestMethod],
        path: joinPaths(controllerPath, handlerPath),
        guards: [...controllerGuards, ...handlerGuards],
      });
    }
  }

  return routes;
}

function isAdminRoute(route: Pick<EnumeratedRoute, "path">): boolean {
  return route.path === ADMIN_PATH_PREFIX || route.path.startsWith(`${ADMIN_PATH_PREFIX}/`);
}

function adminRoutesMissingGuard(routes: EnumeratedRoute[], guard: unknown): EnumeratedRoute[] {
  return routes.filter((route) => isAdminRoute(route) && !route.guards.includes(guard));
}

function concretePath(path: string): string {
  return path.replace(/:[A-Za-z_]+/g, "matrix-param");
}

function sendRoute(
  server: Parameters<typeof request>[0],
  route: EnumeratedRoute,
  token?: string,
): request.Test {
  const url = `${GLOBAL_PREFIX}${concretePath(route.path)}`;
  const method = route.method.toLowerCase() as "get" | "post" | "put" | "patch" | "delete";
  const call = request(server)[method](url);
  if (token !== undefined) {
    call.set("Authorization", `Bearer ${token}`);
  }
  if (method !== "get" && method !== "delete") {
    call.send({});
  }
  return call;
}

// ── Boot the real shell against the test database ─────────────────────────

// Gemini is stubbed (Epic 48 / Story 48-2): no boot-time external probe, and the GeminiClient
// provider is overridden so a call that reaches it is counted and refused.
process.env.HEALTH_PROBE_EXTERNAL_ENABLED = "false";
const { GeminiClient } = await import("../../src/shared/infrastructure/external/GeminiClient.js");
const geminiStub = createGeminiClientStub();
const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
  .overrideProvider(GeminiClient)
  .useValue(geminiStub)
  .compile();
const app: INestApplication = moduleRef.createNestApplication({ logger: false });
configureNestShellApp(app);
await app.init();

// `DiscoveryService` is not a root provider, so it is built over the module container.
const discovery = new DiscoveryService(app.get(ModulesContainer, { strict: false }));
const routes = enumerateRoutes(discovery);
const adminRoutes = routes.filter(isAdminRoute);
const adminRouteLabel = (route: EnumeratedRoute) => `${route.method} ${route.path}`;

/** A synthetic Learner. The auth guard reads only the token, so no User row is needed. */
const learnerUserId = crypto.randomUUID();
const learnerToken = app
  .get(JwtService, { strict: false })
  .generateAccessToken(learnerUserId, "LEARNER");
const httpServer = app.getHttpServer();

describe("admin routes and AuditLog against the test database (Epic 48 / Story 48-2, DB)", () => {
  afterAll(async () => {
    await app.close();
    await disconnectDatabase();
  });

  it("has an AuditLog table with the columns the audit record writes", async () => {
    const rows = await prisma.$queryRaw<{ column_name: string }[]>`
      SELECT column_name FROM information_schema.columns
      WHERE table_schema = current_schema() AND table_name = 'AuditLog'`;
    expect(rows.map((row) => row.column_name).sort()).toEqual([
      "action",
      "actor_user_id",
      "details",
      "id",
      "occurred_at",
      "target_id",
      "target_type",
    ]);
  });

  it("accepts a row built by buildAuditRecord and reads it back, then rolls it back", async () => {
    const actorUserId = crypto.randomUUID();
    const record = buildAuditRecord({
      actorUserId,
      action: "FLAG_TOGGLE",
      targetType: "feature_flag",
      targetId: "bridge_enabled",
      occurredAt: new Date("2026-12-23T12:00:00.000Z"),
      details: { isEnabled: true, previousIsEnabled: false },
    });

    let readBack:
      | {
          actorUserId: string;
          action: string;
          targetType: string;
          targetId: string | null;
          occurredAt: Date;
          details: unknown;
        }
      | undefined;
    await prisma
      .$transaction(async (tx) => {
        const created = await tx.auditLog.create({
          data: {
            actorUserId: record.actorUserId,
            action: record.action,
            targetType: record.targetType,
            targetId: record.targetId,
            details: record.details ?? undefined,
            occurredAt: record.occurredAt,
          },
        });
        readBack = await tx.auditLog.findUniqueOrThrow({ where: { id: created.id } });
        throw ROLLBACK;
      })
      .catch((err: unknown) => {
        if (err !== ROLLBACK) throw err;
      });

    expect(readBack).toMatchObject({
      actorUserId,
      action: "FLAG_TOGGLE",
      targetType: "feature_flag",
      targetId: "bridge_enabled",
      details: { isEnabled: true, previousIsEnabled: false },
    });
    expect(readBack?.occurredAt.toISOString()).toBe("2026-12-23T12:00:00.000Z");
    expect(await prisma.auditLog.count({ where: { actorUserId } })).toBe(0);
  });

  it("enumerates the admin routes the app serves, matching the reviewed inventory", () => {
    // Set equality: route registration order follows module import order, which is not semantic.
    expect([...adminRoutes.map(adminRouteLabel)].sort()).toEqual([...ADMIN_ROUTE_INVENTORY].sort());
  });

  it("is deny-by-default: every admin route carries AdminGuard", () => {
    expect(adminRoutesMissingGuard(routes, AdminGuard).map(adminRouteLabel)).toEqual([]);
  });

  it.each(adminRoutes.map((route) => [adminRouteLabel(route), route] as const))(
    "refuses a Learner token on %s with 403 FORBIDDEN",
    async (_label, route) => {
      const res = await sendRoute(httpServer, route, learnerToken);
      expect(res.status).toBe(403);
      expect(res.body.code).toBe(ADMIN_FORBIDDEN_ERROR.code);
      expect(res.body.message).toBe(ADMIN_FORBIDDEN_ERROR.message);
    },
  );

  it.each(adminRoutes.map((route) => [adminRouteLabel(route), route] as const))(
    "refuses an anonymous request on %s with 401",
    async (_label, route) => {
      const res = await sendRoute(httpServer, route);
      expect(res.status).toBe(401);
    },
  );

  it("writes no AuditLog row for a refused admin request", async () => {
    const totalBefore = await prisma.auditLog.count();
    for (const route of adminRoutes) {
      const res = await sendRoute(httpServer, route, learnerToken);
      expect(res.status).toBe(403);
    }
    expect(await prisma.auditLog.count()).toBe(totalBefore);
    expect(await prisma.auditLog.count({ where: { actorUserId: learnerUserId } })).toBe(0);
  });

  it("resolves the GeminiClient provider to the stub, so the zero-call count below is meaningful", () => {
    expect(app.get(GeminiClient, { strict: false })).toBe(geminiStub);
  });

  it("sends zero calls to the Gemini endpoint across boot and every matrix request", () => {
    expect(geminiStub.callCount()).toBe(0);
  });
});
