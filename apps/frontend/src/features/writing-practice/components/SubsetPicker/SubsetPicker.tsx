/**
 * @file SubsetPicker.tsx
 * @description Selectable list of the writing-subset characters (Epic 36 / Story 36-5).
 * Each entry is a native link to `?char=`, so the reachable set is exactly this list.
 */
import { Link } from "react-router-dom";

import { SUBSET_PICKER_LABEL } from "../../constants/copy";
import { SUBSET_CHARACTERS } from "../../constants/subset";
import "./SubsetPicker.css";

export type SubsetPickerProps = {
  /** The character currently practised, marked as the current link. */
  current: string;
};

export function SubsetPicker({ current }: SubsetPickerProps) {
  return (
    <nav aria-label={SUBSET_PICKER_LABEL}>
      <ul className="subset-picker flex-wrap gap-xs">
        {SUBSET_CHARACTERS.map((char) => (
          <li key={char}>
            <Link
              className="subset-picker__link flex-center font-lg"
              to={`?char=${encodeURIComponent(char)}`}
              aria-current={char === current ? "page" : undefined}
            >
              {char}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
