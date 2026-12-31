#!/usr/bin/env node
// PreToolUse hook: refuses a search of the whole disk (`find /`, `find C:/`), which hangs a session.
let input = "";
for await (const chunk of process.stdin) input += chunk;
const command = JSON.parse(input || "{}").tool_input?.command ?? "";
if (/(^|[;&|]\s*)find\s+(\/|\/c|[A-Za-z]:[\\/]?)(\s|$)/.test(command)) {
  console.error(
    "Do not search the whole disk. Search the repo; the shared UI package is at apps/frontend/node_modules/@coji831/spine-react.",
  );
  process.exit(2);
}
