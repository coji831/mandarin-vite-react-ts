/**
 * tabs.ts — the five tabs and the screens that hide them (Epic 50 Story 50-2).
 *
 * One list, read by both bars (`SideNav` rail, `BottomNav` bar) and by
 * `pageChrome.ts`. A later epic that adds a page adds it here, nowhere else.
 * No tab is ever locked or hidden by learning phase.
 */
import {
  auth_page,
  dashboard_page,
  hsk_page,
  progress_page,
  quick_test_intro,
  quick_test_question,
  quick_test_result,
  read_page,
  session_page,
  speak_page,
  speak_prompt,
  start_page,
  start_tone,
  test_mock,
  test_mock_question,
  test_quiz,
  test_results,
  write_page,
} from "./paths";
import type { IconName } from "shared/components";

export type TabId = "today" | "read" | "speak" | "hsk" | "progress";

export type Tab = {
  id: TabId;
  label: string;
  /** The tab root: where a click on the tab lands. */
  path: string;
  /** Sanctioned icon name (ADR-010 / Q8). */
  icon: IconName;
  /** Addresses this tab is current on. Each one also covers its sub-pages, except `/`. */
  owns: string[];
};

export const TABS: Tab[] = [
  { id: "today", label: "Today", path: dashboard_page, icon: "home", owns: [dashboard_page] },
  { id: "read", label: "Read", path: read_page, icon: "book", owns: [read_page] },
  { id: "speak", label: "Speak", path: speak_page, icon: "mic", owns: [speak_page] },
  {
    id: "hsk",
    label: "HSK",
    path: hsk_page,
    icon: "quiz",
    owns: [hsk_page, write_page, test_quiz, test_mock, test_mock_question, test_results],
  },
  {
    id: "progress",
    label: "Progress",
    path: progress_page,
    icon: "progress",
    owns: [progress_page],
  },
];

export type TabHiddenScreen = {
  path: string;
  /** Where the top bar's Close link leads, since the screen has no tabs. */
  closeTo: string;
  /** Also hides the tabs on every sub-page. */
  subPages?: boolean;
  /** Hidden only once the session is running (see `pageChrome` session-query routes). */
  sessionOnly?: boolean;
  /** The screen draws its own way out, so no top bar with Close is added above it. */
  ownExit?: boolean;
};

export const TAB_HIDDEN_SCREENS: TabHiddenScreen[] = [
  { path: start_page, closeTo: dashboard_page, ownExit: true },
  { path: start_tone, closeTo: dashboard_page, ownExit: true },
  { path: session_page, closeTo: dashboard_page, sessionOnly: true },
  { path: test_quiz, closeTo: hsk_page, sessionOnly: true },
  // The test screens draw their own Close or Back to HSK, so the shell adds none.
  { path: test_mock, closeTo: hsk_page, ownExit: true },
  { path: test_mock_question, closeTo: hsk_page, ownExit: true },
  { path: test_results, closeTo: hsk_page, ownExit: true },
  { path: quick_test_intro, closeTo: hsk_page, ownExit: true },
  { path: quick_test_question, closeTo: hsk_page, ownExit: true },
  { path: quick_test_result, closeTo: hsk_page, ownExit: true },
  { path: speak_prompt, closeTo: speak_page, ownExit: true },
  { path: auth_page, closeTo: dashboard_page, subPages: true, ownExit: true },
];
