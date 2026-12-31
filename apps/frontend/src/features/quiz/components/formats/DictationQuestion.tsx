/**
 * DictationQuestion — the wired `listening-dictation` surface (Epic 26 §26.3.4).
 *
 * `DictationQuestionView` is the approved shell; `useDictationQuestion` supplies the
 * audio it never touches (the shared per-item hook, the same engine `AudioPlayer` uses).
 *
 * `promptGlyph: "hide"`: the glyph reaches TTS and never the screen.
 */
import { useDictationQuestion } from "../../hooks/useDictationQuestion";
import { DictationQuestionView } from "./DictationQuestionView";

export function DictationQuestion() {
  const viewProps = useDictationQuestion();
  return <DictationQuestionView {...viewProps} />;
}
