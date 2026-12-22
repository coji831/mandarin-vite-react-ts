/**
 * paths.ts — Route path constants
 *
 * Central source of truth for all route paths in the application.
 * Use these constants instead of hardcoded strings in route definitions and navigation.
 *
 * Story 17.7: Added phase-gated Learn tab routes and Practices routes.
 */

const root = "/";

// Account pages (Story 22.4) — thin placeholder routes reachable from the UserMenu.
const profile_page = root + "profile";
const settings_page = root + "settings";

const dashboard_page = root;
// VisFix W6b: explicit alias so /dashboard works as well as / (nav keeps using "/").
const dashboard_route = root + "dashboard";
const learn_page = root + "learn";
const learn_basic = learn_page + "/basic";
const auth_page = root + "auth";
const login_page = auth_page + "/login";
const register_page = auth_page + "/register";

// Phase-gated Learn tab routes (wireframe Section 1.3)
const learn_foundations = learn_page + "/foundations";
// The dense reference index — a sibling surface of the Blueprint wizard, never
// a sub-route of it (rework-proposal §3): one is the guided task, the other is
// the lookup. Both are first-class; neither is a dead end.
const learn_foundations_reference = learn_foundations + "/reference";
// Goal-based router wizard (Epic 30, Story 30-5; owner-approved Q7 route).
const learn_goal_router = learn_page + "/goal-router";
// Shared Pinyin & Tone Gate wizard (Epic 31 Story 31-8; moved Epic 29 Story 29-6).
const learn_tone_gate = learn_page + "/tone-gate";
// Speaking practice surface — A1 shadowing + A2 read-aloud (Epic 31 Story 31-7).
const learn_speaking = learn_page + "/speaking";
// Guided 15-minute speaking prompt (Epic 37; constant added in 37-5, page lands in 37-6).
const learn_speaking_prompt = learn_page + "/speaking-prompt";
// Writing practice — trace-and-self-grade canvas (Epic 36 Story 36-3).
const learn_writing_practice = learn_page + "/writing-practice";
const learn_radicals = learn_page + "/radicals";
const learn_grammar = learn_page + "/grammar";
const learn_phonetic_clusters = learn_page + "/phonetic-clusters";
const learn_readers = learn_page + "/readers";
const learn_chengyu = learn_page + "/chengyu";
// Path-switch transition wizard (Epic 41 Story 41-8): Fast Casual to Standard HSK.
const learn_bridge_transition = learn_page + "/bridge/transition";
// Assistant conversation panel — text SSE chat (Epic 43 Story 43-08; detail archetype, Focus).
const learn_assistant = learn_page + "/assistant";
// Made-for-You detail page: one lesson built from studied items (Epic 44 Story 44-07; detail archetype, Focus).
const learn_made_for_you = learn_page + "/made-for-you";
// HSK exam prep (Epic 46 Story 46-7): part picker (list), timed mock (detail, Focus), results (reports).
const learn_exam_prep = learn_page + "/exam-prep";
const learn_exam_prep_mock = learn_exam_prep + "/mock";
const learn_exam_prep_results = learn_exam_prep + "/results";

// Practice routes (wireframe Section 1.3)
const practices_page = "/practices";
const practices_review = "/practices/review";
const practices_quiz = "/practices/quiz";

// Progress page (quick-tile + nav target)
const progress_page = "/progress";

// Admin telemetry KPI reports page (Epic 47 Story 47-10; reports archetype). Behind ProtectedRoute; the
// backend's admin guard on GET /v1/admin/telemetry/kpis is the authority, not this route.
const admin_telemetry_kpis = "/admin/telemetry";

export {
  root,
  profile_page,
  settings_page,
  dashboard_page,
  dashboard_route,
  learn_page,
  learn_foundations,
  learn_foundations_reference,
  learn_goal_router,
  learn_tone_gate,
  learn_speaking,
  learn_speaking_prompt,
  learn_writing_practice,
  learn_radicals,
  learn_grammar,
  learn_phonetic_clusters,
  learn_readers,
  learn_chengyu,
  learn_bridge_transition,
  learn_assistant,
  learn_made_for_you,
  learn_exam_prep,
  learn_exam_prep_mock,
  learn_exam_prep_results,
  practices_page,
  practices_review,
  practices_quiz,
  progress_page,
  admin_telemetry_kpis,
  learn_basic,
  auth_page,
  login_page,
  register_page,
};
