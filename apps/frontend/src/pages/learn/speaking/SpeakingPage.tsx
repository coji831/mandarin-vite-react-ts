/**
 * @file pages/learn/speaking/SpeakingPage.tsx
 * @description Thin route container for `/learn/speaking` (Epic 31 Story
 * 31-7; README Design note §1). The speaking surface, state and services live
 * in `features/speaking`; this page is the route target only.
 *
 * No guard, no redirect: every Learn route renders for every visitor (A25),
 * and guest scoring is enforced server-side by the demo quota, not by a route
 * guard. The format comes from the inbound link (`?format=shadowing` default
 * | `?format=read-aloud`).
 */
import { SpeakingSurface } from "features/speaking";

export function SpeakingPage() {
  return <SpeakingSurface />;
}
