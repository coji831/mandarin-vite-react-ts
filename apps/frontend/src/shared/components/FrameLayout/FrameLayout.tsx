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
  className = "",
}: {
  onBack: () => void;
  /** The screen's heading. */
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={`flex-align-center gap-sm ${className}`.trim()}>
      <Button variant="secondary" size="md" className="shrink-0" onClick={onBack}>
        Back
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
