/**
 * pageChrome.ts — the mode/chrome half of the Focus-First design system.
 *
 * The spine design system already delivers the WIDTH consequence of a page's
 * archetype (PageShell -> PageStack -> PageGrid via --page-measure-*). This
 * module delivers the MODE/CHROME consequence: every route is either
 * **Browse** (rail expanded + standard top bar) or **Focus** (rail collapsed
 * icon rail + recessed top bar), with `auth` as the explicit neither case
 * (no rail). Mode is derived from the page's archetype — never ad hoc
 * (page-archetypes.md §0: the dual-mode chrome law).
 *
 * Single source of truth:
 *   - The archetype -> mode -> chrome derivation lives here.
 *   - The route -> archetype table lives here (route strings must match
 *     `.github/page-inventory.json` `route` values exactly — the
 *     `design-audit:foundation` chrome check parses this table for parity).
 *   - Which tab is current, and which screens have no tabs at all, read the
 *     one list in `tabs.ts` (Epic 50 Story 50-2). A hidden screen renders
 *     neither rail nor bar, whatever its mode.
 */
import { normalizeReviewItemType } from "@mandarin/shared-constants";
import { isQuizType } from "./quizTypes";
import { TAB_HIDDEN_SCREENS, TABS, type TabId } from "./tabs";

export type PageMode = "browse" | "focus" | "auth";
export type RailState = "expanded" | "collapsed" | "none";
export type TopBarState = "standard" | "recessed" | "none";

export type ChromeState = {
  rail: RailState;
  topbar: TopBarState;
};

/** Archetypes whose mode is Focus (rail collapsed + recessed top bar). */
const FOCUS_ARCHETYPES: ReadonlySet<string> = new Set(["detail", "wizard"]);

/**
 * modeForArchetype — the archetype -> mode law (page-archetypes.md §0).
 *   detail | wizard  -> focus
 *   auth             -> auth (neither Browse nor Focus; no rail)
 *   everything else  -> browse
 */
export function modeForArchetype(archetype: string | null | undefined): PageMode {
  if (archetype === "auth") return "auth";
  if (archetype != null && FOCUS_ARCHETYPES.has(archetype)) return "focus";
  return "browse";
}

/**
 * chromeForMode — the mode -> chrome law.
 *   focus  -> rail collapsed (icon rail) + recessed top bar
 *   auth   -> rail none + standard top bar (AppLayout keeps the top bar
 *             on auth pages — page-archetypes.md lists `top-bar: none`
 *             for the archetype, but the app deliberately keeps the top bar so
 *             auth pages are never a dead end; the chrome consequence here
 *             records what the app actually renders.)
 *   browse -> rail expanded + standard top bar
 */
export function chromeForMode(mode: PageMode): ChromeState {
  switch (mode) {
    case "focus":
      return { rail: "collapsed", topbar: "recessed" };
    case "auth":
      return { rail: "none", topbar: "standard" };
    case "browse":
      return { rail: "expanded", topbar: "standard" };
  }
}

type RouteArchetypeEntry = {
  /** Route path; exact entries match only `pathname === path`. */
  path: string;
  /** Exact-match flag (route equals `path`), vs prefix match. */
  exact?: boolean;
  /** Archetype the route declares (mirrors .github/page-inventory.json). */
  archetype: string;
};

/**
 * Route -> archetype table. Mirrors the ledger's conforms routes
 * (`.github/page-inventory.json`); paths are literals so the design-audit
 * chrome parity check can parse this table. Exact routes are matched first,
 * then the longest matching prefix.
 */
const ROUTE_ARCHETYPES: RouteArchetypeEntry[] = [
  { path: "/", exact: true, archetype: "overview" }, // DashboardPage
  // /session is ONE route with two surfaces (rework-proposal §4/§7), as is the
  // quiz. The no-query reading is the daily run (51-6): a session, so Focus.
  // A review query (?type=&filter=) that starts no session renders the picker
  // (Browse). The query-dependent choice is in SESSION_QUERY_ROUTES below, which
  // resolveArchetype consults first; the table records the no-query archetype,
  // and the ledger records the same value for bare /session.
  { path: "/session", exact: true, archetype: "detail" }, // SessionPage (daily run, 51-6)
  { path: "/test/quiz", exact: true, archetype: "empty" }, // QuizPage (no ?type=)
  { path: "/test/mock", exact: true, archetype: "detail" }, // ExamMockIntroPage (Epic 46 46-7; Epic 55 55-12)
  { path: "/test/mock/question", exact: true, archetype: "detail" }, // ExamMockQuestionPage (Epic 55 55-12)
  { path: "/test/results", exact: true, archetype: "reports" }, // ExamResultsPage (Epic 46 46-7)
  { path: "/test/results/", archetype: "reports" }, // ExamResultsPage, a past sitting (Epic 55 55-13)
  { path: "/start", exact: true, archetype: "wizard" }, // StartPage (Epic 52 / 52-2)
  { path: "/start/tone", exact: true, archetype: "wizard" }, // ToneGatePage: listening practice (Epic 52 52-3)
  { path: "/read", exact: true, archetype: "overview" }, // ReadersPage (the list)
  { path: "/read/", archetype: "detail" }, // ReaderPage (a reading session is Focus)
  { path: "/speak", exact: true, archetype: "overview" }, // SpeakingPage: the speaking hub (Epic 56 56-4)
  { path: "/speak/prompt", exact: true, archetype: "detail" }, // SpeakingPromptPage (Epic 37 37-6)
  { path: "/hsk", exact: true, archetype: "list" }, // ExamPrepPage (Epic 46 46-7)
  { path: "/hsk/bridge", exact: true, archetype: "wizard" }, // BridgeTransitionPage (Epic 41 41-8)
  { path: "/hsk/quick-test", exact: true, archetype: "detail" }, // QuickTestIntroPage (Epic 55 55-14)
  { path: "/hsk/quick-test/question", exact: true, archetype: "detail" }, // QuickTestQuestionPage (Epic 55 55-14)
  { path: "/hsk/quick-test/result", exact: true, archetype: "detail" }, // QuickTestResultPage (Epic 55 55-14)
  { path: "/write", exact: true, archetype: "detail" }, // WritingPracticePage (Epic 36 36-3; Epic 55 55-11 Focus detail)
  { path: "/library", archetype: "list" }, // LibraryPage
  { path: "/library/radicals", exact: true, archetype: "overview" }, // RadicalsPage
  { path: "/library/grammar", exact: true, archetype: "overview" }, // GrammarPage
  { path: "/library/sounds", exact: true, archetype: "overview" }, // PhoneticClustersPage
  { path: "/library/idioms", exact: true, archetype: "overview" }, // ChengyuPage
  { path: "/library/foundations", exact: true, archetype: "wizard" }, // FoundationsPage (Blueprint)
  { path: "/library/foundations/reference", exact: true, archetype: "reports" }, // reference index
  { path: "/assistant", exact: true, archetype: "detail" }, // AssistantPage (Epic 43 43-08)
  { path: "/progress", archetype: "settings" }, // ProgressPage
  { path: "/progress/exams", exact: true, archetype: "settings" }, // ProgressExamsPage (Epic 53 / 53-4)
  { path: "/profile", archetype: "profile" }, // ProfilePage
  { path: "/settings", archetype: "settings" }, // SettingsPage
  { path: "/auth", archetype: "auth" }, // Login/Register (no rail)
];

/**
 * Routes whose mode depends on the QUERY, because one route hosts two surfaces
 * (rework-proposal §4 + §7): a picker/empty entry surface (Browse) and a live
 * session (Focus). A session is `detail`/Focus by the dual-mode chrome law, and
 * the learner has not started one until the query holds values the page accepts:
 * anything else renders the picker.
 */
type SessionQueryEntry = {
  path: string;
  /** Archetype while the query starts no session (the entry surface). */
  entryArchetype: string;
  /** Archetype of the session. */
  sessionArchetype: string;
  /** The test the page applies before it renders a session. */
  startsSession: (params: URLSearchParams) => boolean;
};

const SESSION_QUERY_ROUTES: SessionQueryEntry[] = [
  {
    path: "/session",
    entryArchetype: "overview",
    sessionArchetype: "detail",
    // Bare /session is the daily run (51-6): a session with no review query. The review
    // (?type= or ?filter=) auto-starts only with a known type AND a filter; any other query
    // renders the picker.
    startsSession: (params) =>
      (!params.has("type") && !params.has("filter")) ||
      (normalizeReviewItemType(params.get("type")) !== null && Boolean(params.get("filter"))),
  },
  {
    path: "/test/quiz",
    entryArchetype: "empty",
    sessionArchetype: "detail",
    // QuizPage renders the picker for an unregistered type.
    startsSession: (params) => isQuizType(params.get("type")),
  },
];

/** Resolve a route pathname (+ optional query) to its declared archetype. */
export function resolveArchetype(pathname: string, search = ""): string {
  // Query-dependent override FIRST for the two routes that host two surfaces:
  // the no-query reading is the table's declared archetype (the ledger records
  // that), and a valid session query promotes the route to its session
  // archetype. Evaluated before the table lookup so an EXACT table entry cannot
  // short-circuit it.
  const sessionRoute = SESSION_QUERY_ROUTES.find((r) => r.path === pathname);
  if (sessionRoute) {
    return sessionRoute.startsSession(new URLSearchParams(search))
      ? sessionRoute.sessionArchetype
      : sessionRoute.entryArchetype;
  }

  const exact = ROUTE_ARCHETYPES.find((r) => r.exact && pathname === r.path);
  if (exact) return exact.archetype;

  const prefix = ROUTE_ARCHETYPES.filter((r) => !r.exact)
    .sort((a, b) => b.path.length - a.path.length)
    .find((r) => pathname.startsWith(r.path));
  return prefix?.archetype ?? "overview";
}

/**
 * Resolve a route pathname to its mode (browse | focus | auth).
 * `search` is required for the two routes that host a session on a query
 * (`/session`, `/test/quiz`) — AppLayout passes `location.search`.
 */
export function resolvePageMode(pathname: string, search = ""): PageMode {
  return modeForArchetype(resolveArchetype(pathname, search));
}

/** A trailing slash reaches the same route, so it must resolve the same way. */
function trimSlash(pathname: string): string {
  return pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;
}

function covers(root: string, pathname: string, subPages: boolean): boolean {
  if (pathname === root) return true;
  return subPages && pathname.startsWith(`${root}/`);
}

/** The tab that owns `pathname`, or null (library, settings, not found, ...). */
export function resolveCurrentTab(pathname: string): TabId | null {
  const path = trimSlash(pathname);
  const tab = TABS.find((t) => t.owns.some((root) => covers(root, path, root !== "/")));
  return tab?.id ?? null;
}

/**
 * On a screen without tabs, the address its Close link leads to; null on every
 * screen that shows the tabs.
 */
export function resolveTabHiddenExit(pathname: string, search = ""): string | null {
  const path = trimSlash(pathname);
  const screen = TAB_HIDDEN_SCREENS.find((s) => covers(s.path, path, s.subPages === true));
  if (!screen) return null;
  if (screen.sessionOnly) {
    const session = SESSION_QUERY_ROUTES.find((r) => r.path === screen.path);
    if (!session?.startsSession(new URLSearchParams(search))) return null;
  }
  return screen.closeTo;
}

/** True on a screen that draws its own way out (`tabs.ts`, `ownExit`), so the shell adds no Close bar. */
export function hasOwnExit(pathname: string): boolean {
  const path = trimSlash(pathname);
  return TAB_HIDDEN_SCREENS.some(
    (s) => s.ownExit === true && covers(s.path, path, s.subPages === true),
  );
}
