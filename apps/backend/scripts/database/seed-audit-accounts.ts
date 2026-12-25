/**
 * @file apps/backend/scripts/database/seed-audit-accounts.ts
 * @description `npm run db:seed:audit`: reset the audit accounts on a seeded, disposable database.
 *   Local: `DATABASE_URL=<local> NODE_ENV=development npm run db:seed:audit`.
 *   Test branch: `npm run db:test:run -- scripts/database/seed-audit-accounts.ts`.
 */
import { config } from "../../src/shared/config/index.js";
import { prisma } from "../../src/shared/infrastructure/database/client.js";
import {
  AUDIT_ACCOUNTS,
  AUDIT_PASSWORD,
  assertAuditSeedAllowed,
  resetAuditAccounts,
} from "./audit-accounts.js";

async function main(): Promise<void> {
  assertAuditSeedAllowed(process.env, config.databaseUrl);
  await resetAuditAccounts();
  console.log(`Audit accounts reset (password ${AUDIT_PASSWORD}):`);
  for (const [name, email] of Object.entries(AUDIT_ACCOUNTS)) console.log(`  ${name}: ${email}`);
}

main()
  .catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
