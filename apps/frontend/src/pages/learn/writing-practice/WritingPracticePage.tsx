/**
 * @file pages/learn/writing-practice/WritingPracticePage.tsx
 * @description Thin route container for `/learn/writing-practice` (Epic 36 Story 36-3).
 * The character comes from `?char=`; the surface, state and service live in
 * `features/writing-practice`. Guests may practise; the rating call needs sign-in.
 */
import { useSearchParams } from "react-router-dom";
import { TraceWizard } from "features/writing-practice";

export function WritingPracticePage() {
  const [params] = useSearchParams();
  const character = Array.from(params.get("char") ?? "")[0] ?? "";
  return <TraceWizard character={character} />;
}
