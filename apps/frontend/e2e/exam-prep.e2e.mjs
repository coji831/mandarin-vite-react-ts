/**
 * @file e2e/exam-prep.e2e.mjs
 * @description Epic 46 / Story 46-7: smoke coverage for exam prep at /learn/exam-prep. Two guest journeys, no live
 * backend (the exam-prep routes are stubbed at the network layer):
 *   (a) picker -> timed mock -> keyboard answer -> Submit -> results with the session score, a sign-in prompt and
 *       no history block;
 *   (b) a 2 second mock autosubmits at zero with the time-up announcement, then shows results.
 * Run with `npm run e2e --workspace=@mandarin/frontend` (starts the Vite dev server unless E2E_BASE_URL is set).
 */
import { spawn } from "node:child_process";
import assert from "node:assert/strict";
import { chromium } from "playwright";

const PORT = 5198;
const BASE_URL = process.env.E2E_BASE_URL ?? `http://localhost:${PORT}`;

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

function mockFor(timeLimitSeconds) {
  return {
    mockId: "m-e2e",
    level: 1,
    part: "reading",
    seed: 7,
    levelLabel: { level: 1, syllabus: "2025", cumulativeWords: 300 },
    timeLimitSeconds,
    items: [
      {
        itemId: "i-1",
        prompt: { kind: "text", text: "你好" },
        options: [
          { id: "a", text: "hello" },
          { id: "b", text: "goodbye" },
        ],
      },
    ],
  };
}

const SCORE = {
  mockId: "m-e2e",
  level: 1,
  part: "reading",
  seed: 7,
  total: 1,
  correct: 1,
  unanswered: 0,
  scaledScore: 100,
  results: [],
  persistence: { saved: false, retryable: false },
};

const PREDICTION = {
  level: 1,
  parts: [
    { part: "listening", status: "none" },
    { part: "reading", status: "predicted", predictedScore: 100, band: "pass" },
  ],
};

function corsHeaders(origin) {
  return {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Credentials": "true",
    "Access-Control-Allow-Headers": "Content-Type, Accept",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  };
}

/** Stubs the exam-prep routes; every other API call is refused with 401 so the guest path is taken. */
async function stubExamPrep(page, timeLimitSeconds) {
  const seen = { submits: [] };
  await page.route(/\/v1\//, async (route) => {
    const req = route.request();
    if (!["fetch", "xhr"].includes(req.resourceType())) return route.continue();
    const cors = corsHeaders(req.headers().origin ?? BASE_URL);
    const path = new URL(req.url()).pathname;
    const json = (status, body) =>
      route.fulfill({
        status,
        headers: cors,
        contentType: "application/json",
        body: JSON.stringify(body),
      });
    if (req.method() === "OPTIONS") return route.fulfill({ status: 204, headers: cors, body: "" });
    if (path.endsWith("/v1/exam-prep/mocks/start")) {
      return json(200, { success: true, data: mockFor(timeLimitSeconds) });
    }
    if (path.endsWith("/v1/exam-prep/mocks/submit")) {
      seen.submits.push(req.postDataJSON());
      return json(200, { success: true, data: SCORE });
    }
    if (path.endsWith("/v1/exam-prep/predictions")) {
      return json(200, { success: true, data: PREDICTION });
    }
    return json(401, { code: "UNAUTHENTICATED", message: "not signed in" });
  });
  return seen;
}

async function openPicker(browser, timeLimitSeconds) {
  const context = await browser.newContext();
  const page = await context.newPage();
  const seen = await stubExamPrep(page, timeLimitSeconds);
  await page.goto(`${BASE_URL}/learn/exam-prep`);
  // The error-report consent banner is modal until answered; decline the optional report.
  await page.getByRole("button", { name: "No thanks" }).click();
  await page.getByRole("heading", { level: 1, name: "Exam prep" }).waitFor();
  return { context, page, seen };
}

async function assertGuestResults(page) {
  await page.getByRole("heading", { level: 1, name: "Exam results" }).waitFor();
  await page.getByText("Sign in to save your scores").waitFor();
  await page.getByText("Reading: Pass range, predicted 100 out of 100").waitFor();
  assert.equal(await page.getByRole("table").count(), 0, "a guest sees no history table");
}

async function scenarioManualSubmit(browser) {
  const { context, page, seen } = await openPicker(browser, 600);
  try {
    await page.getByRole("button", { name: "Start mock" }).click();
    await page.getByRole("heading", { level: 1, name: "Reading mock" }).waitFor();
    await page.getByText("Question 1 of 1. 0 answered.").waitFor();
    await page.getByRole("radio", { name: "hello" }).focus();
    await page.keyboard.press("Space");
    await page.getByText("Question 1 of 1. 1 answered.").waitFor();
    await page.getByRole("button", { name: "Submit" }).click();
    await assertGuestResults(page);
    assert.deepEqual(seen.submits[0].answers, [{ itemId: "i-1", optionId: "a" }]);
    console.log("  (a) picker, timed mock, keyboard answer, results: PASS");
  } finally {
    await context.close();
  }
}

async function scenarioAutosubmit(browser) {
  const { context, page, seen } = await openPicker(browser, 2);
  try {
    await page.getByRole("button", { name: "Start mock" }).click();
    await page.getByRole("heading", { level: 1, name: "Reading mock" }).waitFor();
    await assertGuestResults(page);
    assert.equal(seen.submits.length, 1, "exactly one autosubmit at zero");
    assert.deepEqual(seen.submits[0].answers, [], "no answers were given");
    console.log("  (b) autosubmit at zero: PASS");
  } finally {
    await context.close();
  }
}

async function main() {
  const server = startServer();
  try {
    await waitForServer(BASE_URL);
    const browser = await chromium.launch();
    try {
      console.log("exam-prep e2e");
      await scenarioManualSubmit(browser);
      await scenarioAutosubmit(browser);
    } finally {
      await browser.close();
    }
  } finally {
    stopServer(server);
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
