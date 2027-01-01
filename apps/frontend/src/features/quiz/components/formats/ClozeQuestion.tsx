/**
 * ClozeQuestion — the wired `cloze` surface (Epic 26 §26.3.2).
 *
 * `ClozeQuestionView` is the approved, stateless shell; `useClozeQuestion` owns the
 * session read, the chosen token and the submit guard, and commits through the existing
 * two-argument `submitAnswer(primary, tone)` channel (§26.4.2 — `pinyinInput` = the token,
 * `selectedTone` = the `0` sentinel).
 *
 * The verdict is never decided here. The store evaluates it and moves to
 * FEEDBACK, so the shell's `outcome` prop stays a story-only affordance.
 */
import { useClozeQuestion } from "../../hooks/useClozeQuestion";
import { ClozeQuestionView } from "./ClozeQuestionView";

export function ClozeQuestion() {
  const viewProps = useClozeQuestion();
  return <ClozeQuestionView {...viewProps} />;
}
