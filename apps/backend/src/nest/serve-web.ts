/**
 * @file apps/backend/src/nest/serve-web.ts
 * @description Serves the built web app from the API process, so one container is one origin.
 * Used only when `WEB_DIST_DIR` is set.
 */
import path from "node:path";
import type { INestApplication } from "@nestjs/common";
import express, { type NextFunction, type Request, type Response } from "express";

/** `/api` also covers `/api-docs`; neither is ever answered with the web app. */
const API_PREFIX = "/api";

export function serveWebApp(app: INestApplication, distDir: string): void {
  const root = path.resolve(distDir);
  const indexFile = path.join(root, "index.html");
  const files = express.static(root, {
    index: false,
    setHeaders: (res, filePath) => {
      // Vite puts a content hash in every file name under assets/.
      const hashed = path.relative(root, filePath).startsWith(`assets${path.sep}`);
      res.setHeader("Cache-Control", hashed ? "public, max-age=31536000, immutable" : "no-cache");
    },
  });

  app.use((req: Request, res: Response, next: NextFunction) => {
    if (req.path.startsWith(API_PREFIX) || (req.method !== "GET" && req.method !== "HEAD")) {
      return next();
    }
    files(req, res, (error?: unknown) => {
      if (error) return next(error);
      // A missing asset is a 404, not the app; every other path is a client-side route.
      if (path.extname(req.path)) return next();
      res.setHeader("Cache-Control", "no-cache");
      res.sendFile(indexFile);
    });
  });
}
