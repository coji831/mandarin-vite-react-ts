/**
 * @file shared/constants/index.ts
 * @description Barrel exports for shared constants
 */

export { toneMap, toneMapKeys, TONE_BUTTONS_BASE } from "./toneMap";
export {
  root,
  dashboard_page,
  start_page,
  start_tone,
  session_page,
  test_quiz,
  test_mock,
  test_results,
  read_page,
  read_typing,
  speak_page,
  speak_prompt,
  hsk_page,
  hsk_bridge,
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
} from "./paths";
export { isQuizType } from "./quizTypes";
export { RUN_COPY, TONE_LABELS, NEUTRAL_TONE_LABEL } from "./runCopy";
export type { QuizTypeId } from "./quizTypes";
export { TABS, TAB_HIDDEN_SCREENS } from "./tabs";
export type { Tab, TabId, TabHiddenScreen } from "./tabs";
export {
  modeForArchetype,
  chromeForMode,
  resolveArchetype,
  resolvePageMode,
  resolveCurrentTab,
  resolveTabHiddenExit,
} from "./pageChrome";
export type { PageMode, RailState, TopBarState, ChromeState } from "./pageChrome";
export { SEARCH_PARAMS, withSearchParams, buildSearchParams } from "./searchParams";
export type { SearchParamName, SearchParamInput, BuildSearchParamsOptions } from "./searchParams";
