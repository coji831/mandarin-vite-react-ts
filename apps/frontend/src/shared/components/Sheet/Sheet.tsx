/**
 * Sheet — a modal sheet (Epic 50 Story 50-3): at the bottom of a phone screen,
 * a side panel above 767px. Same DOM at every width; only the CSS differs.
 *
 * Built on spine's `Modal`, which owns the focus trap, Escape, scrim click,
 * scroll lock and return of focus. Local until spine ships a sheet (spine#3).
 */
import { useCallback, useLayoutEffect, useRef, type ReactNode } from "react";
import { Modal } from "@coji831/spine-react";
import "./Sheet.css";

export type SheetProps = {
  isOpen: boolean;
  onClose: () => void;
  /** Heading of the sheet and accessible name of the dialog. */
  title: string;
  children: ReactNode;
};

export function Sheet({ isOpen, onClose, title, children }: SheetProps) {
  // `Modal` restarts its focus handling when `onClose` changes identity, which
  // drops focus out of the dialog. Hand it one callback for the sheet's life.
  const onCloseRef = useRef(onClose);
  useLayoutEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);
  const close = useCallback(() => onCloseRef.current(), []);

  return (
    <Modal
      isOpen={isOpen}
      onClose={close}
      closeLabel="Close"
      title={title}
      size="sm"
      className="sheet"
    >
      {children}
    </Modal>
  );
}
