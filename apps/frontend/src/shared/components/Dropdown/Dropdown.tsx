
/**
 * Dropdown — Mandarin's generic-value select, on spine's Select frame.
 *
 * The value model is the consumer's: a filter's "no choice" is `null`, and stroke counts are
 * numbers. spine's `SelectOption` is `{ value: string }` because a DOM `<select>` can only carry
 * strings, so this adapter maps between them in one place instead of at four call sites.
 */
import { Select } from "@coji831/spine-react";

export interface DropdownOption<TValue = string | number | null> {
  value: TValue;
  label: string;
  disabled?: boolean;
}

export interface DropdownProps<TValue = string | number | null> {
  value: TValue;
  options: DropdownOption<TValue>[];
  onChange: (value: TValue) => void;
  placeholder?: string;
  /** Visible field label; forwarded as the accessible name. */
  label?: string;
  ariaLabel?: string;
  id?: string;
  className?: string;
}

const toKey = (value: unknown): string => (value === null || value === undefined ? "" : String(value));

export function Dropdown<TValue = string | number | null>({
  value,
  options,
  onChange,
  placeholder,
  label,
  ariaLabel,
  id,
  className,
}: DropdownProps<TValue>) {
  return (
    <Select
      value={toKey(value)}
      options={options.map((option) => ({
        value: toKey(option.value),
        label: option.label,
        disabled: option.disabled,
      }))}
      onChange={(key) => {
        const picked = options.find((option) => toKey(option.value) === key);
        if (picked) onChange(picked.value);
      }}
      placeholder={placeholder}
      aria-label={ariaLabel ?? label}
      id={id}
      className={className}
    />
  );
}
