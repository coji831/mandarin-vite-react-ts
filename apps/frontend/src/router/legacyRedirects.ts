/**
 * legacyRedirects.ts — the addresses that moved (Epic 50 Story 50-1).
 *
 * The only place in the app that names an old address. `from` is a route
 * pattern; `to` receives the same `:params`, and the query and hash are kept by
 * `LegacyRedirect`. The route table in `docs/epics/epic-50/README.md` is the
 * contract.
 */
import {
  assistant_page,
  dashboard_page,
  hsk_bridge,
  hsk_page,
  library_foundations,
  library_foundations_reference,
  library_grammar,
  library_idioms,
  library_radicals,
  library_sounds,
  read_page,
  session_page,
  speak_page,
  speak_prompt,
  start_page,
  start_tone,
  test_mock,
  test_quiz,
  test_results,
  write_page,
} from "shared/constants";

type LegacyRedirectEntry = { from: string; to: string };

export const LEGACY_REDIRECTS: LegacyRedirectEntry[] = [
  { from: "/dashboard", to: dashboard_page },
  { from: "/learn/goal-router", to: start_page },
  { from: "/learn/tone-gate", to: start_tone },
  { from: "/practices", to: session_page },
  { from: "/practices/review", to: session_page },
  { from: "/learn/review", to: session_page },
  // Any other address under the removed hub lands on the session, as it used to
  // land on the hub.
  { from: "/practices/*", to: session_page },
  { from: "/practices/quiz", to: test_quiz },
  { from: "/learn/quiz", to: test_quiz },
  { from: "/learn/exam-prep/mock", to: test_mock },
  { from: "/learn/exam-prep/results", to: test_results },
  { from: "/learn/readers", to: read_page },
  { from: "/learn/readers/:passageId", to: `${read_page}/:passageId` },
  // Made for you is removed (Epic 54 / 54-2); both its old addresses land on the list.
  { from: "/learn/made-for-you", to: read_page },
  { from: "/read/made-for-you", to: read_page },
  { from: "/learn/speaking", to: speak_page },
  { from: "/learn/speaking-prompt", to: speak_prompt },
  { from: "/learn/exam-prep", to: hsk_page },
  { from: "/learn/bridge/transition", to: hsk_bridge },
  { from: "/learn/writing-practice", to: write_page },
  { from: "/learn/radicals", to: library_radicals },
  { from: "/learn/grammar", to: library_grammar },
  { from: "/learn/phonetic-clusters", to: library_sounds },
  { from: "/learn/chengyu", to: library_idioms },
  { from: "/learn/foundations", to: library_foundations },
  { from: "/learn/foundations/reference", to: library_foundations_reference },
  { from: "/learn", to: library_foundations },
  { from: "/learn/basic", to: library_foundations },
  { from: "/learn/flashcards/*", to: library_foundations },
  { from: "/learn/assistant", to: assistant_page },
];
