/**
 * @file apps/backend/src/nest/__tests__/cors-ai-guest-headers.test.ts
 * @description CORS preflight regression test (Epic 34 / Story 34-5): the
 *   `X-Device-Id` and `X-Client-Fingerprint` headers feed `resolveAIGuestKey`
 *   and must be allowed on cross-origin calls.
 */
import { describe, it, expect, afterEach } from "vitest";
import { Module, type INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import request from "supertest";
import { CORS_ALLOWED_HEADERS, corsOptions } from "../cors-options.js";

@Module({})
class EmptyModule {}

describe("CORS preflight for the AI guest identity headers (Story 34-5)", () => {
  let app: INestApplication | undefined;

  afterEach(async () => {
    if (app !== undefined) {
      await app.close();
      app = undefined;
    }
  });

  it("lists X-Device-Id and X-Client-Fingerprint in the allowed headers", () => {
    expect(CORS_ALLOWED_HEADERS).toContain("X-Device-Id");
    expect(CORS_ALLOWED_HEADERS).toContain("X-Client-Fingerprint");
  });

  it("allows both headers on an OPTIONS preflight from the Vite dev origin", async () => {
    const moduleRef = await Test.createTestingModule({ imports: [EmptyModule] }).compile();
    app = moduleRef.createNestApplication();
    app.enableCors(corsOptions);
    await app.init();

    const res = await request(app.getHttpServer())
      .options("/api/v1/tts")
      .set("Origin", "http://localhost:5173")
      .set("Access-Control-Request-Method", "POST")
      .set("Access-Control-Request-Headers", "x-device-id,x-client-fingerprint,content-type");

    expect(res.status).toBe(204);
    expect(res.headers["access-control-allow-origin"]).toBe("http://localhost:5173");
    expect(res.headers["access-control-allow-headers"]).toContain("X-Device-Id");
    expect(res.headers["access-control-allow-headers"]).toContain("X-Client-Fingerprint");
  });
});
