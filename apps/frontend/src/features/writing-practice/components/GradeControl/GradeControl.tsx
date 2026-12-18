/**
 * @file GradeControl.tsx
 * @description Two-state self-grade control (needs_practice / got_it) built from native Buttons.
 * Stateless: the owner passes the busy flag and the grade handler. Enter/Space fire onClick natively.
 */
import { Button } from "shared/components";
import { GRADE_LABELS } from "../../constants/copy";
import type { SelfGrade } from "../../types";
import "./GradeControl.css";

export type GradeControlProps = {
  disabled: boolean;
  onGrade: (grade: SelfGrade) => void;
};

export function GradeControl({ disabled, onGrade }: GradeControlProps) {
  return (
    <div className="flex items-center gap-sm flex-wrap" role="group" aria-label="Self-grade">
      <Button
        variant="secondary"
        size="lg"
        className="grade-control__btn"
        disabled={disabled}
        onClick={() => onGrade("needs_practice")}
      >
        {GRADE_LABELS.needs_practice}
      </Button>
      <Button
        variant="primary"
        size="lg"
        className="grade-control__btn"
        disabled={disabled}
        onClick={() => onGrade("got_it")}
      >
        {GRADE_LABELS.got_it}
      </Button>
    </div>
  );
}
