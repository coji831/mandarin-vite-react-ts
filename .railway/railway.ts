// STALE since the 2026-12-25 cutover: describes the old, stopped project. Do not apply.
// The live projects (pinyin-pal-nonprod, pinyin-pal-prod) are set up by hand; see
// docs/guides/operations/deployment.md.
// Railway infrastructure as code. Replaces apps/backend/railway.toml.
// Run `railway config plan` and read it before any `railway config apply`:
// anything left out of this file may be deleted.
import { defineRailway, github, preserve, project, service } from "railway/iac";

export default defineRailway(() => {
  const backend = service("mandarin-vite-react-ts", {
    source: github("coji831/mandarin-vite-react-ts", { branch: "main", checkSuites: false }),
    build:
      "npm install --include=dev && npx prisma generate --schema=apps/backend/prisma/schema.prisma && npm run build --workspace=@mandarin/shared-utils && npm run build --workspace=@mandarin/backend",
    preDeploy: "npm run db:migrate:deploy --workspace=@mandarin/backend",
    start: "npm run start --workspace=@mandarin/backend",
    healthcheck: "/api/v1/live",
    replicas: { "asia-southeast1-eqsg3a": 1 },
    // Restart policy is left at Railway's default: on failure, 10 retries.
    env: {
      NODE_ENV: "production",
      // preserve() keeps the value already stored in Railway; no value is written here.
      DATABASE_URL: preserve(),
      FRONTEND_URL: preserve(),
      GCS_BUCKET_NAME: preserve(),
      GCS_CREDENTIALS_RAW: preserve(),
      GEMINI_API_CREDENTIALS_RAW: preserve(),
      GOOGLE_TTS_CREDENTIALS_RAW: preserve(),
      JWT_REFRESH_SECRET: preserve(),
      JWT_SECRET: preserve(),
      NPM_TOKEN: preserve(),
      REDIS_URL: preserve(),
      VITE_API_URL: preserve(),
    },
  });

  return project("mandarin-vite-react-ts", { resources: [backend] });
});
