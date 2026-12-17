/**
 * @file apps/backend/src/nest/__tests__/cors-idempotency-header.test.ts
 * @description Regression tests for CORS preflights that carry non-safelisted
 * request headers:
 * - Epic 31 / Story 31-2: the browser sends `Idempotency-Key` on
 *   `POST /v1/speaking/attempts` and `POST /v1/tone-gate/attempts`.
 * - Epic 33 / Story 33-6: the frontend axios client sends `X-Request-Id` on
 *   every request, including the client-error capture POST.
 */
import { describe, it, expect, afterEach } from "vitest";
import { Module, type INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import request from "supertest";
import { corsOptions } from "../cors-options.js";

@Module({})
class EmptyModule {}

describe("CORS preflight for the scoring POSTs", () => {
  let app: INestApplication | undefined;

  afterEach(async () => {
    if (app !== undefined) {
      await app.close();
      app = undefined;
    }
  });

  it("allows Idempotency-Key on an OPTIONS preflight from the Vite dev origin", async () => {
    const moduleRef = await Test.createTestingModule({ imports: [EmptyModule] }).compile();
    app = moduleRef.createNestApplication();
    app.enableCors(corsOptions);
    await app.init();

    const res = await request(app.getHttpServer())
      .options("/api/v1/speaking/attempts")
      .set("Origin", "http://localhost:5173")
      .set("Access-Control-Request-Method", "POST")
      .set("Access-Control-Request-Headers", "idempotency-key,content-type");

    expect(res.status).toBe(204);
    expect(res.headers["access-control-allow-origin"]).toBe("http://localhost:5173");
    expect(res.headers["access-control-allow-headers"]).toContain("Idempotency-Key");
    expect(res.headers["access-control-allow-headers"]).toContain("Content-Type");
  });

  it("allows X-Request-Id on an OPTIONS preflight from the Vite dev origin", async () => {
    const moduleRef = await Test.createTestingModule({ imports: [EmptyModule] }).compile();
    app = moduleRef.createNestApplication();
    app.enableCors(corsOptions);
    await app.init();

    const res = await request(app.getHttpServer())
      .options("/api/v1/client-errors")
      .set("Origin", "http://localhost:5173")
      .set("Access-Control-Request-Method", "POST")
      .set("Access-Control-Request-Headers", "x-request-id,content-type");

    expect(res.status).toBe(204);
    expect(res.headers["access-control-allow-origin"]).toBe("http://localhost:5173");
    expect(res.headers["access-control-allow-headers"]).toContain("X-Request-Id");
    expect(res.headers["access-control-allow-headers"]).toContain("Content-Type");
  });
});
