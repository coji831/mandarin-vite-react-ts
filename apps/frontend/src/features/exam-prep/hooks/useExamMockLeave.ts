/**
 * @file features/exam-prep/hooks/useExamMockLeave.ts
 * @description Open state for the mock's leave confirmation. "Close" opens it; "Keep going" closes it; "Leave"
 * is handled by the page, which discards the mock. Story 55-12.
 */
import { useState } from "react";

export interface UseExamMockLeaveResult {
  leaveOpen: boolean;
  openLeave: () => void;
  closeLeave: () => void;
}

export function useExamMockLeave(): UseExamMockLeaveResult {
  const [leaveOpen, setLeaveOpen] = useState(false);
  return {
    leaveOpen,
    openLeave: () => setLeaveOpen(true),
    closeLeave: () => setLeaveOpen(false),
  };
}
