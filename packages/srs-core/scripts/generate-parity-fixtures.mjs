#!/usr/bin/env node

/**
 * generate-parity-fixtures.mjs - fills the `expect` block of every parity fixture case.
 *
 * Inputs (paramSets, start, history, queryAt) are authored by hand in fixtures/parity.json and are
 * never changed here. Run this only when an input or an intended engine change moves the expected
 * output; a diff in `expect` is then a reviewed fact, not a side effect. It needs the built package
 * (`npm run build --workspace=@mandarin/srs-core`) because it runs the same `runParityCase` the
 * FE and BE suites run.
 *
 * Usage:
 *   node packages/srs-core/scripts/generate-parity-fixtures.mjs
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { runParityCase } from "../dist/index.js";

const here = path.dirname(fileURLToPath(import.meta.url));
const file = path.resolve(here, "../fixtures/parity.json");
const fixture = JSON.parse(fs.readFileSync(file, "utf8"));

for (const fixtureCase of fixture.cases) {
  const paramSet = fixture.paramSets[fixtureCase.paramSet];
  if (paramSet === undefined) {
    console.error(`Failed to generate parity fixture "${fixtureCase.id}": unknown paramSet`);
    process.exit(1);
  }
  fixtureCase.expect = runParityCase(paramSet, fixtureCase);
}

fs.writeFileSync(file, `${JSON.stringify(fixture, null, 2)}\n`);
console.log(`generated ${fixture.cases.length} parity fixture case(s) into ${file}`);
