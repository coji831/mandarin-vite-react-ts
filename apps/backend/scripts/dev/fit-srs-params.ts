/**
 * @file apps/backend/scripts/dev/fit-srs-params.ts
 * @description Ops batch driver for the per-user FSRS fitting job (Epic 45 / Story 45-05). Selects
 *   users at or above the review floor and calls `SrsFittingService.fitUserIfDue` for each. Cadence
 *   and fit decisions live in the service; this script only wires dependencies and reports.
 *
 * Run once per period (for example monthly) from a scheduler outside the API process:
 *   cd apps/backend && npm run script:fit-srs-params
 *
 * Prerequisites: run with NODE_ENV=production and DATABASE_URL set explicitly in the process
 * environment by the caller. The shared config import may load the root .env.local when NODE_ENV
 * is not production, so the production flag keeps a dev .env.local from selecting the database.
 *
 * Ops exception: this is the one script that writes to the configured database without a test-database
 * guard. That is by design (the scheduled ops run writes UserSrsParams). Ops runs it only, with DATABASE_URL
 * set explicitly. Do not add a guard here, and do not point anyone else at the shared database with it.
 * A rehearsal goes through the wrapper on the test branch only (`npm run db:test:run`, see
 * scripts/database/run-against-test-db.ts).
 */
import { prisma } from "../client.js";
import { config } from "../../src/shared/config/index.js";
import { ActivityEventRepository } from "../../src/modules/activity/repositories/ActivityEventRepository.js";
import { ActivityService } from "../../src/modules/activity/services/ActivityService.js";
import { UserSrsParamsRepository } from "../../src/modules/review/repositories/UserSrsParamsRepository.js";
import { SrsFittingService } from "../../src/modules/review/services/SrsFittingService.js";
import { runFitBatch } from "../../src/modules/review/services/srs-fitting-batch.js";

async function main(): Promise<void> {
  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL is not set in the process environment");
  }

  const activity = new ActivityService(new ActivityEventRepository());
  const fitter = new SrsFittingService(new UserSrsParamsRepository(), activity);

  const summary = await runFitBatch({
    candidates: activity,
    fitter,
    now: new Date(),
    ttlMonths: config.activity.eventTtlMonths,
    log: (line) => console.log(line),
  });

  if (summary.failed > 0) {
    console.error(`Failed to complete SRS fit batch for ${summary.failed} user(s)`);
    process.exitCode = 1;
  }
}

main()
  .catch((error: unknown) => {
    const reason = error instanceof Error ? error.message : String(error);
    console.error(`Failed to run SRS fit batch: ${reason}`);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
