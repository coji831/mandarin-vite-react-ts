/**
 * @file features/first-visit/constants.ts
 * @description Start-screen choices and copy (Epic 52 / Story 52-2). A choice maps to one learner focus and one goal
 *   answer set: Everyday talk is `everyday`, HSK exam is `certification`; both use horizon `open` and handwriting `some`,
 *   so the standard HSK track stays open for both.
 */
import { GOAL_OBJECTIVES } from "@mandarin/shared-constants";
import type { Focus, GoalAnswers } from "@mandarin/shared-types";

export type StartChoice = "everyday" | "hsk";

export const START_CHOICES: readonly StartChoice[] = ["everyday", "hsk"];

export const START_CHOICE_LABELS: Record<StartChoice, string> = {
  everyday: "Everyday talk",
  hsk: "HSK exam",
};

export const START_CHOICE_FOCUS: Record<StartChoice, Focus> = {
  everyday: "everyday",
  hsk: "hsk",
};

export const START_CHOICE_ANSWERS: Record<StartChoice, GoalAnswers> = {
  everyday: {
    objective: GOAL_OBJECTIVES.EVERYDAY,
    horizon: "open",
    handwriting: "some",
  },
  hsk: {
    objective: GOAL_OBJECTIVES.CERTIFICATION,
    horizon: "open",
    handwriting: "some",
  },
};

export function isStartChoice(value: string): value is StartChoice {
  return START_CHOICES.includes(value as StartChoice);
}

/** The preset choice for a saved focus: an HSK focus is the HSK exam, anything else is Everyday talk. */
export function choiceForFocus(focus: Focus): StartChoice {
  return focus === "hsk" ? "hsk" : "everyday";
}

export const START_QUESTION = "What are you learning for?";
export const START_DESCRIPTION = "You can use everything either way.";
export const START_SAVE_FAILED = "We could not save your choice.";
export const START_CONTINUE_LABEL = "Continue";
export const START_RETRY_LABEL = "Try again";
export const START_SKIP_LABEL = "Skip";
