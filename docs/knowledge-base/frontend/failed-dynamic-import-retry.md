---
purpose: Why Retry after a failed dynamic import() reloads the page
status: active
last-verified: 2026-12-23
type: guide
---

# Retrying a Failed Dynamic Import

**Category:** Frontend Development
**Last Updated:** December 23, 2026

## Problem

A lazily loaded chunk fails to download (offline, blocked request, stale deploy). A Retry button calls `import()`
again and nothing happens: the browser caches the failed module request for the life of the document, so no new
request is sent.

## Practice

- Retry by reloading the page (`window.location.reload()`), not by repeating the `import()`.
- Offer no Retry while offline, because the reload would lose the running app.
- Keep the app usable without the chunk, and say what is missing in an alert.
- A mocked loader in a unit test does not show this. Check it in a production build with the chunk request
  blocked, then unblocked.

## Source

Epic 49, story 49-3: the traditional script map. Observed in Chromium 149; other browsers were not checked.
Code: `apps/frontend/src/features/script-preference/hooks/useScriptPreference.ts`.
