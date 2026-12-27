/**
 * @file features/session/components/NewWordSteps.tsx
 * @description Bodies of the daily run's new-word screens (Epic 51 / Story 51-8): `session-new` shows the unstudied word
 *   with its character large, and `session-new-answer` shows its pinyin and gloss with Again, Good and Easy. The frame
 *   and the buttons "Close", "Skip this" and "Show answer" come from `RunFrame`.
 *   stub: "Report" is drawn disabled; it opens feedback, which epic 57 owns.
 *   stub: "New word · N left at HSK 1" shows "New word" only; the HSK 1 count source belongs to epic 55.
 */
import { Button } from "shared/components";
import type { Rating, ReviewItem } from "../../review/types";
import { RUN_COPY } from "../constants/runCopy";
import { markPinyin } from "../utils/pinyinMarks";

export function NewWordBody({ item }: { item: ReviewItem }) {
  return (
    <section className="flex-col gap-sm">
      <p className="font-sm text-secondary m-0">{RUN_COPY.newWord}</p>
      <p className="font-4xl fw-600 text-primary m-0">{item.character ?? item.front}</p>
    </section>
  );
}

export function NewAnswerBody({
  item,
  onRate,
}: {
  item: ReviewItem;
  onRate: (rating: Rating) => void;
}) {
  const pinyin = markPinyin(item.plainPinyin ?? item.front, item.correctTone ?? 0);
  return (
    <section className="flex-col gap-sm">
      <p className="font-lg fw-600 text-primary m-0">
        {item.meaning ? `${pinyin} · ${item.meaning}` : pinyin}
      </p>
      <Button variant="secondary" disabled>
        {RUN_COPY.report}
      </Button>
      <h2 className="font-md fw-600 text-primary m-0">{RUN_COPY.readHeading}</h2>
      <div className="flex gap-sm">
        <Button variant="secondary" onClick={() => onRate("again")}>
          {RUN_COPY.again}
        </Button>
        <Button variant="secondary" onClick={() => onRate("good")}>
          {RUN_COPY.good}
        </Button>
        <Button variant="secondary" onClick={() => onRate("easy")}>
          {RUN_COPY.easy}
        </Button>
      </div>
    </section>
  );
}
