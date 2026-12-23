/**
 * @file apps/backend/src/modules/release-flags/nest/release-flag.decorator.ts
 * @description Epic 48 / Story 48-4: `@RequireReleaseFlag(key)` declares which release flag gates a
 *   route. It is read by `ReleaseFlagGuard` through `Reflector`.
 */

import { SetMetadata } from "@nestjs/common";
import type { ReleaseFlagKey } from "../types/release-flags.js";

export const RELEASE_FLAG_METADATA = "release-flag:key";

export const RequireReleaseFlag = (flagKey: ReleaseFlagKey) =>
  SetMetadata(RELEASE_FLAG_METADATA, flagKey);
