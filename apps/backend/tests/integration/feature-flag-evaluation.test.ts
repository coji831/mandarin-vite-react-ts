/**
 * @file apps/backend/tests/integration/feature-flag-evaluation.test.ts
 * @description DB-backed proof for Epic 48 / Story 48-4 release feature flags. It runs the real
 *   `FeatureFlag` table, the real `ReleaseFlagEvaluator` and `ReleaseFlagGuard` (through a probe route
 *   in a Nest app with `GuardsModule` and `ReleaseFlagsModule`), and the real Prisma client:
 *   - the `FeatureFlag` table exists with the columns the release store needs;
 *   - a flag with no row evaluates to OFF, for a signed-in learner;
 *   - a guest is OFF on an off-policy key, even when the flag is on for every learner; on the
 *     follow key `bridge_enabled` a guest reads the row value (ON for everyone, OFF when disabled);
 *   - a signed-in learner in the rollout is ON (positive control for the cases above);
 *   - a flag that is OFF refuses a signed-in learner, even when the request carries client-supplied
 *     "on" values (header, query, body, cookie);
 *   - a flag whose row cannot be read fails closed (OFF, 404 at the route), then recovers.
 *
 *   The flag row is written to the test branch. The suite restores the key's prior state in
 *   `afterAll`. No `describe.skipIf`: an unreachable test database fails the suite.
 */

import "reflect-metadata";
import crypto from "node:crypto";
import { describe, it, expect, beforeAll, afterAll, vi } from "vitest";
import request from "supertest";
import { Controller, HttpCode, Post, UseGuards } from "@nestjs/common";
import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { prisma } from "../../src/shared/infrastructure/database/client.js";
import { GuardsModule } from "../../src/nest/guards/guards.module.js";
import { OptionalAuthGuard } from "../../src/nest/guards/optional-auth.guard.js";
import { JwtService } from "../../src/shared/infrastructure/security/JwtService.js";
import {
  RequireReleaseFlag,
  ReleaseFlagEvaluator,
  ReleaseFlagGuard,
  ReleaseFlagsModule,
  type ReleaseFlagKey,
} from "../../src/modules/release-flags/index.js";
import { ReleaseFlagRepository } from "../../src/modules/release-flags/repositories/release-flag.repository.js";
import { checkDatabase, disconnectDatabase } from "./helpers/db.js";

const db = await checkDatabase();
if (!db.available) {
  throw new Error("Failed to reach the integration test database for the Story 48-4 suite");
}

/** The flag under test. Any closed-set key works; the suite restores its prior state afterwards. */
const FLAG: ReleaseFlagKey = "bridge_enabled";
const PROBE_PATH = "/v1/release-flag-probe/bridge";

/**
 * A guest-OFF key for the guest-refusal case. `bridge_enabled` is guest policy `follow` (decision
 * 2026-12-23), so a guest reads its row value there; the refusal case needs an `off` key.
 */
const GUEST_OFF_FLAG: ReleaseFlagKey = "writing_surface_enabled";
const GUEST_OFF_PATH = "/v1/release-flag-probe/writing";

/** Probe route gated by the release flag, with the auth guard that sets `req.user` for signed-in users. */
@Controller()
class BridgeProbeController {
  @Post(PROBE_PATH)
  @HttpCode(200)
  @UseGuards(OptionalAuthGuard, ReleaseFlagGuard)
  @RequireReleaseFlag(FLAG)
  open(): { surface: "bridge" } {
    return { surface: "bridge" };
  }

  @Post(GUEST_OFF_PATH)
  @HttpCode(200)
  @UseGuards(OptionalAuthGuard, ReleaseFlagGuard)
  @RequireReleaseFlag(GUEST_OFF_FLAG)
  writing(): { surface: "writing" } {
    return { surface: "writing" };
  }
}

/** A synthetic learner, in the rollout cohort only when a test says so. */
const learnerUserId = crypto.randomUUID();
const otherUserId = crypto.randomUUID();

interface PriorFlagState {
  isEnabled: boolean;
  rolloutCohort: string[];
  updatedByAdminId: string | null;
}

let priorState: PriorFlagState | null = null;
let priorGuestOffState: PriorFlagState | null = null;
let app: INestApplication;
let learnerToken: string;

async function setFlag(isEnabled: boolean, rolloutCohort: string[] = []): Promise<void> {
  await prisma.featureFlag.upsert({
    where: { flagKey: FLAG },
    create: { flagKey: FLAG, isEnabled, rolloutCohort },
    update: { isEnabled, rolloutCohort },
  });
}

async function setGuestOffFlag(isEnabled: boolean, rolloutCohort: string[] = []): Promise<void> {
  await prisma.featureFlag.upsert({
    where: { flagKey: GUEST_OFF_FLAG },
    create: { flagKey: GUEST_OFF_FLAG, isEnabled, rolloutCohort },
    update: { isEnabled, rolloutCohort },
  });
}

async function removeFlag(): Promise<void> {
  await prisma.featureFlag.deleteMany({ where: { flagKey: FLAG } });
}

function postProbe(
  token: string | undefined,
  extra: (call: request.Test) => request.Test = (call) => call,
  path: string = PROBE_PATH,
): request.Test {
  const call = request(app.getHttpServer()).post(path);
  if (token !== undefined) {
    call.set("Authorization", `Bearer ${token}`);
  }
  return extra(call).send({});
}

describe("release feature flags against the test database (Epic 48 / Story 48-4, DB)", () => {
  beforeAll(async () => {
    priorState = await prisma.featureFlag.findUnique({ where: { flagKey: FLAG } });
    priorGuestOffState = await prisma.featureFlag.findUnique({
      where: { flagKey: GUEST_OFF_FLAG },
    });
    await removeFlag();

    const moduleRef = await Test.createTestingModule({
      imports: [GuardsModule, ReleaseFlagsModule],
      controllers: [BridgeProbeController],
    }).compile();
    app = moduleRef.createNestApplication({ logger: false });
    await app.init();

    learnerToken = app
      .get(JwtService, { strict: false })
      .generateAccessToken(learnerUserId, "LEARNER");
  });

  afterAll(async () => {
    await app?.close();
    await removeFlag();
    if (priorState) {
      await setFlag(priorState.isEnabled, priorState.rolloutCohort);
    }
    if (priorGuestOffState) {
      await setGuestOffFlag(priorGuestOffState.isEnabled, priorGuestOffState.rolloutCohort);
    } else {
      await prisma.featureFlag.deleteMany({ where: { flagKey: GUEST_OFF_FLAG } });
    }
    await disconnectDatabase();
  });

  it("has a FeatureFlag table with the release store columns", async () => {
    const rows = await prisma.$queryRaw<{ column_name: string }[]>`
      SELECT column_name FROM information_schema.columns
      WHERE table_schema = current_schema() AND table_name = 'FeatureFlag'`;
    expect(rows.map((row) => row.column_name)).toEqual(
      expect.arrayContaining(["flag_key", "is_enabled", "rollout_cohort", "updated_by_admin_id"]),
    );
  });

  it("evaluates a flag with no row to OFF for a signed-in learner", async () => {
    await removeFlag();
    expect(await app.get(ReleaseFlagEvaluator).isEnabled(FLAG, { userId: learnerUserId })).toBe(
      false,
    );
    expect((await postProbe(learnerToken)).status).toBe(404);
  });

  it("evaluates a guest to OFF on an off-policy key even when the flag is on for every learner", async () => {
    await setGuestOffFlag(true, []);
    expect(await app.get(ReleaseFlagEvaluator).isEnabled(GUEST_OFF_FLAG, { userId: null })).toBe(
      false,
    );
    expect((await postProbe(undefined, undefined, GUEST_OFF_PATH)).status).toBe(404);
  });

  it("evaluates a guest on the follow key (bridge) to the row value: ON when enabled for every learner", async () => {
    await setFlag(true, []);
    expect(await app.get(ReleaseFlagEvaluator).isEnabled(FLAG, { userId: null })).toBe(true);
    expect((await postProbe(undefined)).status).toBe(200);
  });

  it("evaluates a guest on the follow key (bridge) to OFF when the row is OFF", async () => {
    await setFlag(false, []);
    expect(await app.get(ReleaseFlagEvaluator).isEnabled(FLAG, { userId: null })).toBe(false);
    expect((await postProbe(undefined)).status).toBe(404);
  });

  it("evaluates a signed-in learner to ON when the flag is on with an empty cohort", async () => {
    await setFlag(true, []);
    expect(await app.get(ReleaseFlagEvaluator).isEnabled(FLAG, { userId: learnerUserId })).toBe(
      true,
    );
    expect((await postProbe(learnerToken)).status).toBe(200);
  });

  it("gates a signed-in learner by the rollout cohort", async () => {
    const evaluator = app.get(ReleaseFlagEvaluator);

    await setFlag(true, [otherUserId]);
    expect(await evaluator.isEnabled(FLAG, { userId: learnerUserId })).toBe(false);
    expect((await postProbe(learnerToken)).status).toBe(404);

    await setFlag(true, [learnerUserId]);
    expect(await evaluator.isEnabled(FLAG, { userId: learnerUserId })).toBe(true);
    expect((await postProbe(learnerToken)).status).toBe(200);
  });

  it("refuses a signed-in learner when the flag is off, even with client-supplied on values", async () => {
    await setFlag(false, []);
    expect(await app.get(ReleaseFlagEvaluator).isEnabled(FLAG, { userId: learnerUserId })).toBe(
      false,
    );

    const res = await postProbe(learnerToken, (call) =>
      call
        .set("x-release-flag", "on")
        .set("x-release-flag-bridge", "true")
        .set("Cookie", `${FLAG}=true; isEnabled=true`)
        .query({ [FLAG]: "true", isEnabled: "true" })
        .send({ [FLAG]: true, isEnabled: true, is_enabled: true, userId: learnerUserId }),
    );
    expect(res.status).toBe(404);
  });

  it("fails closed when the flag row cannot be read, then recovers when it can", async () => {
    await setFlag(true, []);
    const readSpy = vi
      .spyOn(ReleaseFlagRepository.prototype, "findByKey")
      .mockRejectedValue(new Error("simulated flag read failure"));
    try {
      expect(await app.get(ReleaseFlagEvaluator).isEnabled(FLAG, { userId: learnerUserId })).toBe(
        false,
      );
      expect((await postProbe(learnerToken)).status).toBe(404);
    } finally {
      readSpy.mockRestore();
    }

    expect((await postProbe(learnerToken)).status).toBe(200);
  });
});
