/**
 * @file apps/backend/tests/integration/admin-curriculum-hsk-audit.test.ts
 * @description DB-backed proof for Epic 48 / Story 48-2 (curriculum HSK edit) with the audit trail. It boots
 *   the real `AppModule` against the test database and drives the admin HSK-level routes:
 *   - one real admin edit of a single-tag word sets `Word.hskLevel`, replaces its `WordHskLevel` row
 *     with one row at the new level, and appends exactly one `AuditLog` row (who, when, what, before and
 *     after) in the same transaction;
 *   - the same for one character (`Character.hskLevel` and `CharacterHskLevel`);
 *   - a Learner token is refused with 403 on both routes and writes nothing;
 *   - an anonymous request is refused with 401 and writes nothing.
 *
 *   The suite writes to the test branch only. `afterAll` restores the word and character rows it changed
 *   and removes the audit rows it created (keyed by its synthetic actor ids). No `describe.skipIf`: an
 *   unreachable test database fails this file.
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
    "Failed to reach the integration test database for the Story 48-2 curriculum HSK suite",
  );
}

const { AppModule } = await import("../../src/nest/app.module.js");
const { configureNestShellApp } = await import("../../src/nest/configure-app.js");

// A single-tag word: w_00001 is tagged only at HSK level 1 in content/seed/phase2/word-hsk-levels.json.
const WORD_ID = "w_00001";
const WORD_PATH = `/api/v1/admin/curriculum/words/${WORD_ID}/hsk-level`;
const WORD_NEW_LEVEL = 2;

const adminUserId = crypto.randomUUID();
const learnerUserId = crypto.randomUUID();

let app: INestApplication;
let adminToken: string;
let learnerToken: string;
let characterId: string;
let characterPath: string;
let characterNewLevel: number;
let priorWord: {
  hskLevel: number | null;
  tags: Array<{ hskLevel: number; hskVersion: string | null }>;
};
let priorCharacter: { hskLevel: number | null; tag: { hskLevel: number } | null };

async function auditRowsFor(actorUserId: string) {
  return prisma.auditLog.findMany({ where: { actorUserId }, orderBy: { occurredAt: "asc" } });
}

async function wordState() {
  const word = await prisma.word.findUnique({ where: { id: WORD_ID }, select: { hskLevel: true } });
  const tags = await prisma.wordHskLevel.findMany({
    where: { wordId: WORD_ID },
    select: { hskLevel: true, hskVersion: true },
    orderBy: { hskLevel: "asc" },
  });
  return { hskLevel: word?.hskLevel ?? null, tags };
}

async function characterState() {
  const character = await prisma.character.findUnique({
    where: { id: characterId },
    select: { hskLevel: true },
  });
  const tag = await prisma.characterHskLevel.findUnique({
    where: { characterId },
    select: { hskLevel: true },
  });
  return { hskLevel: character?.hskLevel ?? null, tag };
}

describe("admin curriculum HSK edit with AuditLog against the test database (Epic 48 / Story 48-2, DB)", () => {
  beforeAll(async () => {
    const word = await prisma.word.findUnique({
      where: { id: WORD_ID },
      select: { hskLevel: true },
    });
    if (!word) {
      throw new Error(`Failed to load the seeded word ${WORD_ID} for the curriculum HSK suite`);
    }
    const tags = await prisma.wordHskLevel.findMany({
      where: { wordId: WORD_ID },
      select: { hskLevel: true, hskVersion: true },
    });
    priorWord = { hskLevel: word.hskLevel, tags };
    if (tags.length !== 1) {
      throw new Error(`Failed to prepare the curriculum HSK suite: ${WORD_ID} must have one tag`);
    }

    const anyTag = await prisma.characterHskLevel.findFirst({
      orderBy: { characterId: "asc" },
      select: { characterId: true, hskLevel: true },
    });
    if (!anyTag) {
      throw new Error("Failed to load a seeded character level for the curriculum HSK suite");
    }
    characterId = anyTag.characterId;
    characterPath = `/api/v1/admin/curriculum/characters/${characterId}/hsk-level`;
    characterNewLevel = (anyTag.hskLevel % 7) + 1;
    const character = await prisma.character.findUnique({
      where: { id: characterId },
      select: { hskLevel: true },
    });
    priorCharacter = { hskLevel: character?.hskLevel ?? null, tag: { hskLevel: anyTag.hskLevel } };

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
    await prisma.$transaction(async (tx) => {
      await tx.word.update({
        where: { id: WORD_ID },
        data: { hskLevel: priorWord.hskLevel },
      });
      await tx.wordHskLevel.deleteMany({ where: { wordId: WORD_ID } });
      for (const tag of priorWord.tags) {
        await tx.wordHskLevel.create({
          data: { wordId: WORD_ID, hskLevel: tag.hskLevel, hskVersion: tag.hskVersion },
        });
      }
      await tx.character.update({
        where: { id: characterId },
        data: { hskLevel: priorCharacter.hskLevel },
      });
      if (priorCharacter.tag) {
        await tx.characterHskLevel.upsert({
          where: { characterId },
          create: { characterId, hskLevel: priorCharacter.tag.hskLevel },
          update: { hskLevel: priorCharacter.tag.hskLevel },
        });
      }
    });
    await disconnectDatabase();
  });

  it("writes Word.hskLevel, its WordHskLevel row and one AuditLog row with who, when and what", async () => {
    const before = Date.now();
    const res = await request(app.getHttpServer())
      .put(WORD_PATH)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ hskLevel: WORD_NEW_LEVEL });
    const after = Date.now();

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      success: true,
      data: { wordId: WORD_ID, hskLevel: WORD_NEW_LEVEL },
    });

    const state = await wordState();
    expect(state.hskLevel).toBe(WORD_NEW_LEVEL);
    expect(state.tags).toHaveLength(1);
    expect(state.tags[0]).toMatchObject({ hskLevel: WORD_NEW_LEVEL });

    const rows = await auditRowsFor(adminUserId);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      actorUserId: adminUserId,
      action: "CURRICULUM_EDIT",
      targetType: "word",
      targetId: WORD_ID,
      details: { previousHskLevel: priorWord.hskLevel, hskLevel: WORD_NEW_LEVEL },
    });
    const occurredAt = rows[0].occurredAt.getTime();
    expect(occurredAt).toBeGreaterThanOrEqual(before - 1000);
    expect(occurredAt).toBeLessThanOrEqual(after + 1000);
  });

  it("writes Character.hskLevel, its CharacterHskLevel row and one AuditLog row", async () => {
    const res = await request(app.getHttpServer())
      .put(characterPath)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ hskLevel: characterNewLevel });

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      success: true,
      data: { characterId, hskLevel: characterNewLevel },
    });

    const state = await characterState();
    expect(state.hskLevel).toBe(characterNewLevel);
    expect(state.tag).toEqual({ hskLevel: characterNewLevel });

    const rows = await auditRowsFor(adminUserId);
    const characterRows = rows.filter((row) => row.targetType === "character");
    expect(characterRows).toHaveLength(1);
    expect(characterRows[0]).toMatchObject({
      action: "CURRICULUM_EDIT",
      targetId: characterId,
      details: { previousHskLevel: priorCharacter.hskLevel, hskLevel: characterNewLevel },
    });
  });

  it("refuses a Learner token with 403 on both routes and writes neither the row nor an audit row", async () => {
    const wordBefore = await wordState();
    const characterBefore = await characterState();
    const auditBefore = await auditRowsFor(learnerUserId);

    const wordRes = await request(app.getHttpServer())
      .put(WORD_PATH)
      .set("Authorization", `Bearer ${learnerToken}`)
      .send({ hskLevel: 5 });
    const characterRes = await request(app.getHttpServer())
      .put(characterPath)
      .set("Authorization", `Bearer ${learnerToken}`)
      .send({ hskLevel: 5 });

    expect(wordRes.status).toBe(403);
    expect(wordRes.body.code).toBe("FORBIDDEN");
    expect(characterRes.status).toBe(403);
    expect(characterRes.body.code).toBe("FORBIDDEN");
    expect(await wordState()).toEqual(wordBefore);
    expect(await characterState()).toEqual(characterBefore);
    expect(await auditRowsFor(learnerUserId)).toEqual(auditBefore);
  });

  it("refuses an anonymous request with 401 and writes nothing", async () => {
    const wordBefore = await wordState();
    const auditBefore = await prisma.auditLog.count();

    const res = await request(app.getHttpServer()).put(WORD_PATH).send({ hskLevel: 5 });

    expect(res.status).toBe(401);
    expect(await wordState()).toEqual(wordBefore);
    expect(await prisma.auditLog.count()).toBe(auditBefore);
  });
});
