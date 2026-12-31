/**
 * @file shared/hooks/useStoryDemo.ts
 * @description Demo-control state for the Storybook stories of the shared Dropdown, Modal and Sheet components.
 * A story renders a presentational tree and reads its demo state from one of these hooks, so no file under
 * `shared/components/` holds `useState` (frontend-component-architecture.md, Store placement). Storybook-only:
 * production screens do not call these hooks.
 */
import { useState } from "react";

/** Story-controlled Dropdown value; `null` is the "All levels" / no-selection state. */
export function useDropdownDemo<T>(initial: T | null) {
  const [value, setValue] = useState<T | null>(initial);
  return { value, setValue };
}

export type ModalSize = "sm" | "md" | "lg";

/** Which Modal size is open in the size catalog; `null` means none. */
export function useModalSizeDemo() {
  const [open, setOpen] = useState<ModalSize | null>(null);
  return { open, setOpen };
}

/** Open state for a Sheet opened from a trigger button. */
export function useSheetDemo() {
  const [isOpen, setIsOpen] = useState(false);
  return { isOpen, setIsOpen };
}
