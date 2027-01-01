/**
 * @file hooks/useReadLevel.ts
 * @description The read level in effect (Epic 54 / Story 54-2; default from the HSK goal in Epic 55 / Story 55-9). A level
 * the learner chose on this device wins. Until they choose one, the HSK goal sets the level (signed-in: the server goal;
 * guest: the device goal), and HSK 1 is the fallback when no goal is set.
 */
import { useAuth } from "features/auth";
import { useHskGoal } from "features/hsk";
import { DEFAULT_READ_LEVEL } from "../utils/readList";
import { useReadLevelStore } from "../stores/readLevelStore";

export function useReadLevel(): { level: number; setLevel: (level: number) => void } {
  const { isAuthenticated, isLoading } = useAuth();
  const signedIn = isAuthenticated && !isLoading;
  const goal = useHskGoal(signedIn);
  const chosen = useReadLevelStore((s) => s.chosen);
  const chosenLevel = useReadLevelStore((s) => s.level);
  const setLevel = useReadLevelStore((s) => s.setLevel);

  const level = chosen ? chosenLevel : (goal.level ?? DEFAULT_READ_LEVEL);
  return { level, setLevel };
}
