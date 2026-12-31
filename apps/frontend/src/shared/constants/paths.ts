/**
 * paths.ts — Route path constants
 *
 * Central source of truth for all route paths in the application.
 * Use these constants instead of hardcoded strings in route definitions and navigation.
 *
 * Epic 50 Story 50-1: short addresses that match the five tabs. Addresses that
 * moved are listed once, in `router/legacyRedirects.ts`.
 */

const root = "/";

// Today tab
const dashboard_page = root;

// Onboarding
const start_page = "/start";
const start_tone = "/start/tone";

// Session and tests
const session_page = "/session";
const test_quiz = "/test/quiz";
const test_mock = "/test/mock";
// The timed mock's question screens (Epic 55 / Story 55-12): one 40-item mock, reached from the intro.
const test_mock_question = "/test/mock/question";
const test_results = "/test/results";
// A past mock read as a whole (Epic 55 / Story 55-13): the same results view, from the stored sitting.
const test_results_sitting = "/test/results/:sittingId";

// Read tab
const read_page = "/read";
const read_typing = "/read/typing";

// Speak tab
const speak_page = "/speak";
const speak_prompt = "/speak/prompt";

// HSK tab
const hsk_page = "/hsk";
const hsk_bridge = "/hsk/bridge";
// Grammar patterns by HSK level (Epic 55 / Story 55-10): levels 1 and 2 only, not the library grammar filter.
const hsk_grammar = "/hsk/grammar";
// Quick test (Epic 55 / Story 55-14): the intro, the ten questions, and the result. Guests reach the first two only.
const quick_test_intro = "/hsk/quick-test";
const quick_test_question = "/hsk/quick-test/question";
const quick_test_result = "/hsk/quick-test/result";
const write_page = "/write";

// Library
const library_page = "/library";
const library_radicals = "/library/radicals";
const library_grammar = "/library/grammar";
const library_sounds = "/library/sounds";
const library_idioms = "/library/idioms";
const library_foundations = "/library/foundations";
// The dense reference index — a sibling surface of the Blueprint wizard, never
// a sub-route of it (rework-proposal §3): one is the guided task, the other is
// the lookup. Both are first-class; neither is a dead end.
const library_foundations_reference = "/library/foundations/reference";

const assistant_page = "/assistant";

// Progress tab
const progress_page = "/progress";
// Past mock exams and quizzes, owned by the Progress tab (Epic 53 / Story 53-4).
const progress_exams_page = "/progress/exams";

// Account pages (Story 22.4) — thin placeholder routes reached from the top menu and Settings.
const profile_page = "/profile";
const settings_page = "/settings";

const auth_page = "/auth";
const login_page = "/auth/login";
const register_page = "/auth/register";

// Admin telemetry KPI reports page (Epic 47 Story 47-10; reports archetype). Behind ProtectedRoute; the
// backend's admin guard on GET /v1/admin/telemetry/kpis is the authority, not this route.
const admin_telemetry_kpis = "/admin/telemetry";

export {
  root,
  dashboard_page,
  start_page,
  start_tone,
  session_page,
  test_quiz,
  test_mock,
  test_mock_question,
  test_results,
  test_results_sitting,
  read_page,
  read_typing,
  speak_page,
  speak_prompt,
  hsk_page,
  hsk_bridge,
  hsk_grammar,
  quick_test_intro,
  quick_test_question,
  quick_test_result,
  write_page,
  library_page,
  library_radicals,
  library_grammar,
  library_sounds,
  library_idioms,
  library_foundations,
  library_foundations_reference,
  assistant_page,
  progress_page,
  progress_exams_page,
  profile_page,
  settings_page,
  auth_page,
  login_page,
  register_page,
  admin_telemetry_kpis,
};
