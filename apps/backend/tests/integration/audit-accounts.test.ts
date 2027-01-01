/**
 * @file apps/backend/tests/integration/audit-accounts.test.ts
 * @description Real-Postgres test for the audit account reset (`scripts/database/audit-accounts.ts`):
 *   the guard refuses a remote target, and two resets in a row give the same learner states.
 */
import { describe, it, expect, afterAll } from "vitest";
import {
  AUDIT_ACCOUNTS,
  assertAuditSeedAllowed,
  resetAuditAccounts,
} from "../../scripts/database/audit-accounts.js";
import { ProgressSummaryRepository } from "../../src/modules/progress/repositories/ProgressSummaryRepository.js";
import { PivotRepository } from "../../src/modules/pivot/repositories/PivotRepository.js";
import { prisma } from "../../src/shared/infrastructure/database/client.js";
import { getDatabaseUrl } from "./helpers/db.js";

describe("assertAuditSeedAllowed", () => {
  const local = "postgresql://app:app@localhost:5432/app";
  const remote = "postgresql://app:app@db.example.com:5432/app";

  it("allows a local development target", () => {
    expect(() => assertAuditSeedAllowed({ NODE_ENV: "development" }, local)).not.toThrow();
  });

  it("refuses a remote target and a production environment", () => {
    expect(() => assertAuditSeedAllowed({ NODE_ENV: "development" }, remote)).toThrow();
    expect(() => assertAuditSeedAllowed({ NODE_ENV: "production" }, local)).toThrow();
  });
});

const seeded = getDatabaseUrl() ? (await prisma.word.count()) > 0 : false;

describe.skipIf(!seeded)("resetAuditAccounts (real seeded DB)", () => {
  const emails = Object.values(AUDIT_ACCOUNTS);

  const snapshot = async () => {
    const users = await prisma.user.findMany({
      where: { email: { in: emails } },
      orderBy: { email: "asc" },
    });
    return Promise.all(
      users.map(async (user) => ({
        email: user.email,
        role: user.role,
        gate: await prisma.phaseGate.findUnique({
          where: { userId: user.id },
          select: { track: true, toneGatePassed: true },
        }),
        cards: await prisma.srsCardState.count({ where: { userId: user.id } }),
        sessions: await prisma.readingSession.count({ where: { userId: user.id } }),
        transitions: await prisma.pathTransitionEvent.count({ where: { user_id: user.id } }),
      })),
    );
  };

  afterAll(async () => {
    const users = await prisma.user.findMany({ where: { email: { in: emails } } });
    const ids = users.map((user) => user.id);
    await prisma.bridgeQueueItem.deleteMany({ where: { user_id: { in: ids } } });
    await prisma.pathTransitionEvent.deleteMany({ where: { user_id: { in: ids } } });
    await prisma.srsCardState.deleteMany({ where: { userId: { in: ids } } });
    await prisma.learnerTrackHistory.deleteMany({ where: { userId: { in: ids } } });
    await prisma.phaseGate.deleteMany({ where: { userId: { in: ids } } });
    await prisma.user.deleteMany({ where: { id: { in: ids } } });
  });

  it("builds the six accounts and rebuilds the same states on a second run", async () => {
    await resetAuditAccounts();
    const first = await snapshot();
    await resetAuditAccounts();

    expect(await snapshot()).toEqual(first);
    expect(first).toHaveLength(6);
    const pivot = await prisma.user.findUniqueOrThrow({
      where: { email: AUDIT_ACCOUNTS.pivotReady },
    });
    expect(
      (await new PivotRepository().findAudioSpokenWordEvidence(pivot.id)).length,
    ).toBeGreaterThanOrEqual(200);
    expect(first.find((a) => a.email === AUDIT_ACCOUNTS.bridged)).toMatchObject({
      gate: { track: "standard_hsk", toneGatePassed: true },
      transitions: 1,
    });

    const standard = await prisma.user.findUniqueOrThrow({
      where: { email: AUDIT_ACCOUNTS.standardHsk },
    });
    const progress = new ProgressSummaryRepository();
    expect(await progress.countSpokenWords(standard.id, await progress.wordIds(1))).toEqual({
      hear: 5,
      say: 3,
    });
  }, 120_000);
});
