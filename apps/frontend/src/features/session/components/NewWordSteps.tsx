/**
 * @file features/session/components/NewWordSteps.tsx
 * @description Bodies of the daily run's new-word screens (Epic 51 / Story 51-8): `session-new` shows the unstudied word
 *   with the prompt and the HSK 1 count, and `session-new-answer` its pinyin and gloss. The frame and the buttons come
 *   from `RunFrame` and `RatingActions`.
 */
import type { SessionRunItem } from "@mandarin/shared-types";
import { RUN_COPY } from "../constants/runCopy";
import { AnswerBody, FrontBody } from "./RunSteps";

export function NewWordBody({ item, left }: { item: SessionRunItem; left: number }) {
  return (
    <FrontBody
      item={item}
      note={
        <p className="font-sm text-secondary m-0">
          {left > 0 ? `${RUN_COPY.newWord} · ${left} ${RUN_COPY.leftAtHsk1}` : RUN_COPY.newWord}
        </p>
      }
    />
  );
}

export const NewAnswerBody = AnswerBody;
