/**
 * @file features/made-for-you/services/index.ts
 * @description Made-for-You service barrel (re-exports only).
 */
export {
  generateMadeForYou,
  readGenerateRefusal,
  STUDIED_SET_EMPTY_CODE,
  QUOTA_EXHAUSTED_CODE,
} from "./madeForYouService";
export type { GenerateRefusal } from "./madeForYouService";
