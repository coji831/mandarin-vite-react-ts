/**
 * Button — Mandarin's API on spine's button.
 *
 * Spine owns the frame and the thirteen generic variants. This keeps Mandarin's vocabulary whole:
 * `tone-1..5`, `rating-again|good|easy` and `inline-text` are product meaning, so they render on a
 * neutral spine base and repaint it from `styles/button-product.css`. That file is unlayered, so it
 * wins over `@layer spine` without `!important`.
 *
 * The public API does not change, so no call site does.
 */
import type { CSSProperties, KeyboardEvent, MouseEvent, ReactNode } from "react";

import { Button as SpineButton } from "@coji831/spine-react";

export type ButtonVariant =
  | "primary"
  | "secondary"
  | "icon"
  | "ghost"
  | "control"
  | "control-active"
  | "circle"
  | "tag"
  | "tag-active"
  | "primary-active"
  | "tab"
  | "tab-active"
  | "tone-1"
  | "tone-2"
  | "tone-3"
  | "tone-4"
  | "tone-5"
  | "ghost-primary"
  | "rating-again"
  | "rating-good"
  | "rating-easy"
  | "inline-text";

export type ButtonSize = "sm" | "md" | "lg";

export type ButtonProps = {
  variant?: ButtonVariant;
  size?: ButtonSize;
  width?: number;
  height?: number;
  loading?: boolean;
  disabled?: boolean;
  onClick?: (e: MouseEvent<HTMLButtonElement>) => void;
  onKeyDown?: (e: KeyboardEvent<HTMLButtonElement>) => void;
  onKeyUp?: (e: KeyboardEvent<HTMLButtonElement>) => void;
  children: ReactNode;
  className?: string;
  type?: "button" | "submit" | "reset";
  style?: CSSProperties;
  title?: string;
  "aria-label"?: string;
  "aria-selected"?: boolean;
  "aria-expanded"?: boolean;
  "aria-pressed"?: boolean;
  "aria-disabled"?: boolean;
  role?: string;
  id?: string;
  "aria-controls"?: string;
  "data-rating"?: string;
};

/** The nine product variants, and the neutral spine base each one repaints. */
const PRODUCT_CLASS: Partial<Record<ButtonVariant, string>> = {
  "tone-1": "btn-tone-1",
  "tone-2": "btn-tone-2",
  "tone-3": "btn-tone-3",
  "tone-4": "btn-tone-4",
  "tone-5": "btn-tone-5",
  "rating-again": "btn-rating-again",
  "rating-good": "btn-rating-good",
  "rating-easy": "btn-rating-easy",
  "inline-text": "btn-inline-text",
};

/** Everything else is a spine variant with the same name. */
type SharedVariant = Exclude<ButtonVariant, keyof typeof PRODUCT_CLASS | "tone-1">;

export function Button({
  variant = "primary",
  size = "md",
  width,
  height,
  loading = false,
  disabled = false,
  onClick,
  onKeyDown,
  onKeyUp,
  children,
  className,
  type = "button",
  style,
  title,
  "aria-label": ariaLabel,
  "aria-selected": ariaSelected,
  "aria-expanded": ariaExpanded,
  "aria-pressed": ariaPressed,
  "aria-disabled": ariaDisabled,
  role,
  id,
  "aria-controls": ariaControls,
  "data-rating": dataRating,
}: ButtonProps) {
  const product = PRODUCT_CLASS[variant];
  const classes = [product, className].filter(Boolean).join(" ");

  return (
    <SpineButton
      variant={(product ? "secondary" : variant) as SharedVariant}
      size={size}
      width={width}
      height={height}
      loading={loading}
      disabled={disabled}
      onClick={onClick}
      onKeyDown={onKeyDown}
      onKeyUp={onKeyUp}
      type={type}
      style={style}
      title={title}
      className={classes || undefined}
      aria-label={ariaLabel}
      aria-selected={ariaSelected}
      aria-expanded={ariaExpanded}
      aria-pressed={ariaPressed}
      aria-disabled={ariaDisabled}
      role={role}
      id={id}
      aria-controls={ariaControls}
      {...{ "data-rating": dataRating }}
    >
      {children}
    </SpineButton>
  );
}
