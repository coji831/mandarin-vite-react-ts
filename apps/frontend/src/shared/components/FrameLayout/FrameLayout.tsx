/**
 * The layout pieces the wireframes repeat, named after the frame classes: a title with Back (`row` with an `h1`),
 * a row of equal buttons (`row`) and centred words (`hz`). Use these instead of writing the classes again.
 */
import React from "react";
import { Button } from "../Button/Button";
import "./FrameLayout.css";

export function TitleWithBack({
  onBack,
  children,
  backLabel = "Back",
  className = "",
}: {
  onBack: () => void;
  /** The frames of a test say "Close" in the same place. */
  backLabel?: "Back" | "Close";
  /** The screen's heading. */
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={`flex-align-center gap-sm ${className}`.trim()}>
      <Button variant="secondary" size="md" className="shrink-0" onClick={onBack}>
        {backLabel}
      </Button>
      {children}
    </div>
  );
}

export function ButtonRow({ children }: { children: React.ReactNode }) {
  return <div className="frame-button-row flex gap-sm">{children}</div>;
}

export function CentredWords({
  children,
  lang,
  className = "",
}: {
  children: React.ReactNode;
  lang?: string;
  className?: string;
}) {
  return (
    <p className={`text-center text-primary m-0 ${className}`.trim()} lang={lang}>
      {children}
    </p>
  );
}

export interface PickOption {
  value: string;
  label: string;
  /** The language of the label, when it is not the page's. */
  lang?: string;
}

/** One choice out of a few, drawn as equal buttons with a tick on the chosen one (`label.btn.pick`). Native radios. */
export function PickRow({
  name,
  label,
  options,
  value,
  columns,
  disabled = false,
  onChange,
}: {
  name: string;
  /** The group's accessible name; not drawn. */
  label: string;
  options: readonly PickOption[];
  value: string | null;
  columns: 1 | 2 | 4;
  disabled?: boolean;
  onChange: (value: string) => void;
}) {
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className={`frame-pick-row frame-pick-row--${columns}`}
    >
      {options.map((option) => (
        <label key={option.value} className="frame-pick">
          <input
            type="radio"
            className="sr-only"
            name={name}
            value={option.value}
            checked={option.value === value}
            disabled={disabled}
            onChange={() => onChange(option.value)}
          />
          {option.value === value && <span aria-hidden="true">✓ </span>}
          <span lang={option.lang}>{option.label}</span>
        </label>
      ))}
    </div>
  );
}
