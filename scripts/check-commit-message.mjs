#!/usr/bin/env node

/**
 * check-commit-message.mjs - Conventional Commits format on a branch's authored commits.
 *
 * WHY THIS EXISTS
 *   `docs/templates/commit-message-template.md` and `docs/guides/conventions/git.md` define the
 *   commit rule: `<type>(<scope>): <description>` with a 72-character subject. It was a written
 *   convention with nothing reading it, so a subject can drift past the template (an 80-character
 *   subject on HEAD is the case that prompted this gate) and no gate notices. This checks every
 *   non-merge commit the branch authors, so the rule is enforceable instead of advisory.
 *
 * WHAT IT CHECKS
 *   R1 Subject (first line): `<type>(<scope>): <description>`, scope optional.
 *      - type in feat, fix, docs, style, refactor, test, chore (lowercase);
 *      - `: ` between the header and a non-empty description;
 *      - scope, when present, comma-separated lowercase tokens: `[a-z0-9][a-z0-9._/-]*`,
 *        `epic-<digits>`, `story-<digits>-<digits>`, no spaces inside the parentheses;
 *      - description starts with `[a-z0-9]`, no trailing period, no trailing whitespace;
 *      - subject at most 72 characters.
 *   R2 If the message has more than one line, line 2 must be empty. Trailing blank lines are fine.
 *   R3 Body and footer lines are allowed and not otherwise validated.
 *   Merge commits (more than one parent, or a subject starting `Merge `) are skipped and counted.
 *
 * Usage:
 *   node scripts/check-commit-message.mjs                 # <merge-base(origin/main|main, HEAD)>..HEAD
 *   node scripts/check-commit-message.mjs --range <revset>
 *   node scripts/check-commit-message.mjs --commit <rev>
 *   node scripts/check-commit-message.mjs --message "<text>"
 *   node scripts/check-commit-message.mjs --message-file <path>
 *
 * Exit codes: 0 = no findings (an empty range passes) · 1 = at least one finding · 2 = usage/IO error.
 */

import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

const TYPES = ["feat", "fix", "docs", "style", "refactor", "test", "chore"];
const SUBJECT_LIMIT = 72;
const SCOPE_TOKEN = /^[a-z0-9][a-z0-9._/-]*$/;
const EPIC_SCOPE = /^epic-\d+$/;
const STORY_SCOPE = /^story-\d+-\d+$/;
const SCISSORS = "# ------------------------ >8 ------------------------";

const USAGE = `Usage:
  node scripts/check-commit-message.mjs
  node scripts/check-commit-message.mjs --range <revset>
  node scripts/check-commit-message.mjs --commit <rev>
  node scripts/check-commit-message.mjs --message "<text>"
  node scripts/check-commit-message.mjs --message-file <path>`;

class CliError extends Error {}

function git(args) {
  const result = spawnSync("git", args, { cwd: ROOT, encoding: "utf8" });
  if (result.error) throw new CliError(`git ${args[0]} failed: ${result.error.message}`);
  return result;
}

const pad = (v, w) => String(v) + " ".repeat(Math.max(0, w - String(v).length));

/** Validate one commit message and return every finding, never stopping at the first. */
function validateMessage(raw) {
  const message = String(raw).replace(/\r\n/g, "\n");
  const lines = message.split("\n");
  const subject = lines[0] ?? "";
  const findings = [];

  if (message.trim() === "") return ["commit message is empty"];

  if (subject.length > SUBJECT_LIMIT) {
    findings.push(`subject is ${subject.length} characters; the limit is ${SUBJECT_LIMIT}`);
  }
  if (subject !== subject.trimEnd()) {
    findings.push("subject has trailing whitespace");
  }

  const colon = subject.indexOf(":");
  let header;
  let description = "";
  if (colon === -1) {
    findings.push('subject is missing ": " between the type/scope and the description');
    header = subject;
  } else {
    header = subject.slice(0, colon);
    const rest = subject.slice(colon + 1);
    if (rest !== "") {
      if (!rest.startsWith(" ")) findings.push('missing a space after ":"');
      description = rest.startsWith(" ") ? rest.slice(1) : rest;
    }
    if (description === "") findings.push("description is empty");
  }

  let type = header;
  let scope = null;
  if (header.includes("(") || header.includes(")")) {
    const match = header.match(/^([^(]*)\((.*)\)$/);
    if (!match) {
      findings.push(`malformed type/scope header "${header}"`);
    } else {
      type = match[1];
      scope = match[2];
    }
  }

  if (type === "") {
    findings.push(`type is missing; expected one of ${TYPES.join(", ")}`);
  } else if (!TYPES.includes(type)) {
    findings.push(`type "${type}" is not one of ${TYPES.join(", ")}`);
  }

  if (scope !== null) {
    if (scope === "") {
      findings.push("scope is empty; omit the parentheses or name a lowercase token");
    } else {
      if (/\s/.test(scope)) {
        findings.push(`scope "${scope}" must not contain spaces; comma-separate tokens instead`);
      }
      for (const token of scope.split(",")) {
        if (token === "") {
          findings.push("scope has an empty token");
          continue;
        }
        if (token !== token.trim()) {
          findings.push(`scope token "${token}" has surrounding spaces`);
        }
        if (!SCOPE_TOKEN.test(token)) {
          findings.push(`scope token "${token}" must match [a-z0-9][a-z0-9._/-]* (lowercase)`);
        } else if (token.startsWith("epic-") && !EPIC_SCOPE.test(token)) {
          findings.push(`scope "${token}" must be epic-<digits> (e.g. epic-28)`);
        } else if (token.startsWith("story-") && !STORY_SCOPE.test(token)) {
          findings.push(`scope "${token}" must be story-<digits>-<digits> (e.g. story-28-1)`);
        }
      }
    }
  }

  if (colon !== -1 && description.trim() !== "") {
    if (!/^[a-z0-9]/.test(description)) {
      findings.push("description must start with a lowercase letter or a digit");
    }
    if (description.endsWith(".")) {
      findings.push("description must not end with a period");
    }
  }

  if (lines.length > 1 && lines[1] !== "") {
    findings.push("line 2 must be blank between the subject and the body");
  }

  return findings;
}

/** Parse `git log`/`git show` records formatted as %H%x1f%B%x1e. */
function parseRecords(stdout) {
  return stdout
    .split("\x1e")
    .map((rec) => rec.replace(/^\n+/, "").replace(/\n+$/, ""))
    .filter(Boolean)
    .map((rec) => {
      const i1 = rec.indexOf("\x1f");
      const sha = i1 >= 0 ? rec.slice(0, i1) : "";
      const message = i1 >= 0 ? rec.slice(i1 + 1) : rec;
      return { sha, message };
    });
}

function readMessageFile(file) {
  let raw;
  try {
    raw = fs.readFileSync(file, "utf8");
  } catch (err) {
    throw new CliError(`cannot read message file "${file}": ${err.message}`);
  }
  const kept = [];
  for (const line of raw.split(/\r?\n/)) {
    if (line.trim() === SCISSORS) break;
    if (line.startsWith("#")) continue;
    kept.push(line);
  }
  return kept.join("\n");
}

function resolveBranchRange() {
  const refExists = (ref) =>
    git(["rev-parse", "--verify", "--quiet", `${ref}^{commit}`]).status === 0;
  const base = refExists("origin/main") ? "origin/main" : refExists("main") ? "main" : null;
  if (!base) throw new CliError("no base ref: neither origin/main nor main exists");
  const mb = git(["merge-base", "HEAD", base]);
  if (mb.status !== 0 || !mb.stdout.trim()) {
    throw new CliError(`cannot resolve merge-base between HEAD and ${base}`);
  }
  return { base, mergeBase: mb.stdout.trim(), range: `${mb.stdout.trim()}..HEAD` };
}

function readRangeCommits(range) {
  const log = git(["log", "--no-merges", "--format=%H%x1f%B%x1e", range]);
  if (log.status !== 0) {
    throw new CliError(`git log failed for "${range}": ${log.stderr.trim() || "unknown error"}`);
  }
  const merges = git(["rev-list", "--count", "--merges", range]);
  const mergeCount = merges.status === 0 ? Number(merges.stdout.trim()) || 0 : 0;
  return { commits: parseRecords(log.stdout), mergeCount };
}

function readSingleCommit(rev) {
  const show = git(["show", "-s", "--format=%H%x1f%B%x1e", rev]);
  if (show.status !== 0) {
    throw new CliError(`git show failed for "${rev}": ${show.stderr.trim() || "unknown error"}`);
  }
  const [commit] = parseRecords(show.stdout);
  if (!commit) throw new CliError(`no commit found for "${rev}"`);
  const parents = git(["rev-list", "--parents", "-n", "1", rev]);
  const parentFields =
    parents.status === 0 ? parents.stdout.trim().split(/\s+/).filter(Boolean) : [];
  const subject = commit.message.split("\n")[0] ?? "";
  const isMerge = parentFields.length > 2 || subject.startsWith("Merge ");
  return { commit, isMerge };
}

function parseArgs(argv) {
  const modes = {
    "--range": "range",
    "--commit": "commit",
    "--message": "message",
    "--message-file": "messageFile",
  };
  let mode = { kind: "branch", value: null };
  let chosen = false;
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (!(arg in modes)) {
      throw new CliError(`unknown argument "${arg}"`);
    }
    if (chosen)
      throw new CliError("only one of --range, --commit, --message or --message-file may be used");
    const value = argv[i + 1];
    if (value === undefined || value.startsWith("--")) {
      throw new CliError(`${arg} needs a value`);
    }
    chosen = true;
    mode = { kind: modes[arg], value };
    i += 1;
  }
  return mode;
}

function run() {
  const mode = parseArgs(process.argv.slice(2));
  const items = [];
  let scopeLine = "";
  let skipped = 0;

  if (mode.kind === "branch") {
    const { base, mergeBase, range } = resolveBranchRange();
    const { commits, mergeCount } = readRangeCommits(range);
    skipped = mergeCount;
    scopeLine = `range: ${range} (base ${base}, merge-base ${mergeBase.slice(0, 7)})`;
    for (const commit of commits) {
      const subject = commit.message.split("\n")[0] ?? "";
      if (subject.startsWith("Merge ")) {
        skipped += 1;
        continue;
      }
      items.push({
        label: commit.sha.slice(0, 7),
        subject,
        message: commit.message,
      });
    }
  } else if (mode.kind === "range") {
    const { commits, mergeCount } = readRangeCommits(mode.value);
    skipped = mergeCount;
    scopeLine = `range: ${mode.value}`;
    for (const commit of commits) {
      const subject = commit.message.split("\n")[0] ?? "";
      if (subject.startsWith("Merge ")) {
        skipped += 1;
        continue;
      }
      items.push({
        label: commit.sha.slice(0, 7),
        subject,
        message: commit.message,
      });
    }
  } else if (mode.kind === "commit") {
    const { commit, isMerge } = readSingleCommit(mode.value);
    scopeLine = `commit: ${mode.value} (${commit.sha.slice(0, 7)})`;
    if (isMerge) {
      skipped = 1;
    } else {
      items.push({
        label: commit.sha.slice(0, 7),
        subject: commit.message.split("\n")[0] ?? "",
        message: commit.message,
      });
    }
  } else if (mode.kind === "message") {
    scopeLine = "inline message";
    const message = mode.value.replace(/\r\n/g, "\n");
    items.push({ label: "(inline)", subject: message.split("\n")[0] ?? "", message });
  } else {
    const message = readMessageFile(mode.value);
    scopeLine = `message file: ${mode.value}`;
    items.push({ label: mode.value, subject: message.split("\n")[0] ?? "", message });
  }

  console.log(`\n🔍 Commit message: Conventional Commits <type>(<scope>): <description>`);
  console.log(`  ${scopeLine}`);
  if (skipped > 0) console.log(`  skipped ${skipped} merge commit(s)`);

  let findingCount = 0;
  for (const item of items) {
    const findings = validateMessage(item.message);
    const shown = item.subject ? item.subject : "(no subject)";
    if (findings.length === 0) {
      console.log(`  ✓ ${pad(item.label, 10)} ${shown}`);
    } else {
      console.log(`  ✗ ${pad(item.label, 10)} ${shown}`);
      for (const finding of findings) console.log(`      ✗ ${finding}`);
      findingCount += findings.length;
    }
  }

  console.log(`\n${"─".repeat(64)}`);
  console.log(
    `  commit messages: ${items.length} checked · ${findingCount} finding(s) · ${skipped} skipped`,
  );
  console.log(
    findingCount === 0
      ? "  ✅ every checked commit message follows the template"
      : `  ❌ ${findingCount} finding(s): commit messages must follow <type>(<scope>): <description>`,
  );
  console.log(`${"─".repeat(64)}\n`);
  return findingCount === 0 ? 0 : 1;
}

try {
  process.exit(run());
} catch (err) {
  if (err instanceof CliError) {
    console.error(`check-commit-message: ${err.message}`);
    console.error(USAGE);
    process.exit(2);
  }
  throw err;
}
