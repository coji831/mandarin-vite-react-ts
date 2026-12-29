/**
 * @file features/first-visit/components/GuestToday.tsx
 * @description Container for guest Today at `/` (Epic 52 / Story 52-5). Shows the done state when this device has a
 *   finished sample, otherwise the sample offer. Navigation only; `GuestTodayView` renders.
 */
import { useNavigate } from "react-router-dom";
import { login_page, read_page, register_page, session_page } from "shared/constants";
import { useGuestSampleDone } from "../hooks/useGuestSampleDone";
import { GuestTodayView } from "./GuestTodayView";

export function GuestToday() {
  const navigate = useNavigate();
  const done = useGuestSampleDone();

  return (
    <GuestTodayView
      done={done}
      onTry={() => navigate(session_page)}
      onCreateAccount={() => navigate(register_page)}
      onSignIn={() => navigate(login_page)}
      onRead={() => navigate(read_page)}
    />
  );
}
