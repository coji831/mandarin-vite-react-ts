/**
 * @file features/quick-test/components/QuickTestUndoNotice.tsx
 * @description The quick test's undo on the Progress page. Presentational: `useQuickTestUndo` owns the state.
 */
import { Alert } from "@coji831/spine-react";
import { Button } from "shared/components";
import { QUICK_TEST_UNDO_ERROR, quickTestUndoCopy, quickTestUndoneCopy } from "../constants";
import type { QuickTestUndoStatus } from "../hooks";

export interface QuickTestUndoNoticeProps {
  count: number;
  status: QuickTestUndoStatus;
  onUndo: () => void;
}

export function QuickTestUndoNotice({ count, status, onUndo }: QuickTestUndoNoticeProps) {
  if (status === "undone") return <Alert tone="neutral" title={quickTestUndoneCopy(count)} />;
  if (count === 0) return null;
  return (
    <Alert tone="neutral" title={quickTestUndoCopy(count)}>
      {status === "failed" && <p className="font-sm text-error m-0">{QUICK_TEST_UNDO_ERROR}</p>}
      <Button variant="secondary" disabled={status === "undoing"} onClick={onUndo}>
        Undo the quick test
      </Button>
    </Alert>
  );
}
