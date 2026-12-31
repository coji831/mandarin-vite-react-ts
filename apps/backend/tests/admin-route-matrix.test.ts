/**
 * @file apps/backend/tests/admin-route-matrix.test.ts
 * @description Epic 48 / Story 48-2: the admin route matrix. It boots the real NestJS shell
 *   (`AppModule`), ENUMERATES every HTTP route the app serves from Nest's own metadata (not from a
 *   hand-kept list), and drives one assertion set per admin route:
 *   - deny-by-default: a route under `/v1/admin` without `AdminGuard` fails the matrix;
 *   - a Learner token is refused with 403 FORBIDDEN;
 *   - an anonymous request is refused with 401;
 *   - the admin surface is read-only (no admin write route exists yet).
 *
 *   Because the cases are generated from the enumeration, a new `/v1/admin` route is tested the
 *   moment it is mounted. The reviewed inventory below also fails when a new admin route appears,
 *   so the reviewer must confirm it.
 *
 *   HERMETIC: no database is queried. A Learner or anonymous request is refused by the auth or admin
 *   guard before any controller or repository runs. `REDIS_URL` is emptied (no-op cache) and the JWT
 *   secrets come from `tests/setup.ts`.
 *
 *   GEMINI STUBBED (Epic 48 / Story 48-2): the `GeminiClient` provider is overridden with a stub
 *   (`tests/support/gemini-client-stub.ts`), and the boot-time external health probe is disabled with
 *   `HEALTH_PROBE_EXTERNAL_ENABLED=false`. The last case asserts that zero calls reached the stub.
 */

process.env.REDIS_URL = process.env.REDIS_URL ?? ""; // no-op cache, as in auth-guards-parity
process.env.HEALTH_PROBE_EXTERNAL_ENABLED = "false"; // no boot-time Gemini probe (GeminiService.healthCheck)

import "reflect-metadata";
import { describe, it, expect, afterAll } from "vitest";
import request from "supertest";
import { Test } from "@nestjs/testing";
import { RequestMethod } from "@nestjs/common";
import { GUARDS_METADATA, METHOD_METADATA, PATH_METADATA } from "@nestjs/common/constants";
import type { INestApplication } from "@nestjs/common";
import { DiscoveryService, MetadataScanner, ModulesContainer } from "@nestjs/core";
import { AdminGuard, ADMIN_FORBIDDEN_ERROR } from "../src/nest/guards/admin.guard.js";
import { AuthGuard } from "../src/nest/guards/auth-guard.js";
import { createGeminiClientStub } from "./support/gemini-client-stub.js";

const { AppModule } = await import("../src/nest/app.module.js");
const { configureNestShellApp } = await import("../src/nest/configure-app.js");
const { JwtService } = await import("../src/shared/infrastructure/security/JwtService.js");
const { GeminiClient } = await import("../src/shared/infrastructure/external/GeminiClient.js");
// These two create database partitions when the app boots.
const { ActivityRetentionService } =
  await import("../src/modules/activity/services/ActivityRetentionService.js");
const { AICallRetentionService } =
  await import("../src/modules/ai/services/ai-call-retention.service.js");

/** Path prefix that marks a route as an admin route. */
export const ADMIN_PATH_PREFIX = "/v1/admin";

/** Global prefix `configureNestShellApp` mounts every route under. */
const GLOBAL_PREFIX = "/api";

/**
 * Reviewed admin route inventory, as `METHOD path`. The matrix enumerates the live app; this list
 * is the reviewer's confirmation. A new `/v1/admin/*` route fails until it is added here.
 */
export const ADMIN_ROUTE_INVENTORY = [
  "GET /v1/admin/telemetry/kpis",
  "PUT /v1/admin/flags/:flagKey",
  "PUT /v1/admin/curriculum/words/:wordId/hsk-level",
  "PUT /v1/admin/curriculum/characters/:characterId/hsk-level",
  "GET /v1/admin/carryover/weight",
  "PUT /v1/admin/carryover/weight",
];

/**
 * Reviewed admin WRITE inventory, as `METHOD path`. Each write appends an AuditLog row (who, when,
 * what) in the same transaction. A new admin write fails until it is added here and audited.
 */
export const ADMIN_WRITE_INVENTORY = [
  "PUT /v1/admin/flags/:flagKey",
  "PUT /v1/admin/curriculum/words/:wordId/hsk-level",
  "PUT /v1/admin/curriculum/characters/:characterId/hsk-level",
  "PUT /v1/admin/carryover/weight",
];

export interface EnumeratedRoute {
  /** HTTP method name, e.g. `GET`. */
  method: string;
  /** Route path without the global prefix, e.g. `/v1/admin/telemetry/kpis`. */
  path: string;
  /** Guard classes applied to the handler, controller-level first. */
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

/**
 * Enumerate every HTTP route the Nest app registers, from controller metadata. A method is a route
 * when it carries Nest's `METHOD_METADATA` (set by `@Get`, `@Post`, and so on).
 */
export function enumerateRoutes(discovery: DiscoveryService): EnumeratedRoute[] {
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

/** True for a route under `/v1/admin` (the prefix itself or any path beneath it). */
export function isAdminRoute(route: Pick<EnumeratedRoute, "path">): boolean {
  return route.path === ADMIN_PATH_PREFIX || route.path.startsWith(`${ADMIN_PATH_PREFIX}/`);
}

/** The admin routes that do not carry `guard`. Empty means every admin route is guarded. */
export function adminRoutesMissingGuard(
  routes: EnumeratedRoute[],
  guard: unknown,
): EnumeratedRoute[] {
  return routes.filter((route) => isAdminRoute(route) && !route.guards.includes(guard));
}

/** Replace `:param` segments with a placeholder value so the request path is concrete. */
function concretePath(path: string): string {
  return path.replace(/:[A-Za-z_]+/g, "matrix-param");
}

/** Send one request to a route, authenticated with `token` or anonymously when it is undefined. */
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

// ── Boot the real shell and enumerate it ───────────────────────────────────

const geminiStub = createGeminiClientStub();
const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
  .overrideProvider(GeminiClient)
  .useValue(geminiStub)
  .overrideProvider(ActivityRetentionService)
  .useValue({})
  .overrideProvider(AICallRetentionService)
  .useValue({})
  .compile();
const app: INestApplication = moduleRef.createNestApplication({ logger: false });
configureNestShellApp(app);
await app.init();

// `DiscoveryService` is not a root provider, so it is built over the module container (the same
// container Nest's own `DiscoveryService` reads from).
const discovery = new DiscoveryService(app.get(ModulesContainer, { strict: false }));
const routes = enumerateRoutes(discovery);
const adminRoutes = routes.filter(isAdminRoute);
const learnerToken = app
  .get(JwtService, { strict: false })
  .generateAccessToken("learner-matrix-1", "LEARNER");
const adminRouteLabel = (route: EnumeratedRoute) => `${route.method} ${route.path}`;

describe("admin route matrix (Epic 48 / Story 48-2)", () => {
  afterAll(async () => {
    await app.close();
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
      const res = await sendRoute(app.getHttpServer(), route, learnerToken);
      expect(res.status).toBe(403);
      expect(res.body.code).toBe(ADMIN_FORBIDDEN_ERROR.code);
      expect(res.body.message).toBe(ADMIN_FORBIDDEN_ERROR.message);
    },
  );

  it.each(adminRoutes.map((route) => [adminRouteLabel(route), route] as const))(
    "refuses an anonymous request on %s with 401",
    async (_label, route) => {
      const res = await sendRoute(app.getHttpServer(), route);
      expect(res.status).toBe(401);
    },
  );

  it("admin writes are exactly the reviewed write inventory, so no admin write reaches study state", () => {
    expect(adminRoutes.filter((route) => route.method !== "GET").map(adminRouteLabel)).toEqual(
      ADMIN_WRITE_INVENTORY,
    );
  });

  it("the deny-by-default check fails a synthetic admin route that lacks AdminGuard", () => {
    const unguarded: EnumeratedRoute[] = [
      { method: "GET", path: "/v1/admin/unguarded", guards: [AuthGuard] },
    ];
    expect(adminRoutesMissingGuard(unguarded, AdminGuard)).toEqual(unguarded);
  });

  it("resolves the GeminiClient provider to the stub, so the zero-call count below is meaningful", () => {
    expect(app.get(GeminiClient, { strict: false })).toBe(geminiStub);
  });

  it("sends zero calls to the Gemini endpoint across boot and every matrix request", () => {
    expect(geminiStub.callCount()).toBe(0);
  });
});
