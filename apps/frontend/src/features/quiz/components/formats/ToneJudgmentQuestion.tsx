/**
 * ToneJudgmentQuestion — the wired `tone-judgment` surface (Epic 26 §26.3.5).
 *
 * Written stimulus only: `ToneJudgmentView` renders the phrase and its base
 * tones, and this host deliberately mounts NO audio primitive — that absence is
 * what separates the format from `audio-to-tone` (perception from audio).
 *
 * Answer encoding (§26.4.2): `pinyinInput` = the judged syllable,
 * `selectedTone` = the chosen tone 0–4. State lives in `useToneJudgmentQuestion`.
 */
import { useToneJudgmentQuestion } from "../../hooks/useToneJudgmentQuestion";
import { ToneJudgmentView } from "./ToneJudgmentView";

export function ToneJudgmentQuestion() {
  const viewProps = useToneJudgmentQuestion();
  return <ToneJudgmentView {...viewProps} />;
}
