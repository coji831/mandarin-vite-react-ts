/**
 * @file pages/learn/writing-practice/WritingPracticePage.tsx
 * @description Thin route container for `/learn/writing-practice` (Epic 36 Story 36-3).
 * The character comes from `?char=` and only the 36-5 writing subset is reachable; the surface, state and service live in
 * `features/writing-practice`. Guests may practise; the rating call needs sign-in.
 */
import { useSearchParams } from "react-router-dom";
import { TraceWizard, resolveSubsetCharacter } from "features/writing-practice";

export function WritingPracticePage() {
  const [params] = useSearchParams();
  const character = resolveSubsetCharacter(Array.from(params.get("char") ?? "")[0] ?? "");
  // Remount per character so each one starts at the watch step with a clean trace.
  return <TraceWizard key={character} character={character} />;
}
