/**
 * @file apps/backend/tests/integration/admin-study-write-refusal.test.ts
 * @description DB-backed proof for Epic 48 / Story 48-2 AC1 (admin half): an ADMIN-role token cannot
 *   mutate personal study state. It boots the real `AppModule` against the test database and:
 *   - enumerates every write route (POST, PUT, PATCH, DELETE) from Nest controller metadata;
 *   - requires each non-admin write route to be classified, either as a STUDY write (learner state,
 *     guarded by `DenyAdminStudyWriteGuard`) or as an exclusion with a stated reason. A new write
 *     route fails this suite until it is reviewed here;
 *   - drives every STUDY write route with an ADMIN-role token and expects 403 FORBIDDEN with the
 *     guard's message, before any handler or repository runs;
 *   - drives every STUDY write route with a LEARNER-role token and expects the guard NOT to refuse
 *     (positive control: the 403 comes from the role, not from broken routing).
 *
 *   The admin refusal happens before the handler, so a refused request writes nothing. The learner
 *   positive control sends an empty body; the handlers reject that with validation before any write.
 *   The tokens are signed with the same secret and env claim `JwtService` uses. No `describe.skipIf`:
 *   an unreachable test database fails this file instead of skipping it.
 *
 *   The bridge routes sit behind `bridge_enabled`, and a missing row evaluates OFF (404 before the guard).
 *   This suite therefore sets `bridge_enabled` ON in `beforeAll` and restores its prior state in `afterAll`,
 *   so the result does not depend on what an earlier suite left on the test branch.
 */

import "reflect-metadata";
import crypto from "node:crypto";
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import request from "supertest";
import type { INestApplication } from "@nestjs/common";
import { RequestMethod } from "@nestjs/common";
import { GUARDS_METADATA, METHOD_METADATA, PATH_METADATA } from "@nestjs/common/constants";
import { DiscoveryService, MetadataScanner, ModulesContainer, NestFactory } from "@nestjs/core";
import { prisma } from "../../src/shared/infrastructure/database/client.js";
import { JwtService } from "../../src/shared/infrastructure/security/JwtService.js";
import {
  DenyAdminStudyWriteGuard,
  DENY_ADMIN_STUDY_WRITE_ERROR,
} from "../../src/nest/guards/deny-admin-study-write.guard.js";
import { checkDatabase, disconnectDatabase } from "./helpers/db.js";

const db = await checkDatabase();
if (!db.available) {
  throw new Error(
    "Failed to reach the integration test database for the Story 48-2 study-write suite",
  );
}

const { AppModule } = await import("../../src/nest/app.module.js");
const { configureNestShellApp } = await import("../../src/nest/configure-app.js");

const GLOBAL_PREFIX = "/api";
const WRITE_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);

/** Learner write routes that mutate personal study state. Each must carry the guard. */
const STUDY_WRITE_INVENTORY = [
  "POST /v1/assistant/explain",
  "POST /v1/assistant/feedback",
  "POST /v1/assistant/generate/content",
  "POST /v1/assistant/turns",
  "PUT /v1/assistant/nudge-preference",
  "POST /v1/bridge/confirm",
  "POST /v1/bridge/items/:bridge_item_id/complete",
  "POST /v1/exam-prep/mocks/start",
  "POST /v1/exam-prep/mocks/submit",
  "POST /v1/exam-prep/predictions",
  "POST /v1/exam-prep/summaries",
  "POST /v1/goal-router/decisions",
  "PUT /v1/hsk/goal",
  "POST /v1/mnemonics/:character",
  "PUT /v1/mnemonics/:character",
  "DELETE /v1/mnemonics/:character",
  "POST /v1/quick-test/submit",
  "POST /v1/quick-test/undo",
  "PUT /v1/preferences/first-run",
  "PUT /v1/preferences/focus",
  "PUT /v1/preferences/script",
  "PUT /v1/progression/foundation-progress/:sectionId",
  "PUT /v1/progression/phase-gate",
  "POST /v1/progression/pivot-preview/acknowledge",
  "PUT /v1/progression/radical-progress/:radicalId",
  "POST /v1/quiz/attempts",
  "POST /v1/quiz/attempts/:id/answers",
  "PUT /v1/quiz/attempts/:id/complete",
  "POST /v1/quiz/feedback",
  "POST /v1/readers/generate",
  "POST /v1/readers/words/:wordId/save",
  "POST /v1/readers/words/:wordId/reveal",
  "PUT /v1/readers/sessions/:passageId",
  "POST /v1/readers/sessions/:passageId/complete",
  "POST /v1/readers/bookmarks",
  "DELETE /v1/readers/bookmarks/by-passage/:passageId",
  "POST /v1/review/result",
  "PUT /v1/session/run",
  "DELETE /v1/session/run",
  "POST /v1/study/handwriting/rate",
  "POST /v1/study/typing/verify",
  "POST /v1/speaking/log",
  "PUT /v1/speaking/target",
  "POST /v1/speaking/attempts",
  "POST /v1/speaking/words",
  "POST /v1/tone-gate/attempts",
];

/** Non-admin write routes that are NOT study writes, each with the reason it is excluded. */
const NON_STUDY_WRITE_EXCLUSIONS: Record<string, string> = {
  "POST /v1/auth/register": "identity: account creation, not study state",
  "POST /v1/auth/login": "identity: session issue, not study state; an admin must still sign in",
  "POST /v1/auth/refresh": "identity: session refresh, not study state",
  "POST /v1/auth/logout": "identity: session end, not study state",
  "POST /v1/client-errors": "observability: client error ingest, not study state",
  "POST /v1/tts":
    "content: TTS audio read-through with a per-request quota ledger, not study state",
  "POST /v1/readers/passages/:id/audio":
    "content: shared passage audio read-through (cache-first), not study state",
};

/**
 * The exclusion keys, pinned a second time by set equality (Epic 48 / Story 48-2 decision
 * 2026-12-23). A new exclusion must be added here as well as above, so it is a reviewed change.
 */
const PINNED_NON_STUDY_WRITE_EXCLUSIONS = [
  "POST /v1/auth/register",
  "POST /v1/auth/login",
  "POST /v1/auth/refresh",
  "POST /v1/auth/logout",
  "POST /v1/client-errors",
  "POST /v1/tts",
  "POST /v1/readers/passages/:id/audio",
];

const ADMIN_PATH_PREFIX = "/v1/admin";
const DENY_MESSAGE = DENY_ADMIN_STUDY_WRITE_ERROR.message;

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
    throw new Error(`Failed to enumerate write routes: path metadata on ${label} is not a string`);
  }
  return metadata;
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

function routeKey(route: Pick<EnumeratedRoute, "method" | "path">): string {
  return `${route.method} ${route.path}`;
}

function concretePath(path: string): string {
  return path.replace(/:[A-Za-z_]+/g, "matrix-param");
}

function sendWrite(server: Parameters<typeof request>[0], route: EnumeratedRoute, token: string) {
  const url = `${GLOBAL_PREFIX}${concretePath(route.path)}`;
  const method = route.method.toLowerCase() as "post" | "put" | "patch" | "delete";
  const call = request(server)[method](url).set("Authorization", `Bearer ${token}`);
  if (method !== "delete") {
    call.send({});
  }
  return call;
}

const adminUserId = crypto.randomUUID();
const learnerUserId = crypto.randomUUID();

const BRIDGE_FLAG_KEY = "bridge_enabled";

let app: INestApplication;
let adminToken: string;
let learnerToken: string;
let allWriteRoutes: EnumeratedRoute[] = [];
let priorBridgeFlag: {
  isEnabled: boolean;
  rolloutCohort: string[];
  updatedByAdminId: string | null;
} | null = null;
/** True only once the prior-state read has resolved. A thrown read leaves `priorBridgeFlag` null, which must not mean "row absent". */
let priorBridgeFlagRead = false;

/** Puts `bridge_enabled` ON for every learner so the bridge routes reach the admin guard. */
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

describe("admin tokens cannot mutate personal study state against the test database (Epic 48 / Story 48-2 AC1, DB)", () => {
  beforeAll(async () => {
    priorBridgeFlag = await prisma.featureFlag.findUnique({
      where: { flagKey: BRIDGE_FLAG_KEY },
      select: { isEnabled: true, rolloutCohort: true, updatedByAdminId: true },
    });
    priorBridgeFlagRead = true;
    await setBridgeFlagOn();

    app = await NestFactory.create(AppModule, { logger: false });
    configureNestShellApp(app);
    await app.init();

    const jwt = app.get(JwtService, { strict: false });
    adminToken = jwt.generateAccessToken(adminUserId, "ADMIN");
    learnerToken = jwt.generateAccessToken(learnerUserId, "LEARNER");

    const discovery = new DiscoveryService(app.get(ModulesContainer, { strict: false }));
    allWriteRoutes = enumerateRoutes(discovery).filter(
      (route) => WRITE_METHODS.has(route.method) && !route.path.startsWith(ADMIN_PATH_PREFIX),
    );
  }, 60000);

  afterAll(async () => {
    try {
      await app?.close();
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

  it("classifies every non-admin write route as a study write or a named exclusion", () => {
    const derived = allWriteRoutes.map(routeKey).sort();
    const classified = [
      ...STUDY_WRITE_INVENTORY,
      ...Object.keys(NON_STUDY_WRITE_EXCLUSIONS),
    ].sort();
    const unclassified = derived.filter((key) => !classified.includes(key));
    const missing = classified.filter((key) => !derived.includes(key));

    expect(unclassified, "write routes not yet classified in this suite").toEqual([]);
    expect(missing, "classified routes that no longer exist").toEqual([]);
    for (const [key, reason] of Object.entries(NON_STUDY_WRITE_EXCLUSIONS)) {
      expect(reason.length, `exclusion ${key} needs a reason`).toBeGreaterThan(0);
    }
  });

  it("pins the exclusion list by set equality, so a new exclusion is a reviewed change", () => {
    expect(Object.keys(NON_STUDY_WRITE_EXCLUSIONS).sort()).toEqual(
      [...PINNED_NON_STUDY_WRITE_EXCLUSIONS].sort(),
    );
  });

  it("guards every study write route with DenyAdminStudyWriteGuard", () => {
    const unguarded = allWriteRoutes
      .filter((route) => STUDY_WRITE_INVENTORY.includes(routeKey(route)))
      .filter((route) => !route.guards.includes(DenyAdminStudyWriteGuard))
      .map(routeKey);
    expect(unguarded).toEqual([]);
  });

  it.each(STUDY_WRITE_INVENTORY)(
    "refuses an ADMIN-role token with 403 on %s",
    async (key) => {
      const route = allWriteRoutes.find((candidate) => routeKey(candidate) === key);
      expect(route, `route ${key} is enumerated`).toBeDefined();
      const res = await sendWrite(app.getHttpServer(), route!, adminToken);

      expect(res.status).toBe(403);
      expect(res.body).toMatchObject({
        code: DENY_ADMIN_STUDY_WRITE_ERROR.code,
        message: DENY_MESSAGE,
      });
    },
    60000,
  );

  it.each(STUDY_WRITE_INVENTORY)(
    "does not refuse a LEARNER-role token on the guard for %s",
    async (key) => {
      const route = allWriteRoutes.find((candidate) => routeKey(candidate) === key);
      expect(route, `route ${key} is enumerated`).toBeDefined();
      const res = await sendWrite(app.getHttpServer(), route!, learnerToken);

      expect(res.body?.message).not.toBe(DENY_MESSAGE);
    },
    60000,
  );
});
