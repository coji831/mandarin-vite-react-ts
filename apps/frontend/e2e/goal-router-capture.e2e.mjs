/**
 * @file e2e/goal-router-capture.e2e.mjs
 * @description Epic 48 / Story 48-11: browser capture of `/learn/goal-router` at 1280 px and 375 px for
 * the states listed in `features/goal-router/docs/design.md`, plus a 44 x 44 CSS px touch-target scan
 * on interactive elements at 375 px. Attaches to a dev server that is already running
 * (`E2E_BASE_URL`, default `http://localhost:5173`); it never spawns one. The backend must answer
 * `/api/v1/goal-router/preview` (start it with `npm run db:test:run -- src/nest/main.ts` in apps/backend).
 * Writes PNGs, `touch-targets-375.json` and `states-manifest.json` into
 * `docs/epics/epic-48/evidence/48-11/`. Asserts no horizontal overflow at either width.
 * Run from the repo root: `node apps/frontend/e2e/goal-router-capture.e2e.mjs`.
 */
import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const BASE_URL = process.env.E2E_BASE_URL ?? "http://localhost:5173";
const OUT_DIR = fileURLToPath(
  new URL("../../../docs/epics/epic-48/evidence/48-11/", import.meta.url),
);
const PREVIEW_ROUTE = "**/v1/goal-router/preview";
const TOUCH_MIN = 44;

const VIEWPORTS = [
  { width: 1280, height: 800, mobile: false },
  { width: 375, height: 812, mobile: true },
];

const OBJECTIVE_LABEL = "Certification or academic — HSK exams, formal study";
const HORIZON_LABEL = "Within 3 months";
const HANDWRITING_LABEL = "Willing to handwrite the HSK subset";
const EMPTY_BOTH_TITLE = "Preview of both loops arrives with the loops";
const SLOT_EMPTY_TITLE = "Preview arrives with the loop";
const ERROR_TITLE = "Could not load the loop previews";

const manifest = [];
const touchFindings = [];
const consoleErrors = [];
let hiddenInputsSkipped = 0;

function continueButton(page) {
  return page.getByRole("button", { name: "Continue", exact: true });
}

async function openRouter(page) {
  await page.goto(`${BASE_URL}/learn/goal-router`);
  await page.getByRole("heading", { name: "Your main goal" }).waitFor({ timeout: 60000 });
  // Decline the app-level crash-report consent banner (the privacy-preserving choice), so it does
  // not overlay the goal-router capture or the touch-target measurement.
  const decline = page.getByRole("button", { name: "No thanks", exact: true });
  if (await decline.isVisible().catch(() => false)) await decline.click();
}

async function answerStep1(page) {
  await page.getByText(OBJECTIVE_LABEL, { exact: true }).click();
  await continueButton(page).click();
  await page.getByRole("heading", { name: "Your timeline" }).waitFor();
}

async function answerStep2(page) {
  await page.getByText(HORIZON_LABEL, { exact: true }).click();
  await continueButton(page).click();
  await page.getByRole("heading", { name: "Handwriting" }).waitFor();
}

async function answerStep3(page) {
  await page.getByText(HANDWRITING_LABEL, { exact: true }).click();
  await continueButton(page).click();
  await page.getByRole("heading", { name: "Preview both loops, then choose" }).waitFor();
}

async function walkToStep4(page) {
  await openRouter(page);
  await answerStep1(page);
  await answerStep2(page);
  await answerStep3(page);
}

async function shot(page, viewportLabel, name) {
  const file = `${viewportLabel}-${name}.png`;
  await page.screenshot({ path: `${OUT_DIR}${file}`, fullPage: true });
  manifest.push({ file, viewport: viewportLabel, state: name });
  return file;
}

async function assertNoOverflow(page, label) {
  const result = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  assert.ok(
    result.scrollWidth <= result.clientWidth,
    `${label}: horizontal overflow (${result.scrollWidth} > ${result.clientWidth})`,
  );
}

// Interactive-element boxes measured inside the page. Visually hidden native inputs (1-2 px boxes
// behind a label) are excluded and counted, because the wrapping label is the touch target.
function scanTargets(page, step) {
  return page.evaluate((stepNumber) => {
    function selectorOf(el) {
      const parts = [];
      let node = el;
      while (node && node.nodeType === 1 && node !== document.body) {
        const tag = node.tagName.toLowerCase();
        if (node.id) {
          parts.unshift(`${tag}#${node.id}`);
          break;
        }
        const cls = [...node.classList]
          .slice(0, 2)
          .map((c) => `.${CSS.escape(c)}`)
          .join("");
        const siblings = node.parentElement
          ? [...node.parentElement.children].filter((c) => c.tagName === node.tagName)
          : [];
        const nth = siblings.length > 1 ? `:nth-of-type(${siblings.indexOf(node) + 1})` : "";
        parts.unshift(`${tag}${cls}${nth}`);
        node = node.parentElement;
      }
      return parts.join(" > ");
    }
    const nodes = [
      ...document.querySelectorAll(
        'button, a[href], label, input:not([type="hidden"]), select, textarea, [role="radio"], [role="button"], [role="link"]',
      ),
    ];
    let hiddenInputs = 0;
    const targets = [];
    for (const el of nodes) {
      const r = el.getBoundingClientRect();
      const cs = getComputedStyle(el);
      if (cs.display === "none" || cs.visibility === "hidden") continue;
      if (r.width === 0 || r.height === 0) continue;
      if (el.tagName === "INPUT" && (r.width <= 2 || r.height <= 2)) {
        hiddenInputs += 1;
        continue;
      }
      targets.push({
        step: stepNumber,
        selector: selectorOf(el),
        tag: el.tagName.toLowerCase(),
        text: (el.textContent || el.getAttribute("aria-label") || "").trim().slice(0, 60),
        width: Math.round(r.width * 10) / 10,
        height: Math.round(r.height * 10) / 10,
      });
    }
    return { targets, hiddenInputs };
  }, step);
}

// The touch-target scan is a 375 px check; the 1280 px pass records nothing.
async function recordTouchTargets(page, step, vp) {
  if (vp.width !== 375) return;
  const { targets, hiddenInputs } = await scanTargets(page, step);
  for (const t of targets) touchFindings.push(t);
  hiddenInputsSkipped += hiddenInputs;
}

function attachConsole(page, label) {
  page.on("pageerror", (err) =>
    consoleErrors.push({ label, kind: "pageerror", text: err.message }),
  );
  page.on("console", (msg) => {
    if (msg.type() === "error") consoleErrors.push({ label, kind: "console", text: msg.text() });
  });
  // Log the path (no query string) of every failed response, so a console 4xx is attributable.
  page.on("response", (res) => {
    if (res.status() >= 400) {
      consoleErrors.push({
        label,
        kind: "response",
        text: `${res.status()} ${res.request().method()} ${new URL(res.url()).pathname}`,
      });
    }
  });
}

async function newPage(browser, vp) {
  const context = await browser.newContext({
    viewport: { width: vp.width, height: vp.height },
    isMobile: vp.mobile,
    hasTouch: vp.mobile,
  });
  const page = await context.newPage();
  return { context, page };
}

async function runFlow(browser, vp) {
  const label = String(vp.width);
  const { context, page } = await newPage(browser, vp);
  attachConsole(page, `${label}:flow`);
  try {
    await openRouter(page);
    const cont = continueButton(page);
    assert.equal(await cont.isDisabled(), true, "step 1 Continue is disabled before a choice");
    await shot(page, label, "step1-default-continue-disabled");
    await recordTouchTargets(page, 1, vp);
    await assertNoOverflow(page, `${label}:step1`);

    await page.getByText(OBJECTIVE_LABEL, { exact: true }).click();
    await shot(page, label, "step1-certification-selected");
    await cont.click();

    await page.getByRole("heading", { name: "Your timeline" }).waitFor();
    await page.getByText(HORIZON_LABEL, { exact: true }).click();
    await recordTouchTargets(page, 2, vp);
    await continueButton(page).hover();
    await shot(page, label, "step2-continue-hover");

    // focus-visible: move keyboard focus onto Continue, then screenshot the ring.
    for (let i = 0; i < 40; i += 1) {
      const onContinue = await page.evaluate(
        () => document.activeElement?.textContent?.trim() === "Continue",
      );
      if (onContinue) break;
      await page.keyboard.press("Tab");
    }
    assert.equal(
      await page.evaluate(() => document.activeElement?.textContent?.trim() === "Continue"),
      true,
      "keyboard Tab reaches the step 2 Continue button",
    );
    await shot(page, label, "step2-continue-focus-visible");

    // active: hold the pointer down on Continue, capture, then release (the click advances).
    const box = await continueButton(page).boundingBox();
    assert.ok(box, "step 2 Continue has a box");
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await shot(page, label, "step2-continue-active");
    await page.mouse.up();

    await page.getByRole("heading", { name: "Handwriting" }).waitFor();
    await page.getByText(HANDWRITING_LABEL, { exact: true }).click();
    await recordTouchTargets(page, 3, vp);
    await shot(page, label, "step3-handwriting-selected");
    await continueButton(page).click();

    await page.getByRole("heading", { name: "Preview both loops, then choose" }).waitFor();
    await page.getByRole("heading", { name: "Standard HSK Loop" }).waitFor({ timeout: 30000 });
    await page.getByRole("heading", { name: "Fast Casual Loop" }).waitFor({ timeout: 30000 });
    await recordTouchTargets(page, 4, vp);
    await shot(page, label, "step4-default-both-loops-live");
    await assertNoOverflow(page, `${label}:step4`);
  } finally {
    await context.close();
  }
}

async function runPreviewVariant(browser, vp, name, handler, waitFor) {
  const label = String(vp.width);
  const { context, page } = await newPage(browser, vp);
  attachConsole(page, `${label}:${name}`);
  try {
    await page.route(PREVIEW_ROUTE, handler.route);
    await walkToStep4(page);
    await waitFor.visible(page);
    await shot(page, label, name);
    if (name === "step4-loading-skeleton") {
      // Rendered heights of the loading descendants, to prove the token-derived 176px skeleton.
      const heights = await page.evaluate(() => [
        ...new Set(
          [...document.querySelectorAll('[aria-busy="true"] *')]
            .map((el) => Math.round(el.getBoundingClientRect().height))
            .filter((h) => h >= 100),
        ),
      ]);
      manifest[manifest.length - 1].renderedHeightsPx = heights;
    }
    await recordTouchTargets(page, 4, vp);
    await assertNoOverflow(page, `${label}:${name}`);
    handler.afterShot?.();
  } finally {
    handler.afterShot?.();
    await context.close();
  }
}

async function runAll() {
  mkdirSync(OUT_DIR, { recursive: true });
  const browser = await chromium.launch();
  try {
    for (const vp of VIEWPORTS) {
      await runFlow(browser, vp);

      // loading: hold the preview response until the skeleton is captured.
      let release;
      const gate = new Promise((resolve) => {
        release = resolve;
      });
      await runPreviewVariant(
        browser,
        vp,
        "step4-loading-skeleton",
        {
          route: async (route) => {
            await gate;
            await route.continue();
          },
          afterShot: () => release(),
        },
        {
          visible: (page) => page.locator('[aria-busy="true"]').first().waitFor({ timeout: 30000 }),
        },
      );

      // error: preview request fails with the server envelope.
      await runPreviewVariant(
        browser,
        vp,
        "step4-error-try-again",
        {
          route: (route) =>
            route.fulfill({
              status: 500,
              contentType: "application/json",
              body: JSON.stringify({ code: "LOAD_FAILED", message: "Failed to load previews" }),
            }),
        },
        {
          visible: (page) =>
            page.getByText(ERROR_TITLE, { exact: true }).waitFor({ timeout: 30000 }),
        },
      );

      // both slots null: the both-null empty copy.
      await runPreviewVariant(
        browser,
        vp,
        "step4-empty-both-slots",
        {
          route: (route) =>
            route.fulfill({
              status: 200,
              contentType: "application/json",
              body: JSON.stringify({ standardHsk: null, fastCasual: null }),
            }),
        },
        { visible: (page) => page.getByText(EMPTY_BOTH_TITLE).waitFor({ timeout: 30000 }) },
      );

      // fast_casual slot null with the standard slot live: the per-slot Empty. The live backend now
      // returns both loops, so this state is produced by stubbing the null at the network layer.
      await runPreviewVariant(
        browser,
        vp,
        "step4-empty-fast-casual-slot-stubbed",
        {
          route: async (route) => {
            const response = await route.fetch();
            const body = await response.json();
            body.fastCasual = null;
            await route.fulfill({
              status: 200,
              contentType: "application/json",
              body: JSON.stringify(body),
            });
          },
        },
        { visible: (page) => page.getByText(SLOT_EMPTY_TITLE).waitFor({ timeout: 30000 }) },
      );
    }
  } finally {
    await browser.close();
  }

  const failing = touchFindings.filter((t) => t.width < TOUCH_MIN || t.height < TOUCH_MIN);
  writeFileSync(
    `${OUT_DIR}touch-targets-375.json`,
    JSON.stringify(
      {
        viewport: 375,
        minimum: TOUCH_MIN,
        measuredElements: touchFindings.length,
        hiddenInputsSkipped,
        belowMinimum: failing.length,
        below: failing,
        all: touchFindings,
      },
      null,
      2,
    ),
  );
  writeFileSync(
    `${OUT_DIR}states-manifest.json`,
    JSON.stringify({ captures: manifest, consoleErrors }, null, 2),
  );
  console.log(
    `goal-router capture: ${manifest.length} screenshots; touch targets measured ${touchFindings.length}, below ${TOUCH_MIN}x${TOUCH_MIN}: ${failing.length}`,
  );
  console.log("goal-router capture: PASS");
}

await runAll();
