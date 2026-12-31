/**
 * SentenceBuilderQuestion — the wired `sentence-building` surface (Epic 26 §26.3.3).
 *
 * `SentenceBuilderView` is the approved shell (tap-to-place, keyboard-first, no
 * drag); `useSentenceBuilderQuestion` owns the ordered ids and the per-add announcement.
 *
 * Answer encoding (§26.4.2): the placed tokens joined by a SINGLE ASCII space,
 * `selectedTone` = the `0` sentinel. The bank chip toggles: pressing a placed
 * token removes it, so `aria-pressed` never describes a dead control.
 */
import { useSentenceBuilderQuestion } from "../../hooks/useSentenceBuilderQuestion";
import { SentenceBuilderView } from "./SentenceBuilderView";

export function SentenceBuilderQuestion() {
  const viewProps = useSentenceBuilderQuestion();
  return <SentenceBuilderView {...viewProps} />;
}
