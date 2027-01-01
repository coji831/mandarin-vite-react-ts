/**
 * AnswerInput.tsx
 * Phase 1 Gate Quiz — Combined answer input with auto-submit
 *
 * Reads local state for pinyin + tone, auto-submits when both are filled.
 * Transitions phase from QUESTION → INPUT during typing, then submit → FEEDBACK.
 * State and the debounced submit live in `useAnswerInput`.
 */

import { useAnswerInput } from "../hooks/useAnswerInput";
import { PinyinToneInput } from "./inputs/PinyinToneInput";

/** Answer input with auto-submit on completed input */
export function AnswerInput() {
  const { pinyin, tone, setPinyin, setTone } = useAnswerInput();

  return (
    <div className="quiz-question__answer flex-col gap-sm p-sm">
      <PinyinToneInput
        pinyin={pinyin}
        tone={tone}
        onPinyinChange={setPinyin}
        onToneSelect={setTone}
      />
    </div>
  );
}
