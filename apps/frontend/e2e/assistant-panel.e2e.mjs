/**
 * @file e2e/assistant-panel.e2e.mjs
 * @description Epic 43 / Story 43-09: end-to-end coverage for the assistant conversation panel at
 * /learn/assistant. Three journeys, each deterministic (no live model, no backend):
 *   (a) happy path — a guest sends a turn, the streamed reply appears, the turn completes and the
 *       guest turn counter increases;
 *   (b) quota — the sixth guest turn is refused with 429 `conversation_quota_exhausted`, the quota
 *       notice shows, the composer and send are disabled and no further POST is sent;
 *   (c) reconnect — the first stream drops after two tokens, the client reconnects with
 *       `Last-Event-ID`, and the replayed token is not duplicated in the final answer.
 * Run with `npm run e2e --workspace=@mandarin/frontend` (starts the Vite dev server unless
 * E2E_BASE_URL is set). The POST and the SSE stream are stubbed at the network layer.
 */
import { spawn } from "node:child_process";
import assert from "node:assert/strict";
import { chromium } from "playwright";

const PORT = 5199;
const BASE_URL = process.env.E2E_BASE_URL ?? `http://localhost:${PORT}`;
const GUEST_LIMIT = 5;
const TURN_ID_PREFIX = "turn";
const QUOTA_CODE = "conversation_quota_exhausted";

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

/** One SSE frame in text/event-stream form. */
function sseFrame(id, event, data) {
  return `id: ${id}\nevent: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
}

function corsHeaders(origin) {
  return {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Credentials": "true",
    "Access-Control-Allow-Headers": "Content-Type, Accept, Last-Event-ID",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  };
}

/**
 * Stubs the assistant backend on the page. `onPost(body, count)` returns `{status, body}` for the
 * nth POST; `onStream(lastEventId, count)` returns the SSE text for the nth GET of the stream. Every
 * other API call is refused with 401 so the guest path is taken without a backend.
 */
async function stubAssistant(page, { onPost, onStream }) {
  const seen = { posts: [], streams: [] };
  await page.route(/\/api\//, async (route) => {
    const req = route.request();
    const origin = req.headers().origin ?? BASE_URL;
    const cors = corsHeaders(origin);
    const path = new URL(req.url()).pathname;
    if (req.method() === "OPTIONS") {
      return route.fulfill({ status: 204, headers: cors, body: "" });
    }
    if (req.method() === "POST" && path.endsWith("/v1/assistant/turns")) {
      seen.posts.push(req.postDataJSON());
      const res = onPost(req.postDataJSON(), seen.posts.length);
      return route.fulfill({
        status: res.status,
        headers: cors,
        contentType: "application/json",
        body: JSON.stringify(res.body),
      });
    }
    if (req.method() === "GET" && /\/v1\/assistant\/turns\/[^/]+\/events$/.test(path)) {
      const lastEventId = req.headers()["last-event-id"];
      seen.streams.push({ lastEventId });
      return route.fulfill({
        status: 200,
        headers: { ...cors, "Cache-Control": "no-cache" },
        contentType: "text/event-stream",
        body: onStream(lastEventId, seen.streams.length),
      });
    }
    return route.fulfill({
      status: 401,
      headers: cors,
      contentType: "application/json",
      body: JSON.stringify({ code: "UNAUTHENTICATED", message: "not signed in" }),
    });
  });
  return seen;
}

/** Fully-streamed reply: two tokens, then done. */
function completeStream(turnId, pieces) {
  const tokens = pieces.map((text, i) => sseFrame(i + 1, "token", { turnId, text })).join("");
  const done = sseFrame(pieces.length + 1, "done", {
    turnId,
    usage: { inputTokens: 12, outputTokens: pieces.length },
  });
  return tokens + done;
}

async function openPanel(browser) {
  const context = await browser.newContext();
  const page = await context.newPage();
  await page.goto(`${BASE_URL}/learn/assistant`);
  const composer = page.getByRole("textbox", { name: "Message the assistant" });
  await composer.waitFor();
  return { context, page, composer };
}

function sendButton(page) {
  return page.getByRole("button", { name: "Send" });
}

async function sendTurn(page, composer, text) {
  await composer.fill(text);
  await sendButton(page).click();
}

/** Assistant reply bubbles in the transcript, by their text. */
function assistantReplies(page) {
  return page.locator(".turn-bubble").filter({ hasText: "Assistant" });
}

async function scenarioHappyPath(browser) {
  const { context, page, composer } = await openPanel(browser);
  try {
    await stubAssistant(page, {
      onPost: () => ({ status: 202, body: { turnId: `${TURN_ID_PREFIX}-happy` } }),
      onStream: (_last, _n) => completeStream(`${TURN_ID_PREFIX}-happy`, ["Hello", " there"]),
    });
    await page.getByText("Guest turns: 0 of 5").waitFor();

    await sendTurn(page, composer, "Say hello");

    await page.getByText("Hello there", { exact: true }).waitFor();
    await page.getByText("Guest turns: 1 of 5").waitFor();
    assert.equal(await assistantReplies(page).count(), 1, "one assistant reply after the turn");
    await page.getByRole("status").getByText("Assistant replied: Hello there").waitFor();
    assert.equal(await composer.isEnabled(), true, "composer re-enabled after done");
    assert.equal(await sendButton(page).isDisabled(), true, "send disabled with an empty draft");
    console.log("  (a) happy path: PASS");
  } finally {
    await context.close();
  }
}

async function scenarioQuotaExhausted(browser) {
  const { context, page, composer } = await openPanel(browser);
  try {
    const seen = await stubAssistant(page, {
      onPost: (_body, count) => {
        if (count <= GUEST_LIMIT)
          return { status: 202, body: { turnId: `${TURN_ID_PREFIX}-${count}` } };
        return {
          status: 429,
          body: { code: QUOTA_CODE, message: "Guest turn limit reached" },
        };
      },
      onStream: (_last, n) => completeStream(`${TURN_ID_PREFIX}-${n}`, ["Ok"]),
    });

    for (let turn = 1; turn <= GUEST_LIMIT; turn += 1) {
      await sendTurn(page, composer, `question ${turn}`);
      await page.getByText("Guest turns: " + turn + " of 5").waitFor();
      await page.getByRole("status").getByText("Assistant replied: Ok").waitFor();
    }

    await sendTurn(page, composer, "question 6");
    await page.getByText("Guest turn limit reached").waitFor();
    await page.getByText("You have used today's guest turns. Sign in to keep chatting.").waitFor();
    assert.equal(await composer.isDisabled(), true, "composer disabled on quota");
    assert.equal(await sendButton(page).isDisabled(), true, "send disabled on quota");

    await page.waitForTimeout(600);
    assert.equal(seen.posts.length, GUEST_LIMIT + 1, "no POST after the refused sixth turn");
    assert.equal(seen.streams.length, GUEST_LIMIT, "no stream opened for the refused turn");
    console.log("  (b) quota exhausted: PASS");
  } finally {
    await context.close();
  }
}

async function scenarioReconnect(browser) {
  const { context, page, composer } = await openPanel(browser);
  try {
    const turnId = `${TURN_ID_PREFIX}-reconnect`;
    const seen = await stubAssistant(page, {
      onPost: () => ({ status: 202, body: { turnId } }),
      onStream: (lastEventId, n) => {
        if (n === 1) {
          // Connection drops after two tokens: no terminal event, so the client reconnects.
          return (
            sseFrame(1, "token", { turnId, text: "Hel" }) +
            sseFrame(2, "token", { turnId, text: "lo" })
          );
        }
        // The reconnect replays event 2 (already delivered) and then continues to done.
        assert.equal(lastEventId, "2", "reconnect resumes from the last delivered id");
        return (
          sseFrame(2, "token", { turnId, text: "lo" }) +
          sseFrame(3, "token", { turnId, text: " there" }) +
          sseFrame(4, "done", { turnId, usage: { inputTokens: 9, outputTokens: 3 } })
        );
      },
    });

    await sendTurn(page, composer, "Greet me");

    await page
      .getByRole("status")
      .getByText("Assistant replied: Hello there")
      .waitFor({ timeout: 15000 });
    assert.equal(seen.posts.length, 1, "the turn is POSTed once across the reconnect");
    assert.equal(seen.streams.length, 2, "one drop, one reconnect");
    assert.equal(await assistantReplies(page).count(), 1, "one answer, not two");
    const text = await page.locator(".turn-bubble__text").last().textContent();
    assert.equal(text?.trim(), "Hello there", `no duplicated tokens (got "${text}")`);
    console.log("  (c) reconnect with Last-Event-ID: PASS");
  } finally {
    await context.close();
  }
}

const server = startServer();
let browser;
try {
  await waitForServer(BASE_URL);
  browser = await chromium.launch();
  console.log("e2e assistant-panel:");
  await scenarioHappyPath(browser);
  await scenarioQuotaExhausted(browser);
  await scenarioReconnect(browser);
  console.log("e2e assistant-panel: PASS");
} finally {
  await browser?.close();
  stopServer(server);
}
