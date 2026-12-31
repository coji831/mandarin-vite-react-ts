// @vitest-environment node
/**
 * Frontend leg of the srs-core parity gate (gate 22). Runs the shared suite from
 * packages/srs-core/test against the same fixture file the backend runs.
 */
import { runParityCase } from "@mandarin/srs-core";
import { defineParitySuite } from "../../../../packages/srs-core/test/parity.suite";

defineParitySuite(runParityCase);
