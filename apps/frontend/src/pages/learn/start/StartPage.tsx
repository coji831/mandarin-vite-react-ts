/**
 * @file pages/learn/start/StartPage.tsx
 * @description Thin route container for `/start` (Epic 52 / Story 52-2). The start screen and its state live in
 *   `features/first-visit`; the route guard for signed-in learners is applied in `router/LearnRoutes.tsx`.
 */
import { StartScreen } from "features/first-visit";

export function StartPage() {
  return <StartScreen />;
}
