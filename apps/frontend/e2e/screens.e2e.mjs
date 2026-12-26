/**
 * @file e2e/screens.e2e.mjs
 * @description Epic 50 / Story 50-5: compares built screens with `docs/design/ui-redesign/wireframes.html`.
 *
 * Every epic adds its screens to `SCREENS`. What is expected of a screen (tabs, tab order, current tab,
 * Menu button, Menu entries, main button wording) is read from the wireframe figure with the same id, so
 * the list holds only the id, the address and the state. An id the wireframe does not have fails the run.
 *
 * Also checked: no sideways scroll at 320 and 360 px, 44 px targets, and on a long page the last focusable
 * item is fully visible above the bottom bar. Each screen is saved beside its wireframe screen in
 * `verification-artifacts/screens/` (ignored by git).
 *
 * Run with `npm run e2e --workspace=@mandarin/frontend` (starts the Vite dev server unless E2E_BASE_URL is
 * set). No backend: the API is stubbed at the network layer, including the signed-in session.
 */
import { spawn } from "node:child_process";
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { fileURLToPath, pathToFileURL } from "node:url";
import { chromium } from "playwright";

const PORT = 5197;
const BASE_URL = process.env.E2E_BASE_URL ?? `http://localhost:${PORT}`;
const WIREFRAMES = new URL("../../../docs/design/ui-redesign/wireframes.html", import.meta.url);
const SHOTS = fileURLToPath(new URL("../../../verification-artifacts/screens/", import.meta.url));

const VIEWPORTS = [
  { name: "320", width: 320, height: 640, phone: true },
  { name: "360", width: 360, height: 740, phone: true },
  { name: "desktop", width: 1280, height: 800, phone: false },
];
const TARGET_MIN = 44;
/** A guest page taller than a phone screen, ending in a focusable control. */
const LONG_PAGE = "/settings";

/**
 * `state.auth` is `guest` or `user`; `state.menu` opens the top menu.
 *
 * `rebuiltIn`: the tab still shows today's page, so only the shell is compared with the wireframe (the
 * size and scroll checks still cover the whole page). The owning epic removes the field.
 * `deferred`: wireframe Menu entries a later epic adds, by epic number.
 * `differs`: a known, recorded difference from the wireframe, by check name, with what is built instead.
 * A `deferred` entry that has appeared, a `differs` that no longer differs, or a built value other than
 * the recorded one, fails the run.
 */
const SCREENS = [
  { id: "menu", address: "/", state: { auth: "user", menu: true }, deferred: { Feedback: 57 } },
  {
    id: "menu-guest",
    address: "/",
    state: { auth: "guest", menu: true },
    deferred: { Feedback: 57 },
  },
  {
    id: "notfound",
    address: "/no-such-page",
    state: { auth: "guest" },
    differs: {
      menuButton: { built: true, why: "the top bar keeps Menu on the not-found page" },
      currentTab: { built: null, why: "no tab is current on an unknown address (story 50-2)" },
    },
  },
  { id: "today-everyday", address: "/", state: { auth: "guest" }, rebuiltIn: 51 },
  { id: "read", address: "/read", state: { auth: "guest" }, rebuiltIn: 54 },
  { id: "speak", address: "/speak", state: { auth: "guest" }, rebuiltIn: 56 },
  { id: "hsk", address: "/hsk", state: { auth: "guest" }, rebuiltIn: 55 },
  { id: "progress", address: "/progress", state: { auth: "guest" }, rebuiltIn: 53 },
];

/** Reads what each listed screen must show. Throws when an id is not in the wireframe. */
async function readWireframes(browser) {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto(pathToFileURL(fileURLToPath(WIREFRAMES)).href);
  const expected = new Map();
  const unknown = [];
  for (const { id } of SCREENS) {
    const figure = page.locator(`figure[id="${id}"]`);
    if ((await figure.count()) !== 1) {
      unknown.push(id);
      continue;
    }
    const data = await figure.evaluate((node) => {
      const text = (el) => el.textContent.trim();
      const all = (root, selector) => [...root.querySelectorAll(selector)];
      const sheet = node.querySelector(".sheet");
      const root = node.querySelector(".scrim") ?? node.querySelector("main");
      const current = node.querySelector('nav[aria-label="tabs"] [aria-current="page"]');
      return {
        tabs: all(node, 'nav[aria-label="tabs"] a').map(text),
        currentTab: current ? text(current) : null,
        menuButton: all(node, "main a.btn").some((a) => !a.closest(".sheet") && text(a) === "Menu"),
        menu: sheet && {
          entries: all(sheet, "a.btn")
            .map(text)
            .filter((label) => label !== "Close"),
          notes: all(sheet, "p").map(text),
        },
        primary: all(root, ".sp-btn-primary").map(text),
      };
    });
    const shot = await figure.locator(".phone").screenshot();
    expected.set(id, { ...data, shot });
  }
  await context.close();
  assert.equal(
    unknown.length,
    0,
    `screen id not in wireframes.html: ${unknown.map((id) => `"${id}"`).join(", ")}`,
  );
  return expected;
}

/** Stubs every API call: a guest is refused; a signed-in user gets a profile and nothing else. */
async function stubApi(page, auth) {
  await page.route(/\/v1\//, async (route) => {
    const req = route.request();
    if (!["fetch", "xhr"].includes(req.resourceType())) return route.continue();
    const headers = {
      "Access-Control-Allow-Origin": req.headers().origin ?? BASE_URL,
      "Access-Control-Allow-Credentials": "true",
      "Access-Control-Allow-Headers": "Content-Type, Accept, Authorization",
      "Access-Control-Allow-Methods": "GET, POST, PUT, PATCH, DELETE, OPTIONS",
    };
    const json = (status, body) =>
      route.fulfill({
        status,
        headers,
        contentType: "application/json",
        body: JSON.stringify(body),
      });
    if (req.method() === "OPTIONS") return route.fulfill({ status: 204, headers, body: "" });
    if (auth === "user") {
      if (new URL(req.url()).pathname.endsWith("/v1/auth/me")) {
        const user = { id: "u-e2e", email: "learner@example.test", displayName: "Learner" };
        return json(200, { success: true, data: { user } });
      }
      return json(503, { code: "UNAVAILABLE", message: "not stubbed" });
    }
    return json(401, { code: "UNAUTHENTICATED", message: "not signed in" });
  });
}

async function openScreen(browser, viewport, address, state) {
  const context = await browser.newContext({
    viewport: { width: viewport.width, height: viewport.height },
    reducedMotion: "reduce",
  });
  await context.addInitScript((signedIn) => {
    // The consent banner is not part of any screen; answer it before the app reads it.
    localStorage.setItem("mandarin:error-capture-consent:v1", "denied");
    if (signedIn) localStorage.setItem("accessToken", "e2e-token");
  }, state.auth === "user");
  const page = await context.newPage();
  await stubApi(page, state.auth);
  await page.goto(`${BASE_URL}${address}`);
  // h2: a full-page error state (Speak with no backend) has no h1.
  await page.locator("main :is(h1, h2)").first().waitFor();
  await page.waitForLoadState("networkidle");
  if (state.menu) {
    await page.getByRole("button", { name: "Menu", exact: true }).click();
    await page.getByRole("dialog", { name: "Menu" }).waitFor();
  }
  return { context, page };
}

/** What the built page shows. A tab counts as shown only when it can be seen and hit. */
function readApp(page) {
  return page.evaluate(() => {
    const text = (el) => el.textContent.trim();
    const visible = (el) =>
      el.checkVisibility({ visibilityProperty: true }) && el.getBoundingClientRect().width > 0;
    const hit = (el) => {
      const r = el.getBoundingClientRect();
      return el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2));
    };
    const all = (root, selector) => [...root.querySelectorAll(selector)].filter(visible);
    const tabs = all(document, 'nav[aria-label="Main navigation"] a')
      .filter(hit)
      .map((el) => ({ el, rect: el.getBoundingClientRect() }))
      // Visual order: top to bottom (rail), then left to right (bar).
      .sort((a, b) => a.rect.top - b.rect.top || a.rect.left - b.rect.left)
      .map(({ el }) => el);
    const dialog = document.querySelector('[role="dialog"]');
    const current = tabs.find((el) => el.getAttribute("aria-current") === "page");
    return {
      tabs: tabs.map(text),
      currentTab: current ? text(current) : null,
      menuButton: all(document, "header button").some((el) => text(el) === "Menu"),
      menu: dialog && {
        entries: all(dialog, "nav a").map(text),
        notes: all(dialog, "p").map(text),
      },
      primary: all(dialog ?? document.querySelector("main"), ".sp-btn-primary").map(text),
    };
  });
}

/** Every element that could scroll sideways, or clip content that should have wrapped. */
function sidewaysScroll(page) {
  return page.evaluate(() =>
    [document.documentElement, document.body]
      .concat([...document.querySelectorAll("main.app-content, .sp-modal__body")])
      .filter((el) => el.scrollWidth > el.clientWidth)
      .map((el) => `${el.className || el.tagName} is ${el.scrollWidth} wide in ${el.clientWidth}`),
  );
}

/** Visible controls whose hit area is under 44 px. With a dialog open, only the dialog can be used. */
function smallTargets(page) {
  return page.evaluate((min) => {
    const scope = document.querySelector('[role="dialog"]') ?? document.body;
    const controls = scope.querySelectorAll(
      "a[href], button, input:not([type=hidden]), select, textarea, summary, [role=button]",
    );
    return [...controls].flatMap((control) => {
      // A checkbox or radio is pressed through its label.
      const el = control.matches("[type=checkbox], [type=radio]")
        ? (control.closest("label") ?? control)
        : control;
      if (!el.checkVisibility({ visibilityProperty: true })) return [];
      // A link inside a sentence is sized by its line (WCAG 2.5.8 exception).
      if (el.matches("p a") && getComputedStyle(el).display === "inline") return [];
      const { width, height } = el.getBoundingClientRect();
      if (width === 0 || height === 0) return [];
      if (width >= min - 0.5 && height >= min - 0.5) return [];
      // The hit area can be larger than the box (a card title button stretched over its card):
      // every corner of a 44 px square around the centre must still press this control.
      el.scrollIntoView({ block: "center", inline: "center" });
      const rect = el.getBoundingClientRect();
      const reach = min / 2 - 1;
      const corners = [-reach, reach].flatMap((dx) => [-reach, reach].map((dy) => [dx, dy]));
      const stretched = corners.every(([dx, dy]) =>
        el.contains(
          document.elementFromPoint(rect.x + rect.width / 2 + dx, rect.y + rect.height / 2 + dy),
        ),
      );
      if (stretched) return [];
      const name = el.getAttribute("aria-label") || el.textContent.trim() || el.tagName;
      return [`"${name}" is ${Math.round(width)}x${Math.round(height)}`];
    });
  }, TARGET_MIN);
}

/** Runs one comparison, turning a failed assertion into a line of the report. */
function compare(failures, label, actual, expected, source = "wireframe") {
  try {
    assert.deepEqual(actual, expected);
  } catch {
    failures.push(
      `${label}: built ${JSON.stringify(actual)}, ${source} ${JSON.stringify(expected)}`,
    );
  }
}

/** Like `compare`, but a recorded difference must still differ, and in the recorded way. */
function compareUnlessRecorded(failures, screen, label, actual, expected) {
  const recorded = screen.differs?.[label];
  if (!recorded) return compare(failures, label, actual, expected);
  if (actual === expected) failures.push(`${label}: recorded as different but now matches`);
  else compare(failures, label, actual, recorded.built, "recorded difference");
}

async function checkScreen(page, screen, wanted, viewport) {
  const failures = [];
  const built = await readApp(page);
  compare(failures, "tabs shown, in order", built.tabs, wanted.tabs);
  if (wanted.tabs.length > 0) {
    compareUnlessRecorded(failures, screen, "currentTab", built.currentTab, wanted.currentTab);
  }
  if (wanted.menu) {
    const deferred = Object.keys(screen.deferred ?? {});
    for (const label of deferred) {
      if (!wanted.menu.entries.includes(label))
        failures.push(`deferred "${label}" not in wireframe`);
    }
    const entries = wanted.menu.entries.filter((label) => !deferred.includes(label));
    compare(failures, "menu entries", built.menu?.entries, entries);
    compare(failures, "menu notes", built.menu?.notes, wanted.menu.notes);
  } else {
    compareUnlessRecorded(failures, screen, "menuButton", built.menuButton, wanted.menuButton);
  }
  if (!screen.rebuiltIn) compare(failures, "main button", built.primary, wanted.primary);
  if (viewport.phone) {
    failures.push(...(await sidewaysScroll(page)).map((line) => `sideways scroll: ${line}`));
  }
  failures.push(...(await smallTargets(page)).map((line) => `target under 44 px: ${line}`));
  return failures;
}

/** Saves the wireframe screen (left) and the built screen (right) in one image. */
async function saveSideBySide(browser, path, wireframe, built) {
  const context = await browser.newContext({ viewport: { width: 600, height: 400 } });
  const page = await context.newPage();
  const img = (buffer) => `<img src="data:image/png;base64,${buffer.toString("base64")}">`;
  await page.setContent(
    `<body style="margin:0;display:inline-flex;gap:24px;padding:24px;align-items:flex-start;background:#888">${img(wireframe)}${img(built)}</body>`,
  );
  const body = await page.locator("body").boundingBox();
  await page.setViewportSize({ width: Math.ceil(body.width), height: Math.ceil(body.height) });
  await page.screenshot({ path, fullPage: true });
  await context.close();
}

/** Focus the last control of a long page: the bottom bar must not cover it. */
async function checkLastItemAboveBar(browser, viewport) {
  const { context, page } = await openScreen(browser, viewport, LONG_PAGE, { auth: "guest" });
  try {
    const result = await page.evaluate(() => {
      const main = document.querySelector("main.app-content");
      const items = [...main.querySelectorAll("a[href], button, input, select, textarea")].filter(
        (el) => !el.disabled && el.checkVisibility({ visibilityProperty: true }),
      );
      const last = items.at(-1);
      const overflow = main.scrollHeight - main.clientHeight;
      last.focus({ preventScroll: true });
      // The least scroll that reveals it leaves it at the very bottom edge of the scroll area.
      last.scrollIntoView({ block: "nearest" });
      const rect = last.getBoundingClientRect();
      // With no bar on screen nothing bounds the item, which is a failure, not a pass.
      const bar = document.querySelector(".bottom-nav")?.getBoundingClientRect();
      const hits = [rect.top + 2, rect.bottom - 2].every((y) =>
        last.contains(document.elementFromPoint(rect.x + rect.width / 2, y)),
      );
      return {
        name: last.textContent.trim() || last.getAttribute("aria-label") || last.tagName,
        overflow,
        focused: document.activeElement === last,
        bottom: rect.bottom,
        barTop: bar?.height ? bar.top : null,
        hits,
      };
    });
    const failures = [];
    if (result.overflow <= 0) failures.push(`${LONG_PAGE} does not scroll, so nothing was tested`);
    if (!result.focused) failures.push(`"${result.name}" did not take focus`);
    if (result.barTop === null) failures.push("there is no bottom bar, so nothing was tested");
    // Half a pixel of layout rounding is not cover.
    else if (result.bottom > result.barTop + 0.5 || !result.hits) {
      failures.push(
        `"${result.name}" is covered (bottom ${result.bottom}, bar top ${result.barTop})`,
      );
    }
    return failures;
  } finally {
    await context.close();
  }
}

async function waitForServer(url, timeoutMs = 60000) {
  const end = Date.now() + timeoutMs;
  while (Date.now() < end) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {
      /* not up yet */
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error(`Dev server did not start at ${url}`);
}

function startServer() {
  if (process.env.E2E_BASE_URL) return null;
  return spawn("npx", ["vite", "--port", String(PORT), "--strictPort"], {
    cwd: new URL("..", import.meta.url),
    shell: true,
    stdio: "ignore",
  });
}

function stopServer(server) {
  if (!server) return;
  if (process.platform === "win32") spawn("taskkill", ["/pid", String(server.pid), "/t", "/f"]);
  else server.kill();
}

/** Prints one line per check and returns the number of failures. */
function report(label, failures) {
  console.log(`  ${label}: ${failures.length === 0 ? "PASS" : "FAIL"}`);
  for (const line of failures) console.log(`    - ${line}`);
  return failures.length;
}

async function main() {
  const browser = await chromium.launch();
  let server = null;
  try {
    console.log("screens e2e");
    const wireframes = await readWireframes(browser);
    server = startServer();
    await waitForServer(BASE_URL);
    await mkdir(SHOTS, { recursive: true });
    let failed = 0;
    for (const screen of SCREENS) {
      for (const [check, { why }] of Object.entries(screen.differs ?? {})) {
        console.log(`  note ${screen.id} differs (${check}): ${why}`);
      }
      for (const [label, epic] of Object.entries(screen.deferred ?? {})) {
        console.log(`  note ${screen.id} lacks "${label}" until epic ${epic}`);
      }
      const wanted = wireframes.get(screen.id);
      for (const viewport of VIEWPORTS) {
        const { context, page } = await openScreen(browser, viewport, screen.address, screen.state);
        try {
          const failures = await checkScreen(page, screen, wanted, viewport);
          const path = `${SHOTS}${screen.id}-${viewport.name}.png`;
          await saveSideBySide(browser, path, wanted.shot, await page.screenshot());
          failed += report(`${screen.id} @ ${viewport.name}`, failures);
        } finally {
          await context.close();
        }
      }
    }
    for (const viewport of VIEWPORTS.filter((v) => v.phone)) {
      failed += report(
        `last item above the bottom bar @ ${viewport.name}`,
        await checkLastItemAboveBar(browser, viewport),
      );
    }
    console.log(`  screenshots: ${SHOTS}`);
    assert.equal(failed, 0, `${failed} screen check failure(s)`);
  } finally {
    await browser.close();
    stopServer(server);
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
