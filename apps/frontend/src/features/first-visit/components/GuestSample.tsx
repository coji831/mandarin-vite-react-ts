/**
 * @file features/first-visit/components/GuestSample.tsx
 * @description Container for the guest sample at `/session` (Epic 52 / Story 52-5). Owns `useGuestSample` and the
 *   navigation; a device that already finished the sample goes to `/`, where guest Today shows its done state.
 */
import { Navigate, useNavigate } from "react-router-dom";
import { dashboard_page, register_page } from "shared/constants";
import { useGuestSample } from "../hooks/useGuestSample";
import { GuestSampleView } from "./GuestSampleView";

export function GuestSample() {
  const navigate = useNavigate();
  const sample = useGuestSample();

  if (sample.alreadyDone) {
    return <Navigate to={dashboard_page} replace />;
  }

  return (
    <GuestSampleView
      step={sample.step}
      meaningShown={sample.meaningShown}
      onClose={() => navigate(dashboard_page)}
      onShowAnswer={sample.showAnswer}
      onRate={sample.rate}
      onSkip={sample.skip}
      onToggleMeaning={sample.toggleMeaning}
      onFinish={sample.finish}
      onBackToToday={() => navigate(dashboard_page)}
      onCreateAccount={() => navigate(register_page)}
    />
  );
}
