/**
 * @file apps/backend/src/modules/release-flags/index.ts
 * @description Epic 48 / Story 48-4: public surface of the release-flags module.
 */

export {
  RELEASE_FLAG_KEYS,
  isReleaseFlagKey,
  type ReleaseFlagActor,
  type ReleaseFlagKey,
  type ReleaseFlagRow,
} from "./types/release-flags.js";
export { ReleaseFlagEvaluator, decide } from "./services/release-flag.evaluator.js";
export { RELEASE_FLAG_OFF_ERROR, ReleaseFlagGuard } from "./nest/release-flag.guard.js";
export { RELEASE_FLAG_METADATA, RequireReleaseFlag } from "./nest/release-flag.decorator.js";
export { ReleaseFlagsModule } from "./nest/release-flags.module.js";
export { ReleaseFlagAdminController } from "./nest/release-flag-admin.controller.js";
export { ReleaseFlagAdminService } from "./services/release-flag-admin.service.js";
