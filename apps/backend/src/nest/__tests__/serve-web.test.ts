/**
 * The API process serves the built web app without shadowing the API.
 */
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { Module, type INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { serveWebApp } from "../serve-web.js";

@Module({})
class EmptyModule {}

describe("serveWebApp", () => {
  let dist: string;
  let app: INestApplication;

  beforeAll(async () => {
    dist = mkdtempSync(path.join(tmpdir(), "web-dist-"));
    mkdirSync(path.join(dist, "assets"));
    writeFileSync(path.join(dist, "index.html"), "<title>app</title>");
    writeFileSync(path.join(dist, "assets", "main-abc.js"), "export {};");
    const moduleRef = await Test.createTestingModule({ imports: [EmptyModule] }).compile();
    app = moduleRef.createNestApplication();
    serveWebApp(app, dist);
    await app.init();
  });

  afterAll(async () => {
    await app.close();
    rmSync(dist, { recursive: true, force: true });
  });

  it.each(["/", "/learn/readers", "/auth/login"])("answers %s with the app", async (route) => {
    const res = await request(app.getHttpServer()).get(route);

    expect(res.status).toBe(200);
    expect(res.text).toContain("<title>app</title>");
    expect(res.headers["cache-control"]).toBe("no-cache");
  });

  it("caches hashed assets for a year", async () => {
    const res = await request(app.getHttpServer()).get("/assets/main-abc.js");

    expect(res.status).toBe(200);
    expect(res.headers["cache-control"]).toContain("immutable");
  });

  it.each(["/api/v1/nothing", "/api-docs.json", "/assets/missing.js"])(
    "leaves %s unanswered",
    async (route) => {
      const res = await request(app.getHttpServer()).get(route);

      expect(res.status).toBe(404);
    },
  );
});
