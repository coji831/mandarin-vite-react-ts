/**
 * @file features/first-visit/components/ListeningPractice.tsx
 * @description Container for the listening practice, the tone step (Epic 52 / Story 52-3). Owns
 *   `useListeningPractice` and passes its state to the presentational `ListeningPracticeView`.
 */
import { useListeningPractice } from "../hooks/useListeningPractice";
import { ListeningPracticeView } from "./ListeningPracticeView";

export function ListeningPractice() {
  const practice = useListeningPractice();
  return <ListeningPracticeView {...practice} />;
}
