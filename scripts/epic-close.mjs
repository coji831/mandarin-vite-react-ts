#!/usr/bin/env node

/**
 * epic-close.mjs - derive an epic's close metadata from git, and check a closed epic is truthful.
 *
 * WHY THIS EXISTS
 *   The old rule asked a writer to backfill `PR`, `Merge Date` and `Key Commit` "in the SAME commit,
 *   never merge with TBD". That cannot be obeyed: the PR number and the merge date are created by
 *   GitHub at merge time. 46 PR, 46 Merge Date and 16 Key Commit fields were left as literal `TBD`
 *   across the merged epics 27-30 (audit H-05). Close metadata is derived from git now, by this
 *   script, and a closed epic that still paints `TBD` over a mandatory field is a finding.
 *
 * WHAT IT DOES
 *   --sweep  Fills mandatory-field `TBD` lines from git, mechanically, and reports each fill:
 *              PR          the epic's merge commit: `#NN` from `Merge pull request #NN from <owner>/epic-NN-...`
 *              Merge Date  that merge commit's author date (YYYY-MM-DD)
 *              Key Commit  the story's own commit: scope token `story-E-S`, non-docs first, oldest first;
 *                          else the commit that added the story doc. A story whose status is not
 *                          `completed` carries UNKNOWN["Key Commit"] - it has no commit on the branch.
 *            Re-running is a no-op: a filled field no longer matches `TBD`.
 *   --check  Fails a closed epic whose mandatory fields still read `TBD`, and a `completed` pack story
 *            doc whose Acceptance criteria section still has an unticked box (`- [ ]`).
 *
 * SCOPE (deliberate)
 *   `--check` with no target reads every pack under `docs/epics/epic-*` - the layout epics 31+ use.
 *   `--epic 27,28` or `--dir <path>` names folders explicitly, legacy pair included.
 *   `--sweep` always needs a target: it rewrites files, so nothing is touched by accident.
 *   The unticked-AC rule reads pack story docs (`docs/epics/epic-NN/story-N-M.md`) only: the
 *   business-requirements / issue-implementation pair of epics 27-30 is the shipped record, whose
 *   unticked ACs are close-time deviations recorded in the epic README. Their mandatory-field `TBD`
 *   lines are still swept and checked.
 *
 * Usage:
 *   node scripts/epic-close.mjs --check
 *   node scripts/epic-close.mjs --check --epic 27,28,29,30
 *   node scripts/epic-close.mjs --sweep --epic 27,28,29,30
 *
 * Exit codes: 0 = clean (or sweep done) · 1 = at least one finding in --check · 2 = usage/IO error.
 */

import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const RECORD = "%H%x1f%ad%x1f%s%x1e";

const MANDATORY = ["PR", "Merge Date", "Key Commit"];
const TBD_FIELD = /^(\s*-\s+\*\*(PR|Merge Date|Key Commit)\*\*:\s*)TBD\b.*$/;
const STORY_FILE = /^story-(\d+)-(\d+)(?:-|\.md$)/;
const PACK_STORY = /^docs\/epics\/epic-\d+\/story-\d+-\d+\.md$/;
const PACK_EPIC_README = /^docs\/epics\/epic-\d+\/README\.md$/;
const GATES_FROM = 37; // first epic closed under the unticked-epic-AC and gate 11/12 rule (H1/H2)
const UNKNOWN = {
  PR: "not merged (no PR in git)",
  "Merge Date": "not merged",
  "Key Commit": "no commit on this branch",
};

const USAGE = `Usage:
  node scripts/epic-close.mjs --check [--epic 27,28] [--dir <path>]
  node scripts/epic-close.mjs --sweep --epic 27,28,29,30 [--dir <path>]`;

class CliError extends Error {}

function git(args) {
  const res = spawnSync("git", args, { cwd: ROOT, encoding: "utf8" });
  if (res.error) throw new CliError(`git ${args[0]} failed: ${res.error.message}`);
  if (res.status !== 0) throw new CliError(`git ${args.join(" ")} failed: ${res.stderr.trim()}`);
  return res.stdout;
}

function parseRecords(raw) {
  return raw
    .split("\x1e")
    .map((r) => r.trim())
    .filter(Boolean)
    .map((r) => {
      const [sha, date, subject = ""] = r.split("\x1f");
      return { sha, date, subject };
    });
}

function readLog(args) {
  return parseRecords(git(["log", ...args, `--format=${RECORD}`, "--date=short"]));
}

function header(subject) {
  const m = /^([a-z]+)\(([^)]*)\)!?:\s/.exec(subject);
  if (!m) return { type: null, tokens: [] };
  return { type: m[1], tokens: m[2].split(",").map((t) => t.trim()) };
}

const toRel = (abs) => path.relative(ROOT, abs).replace(/\\/g, "/");

function mdFiles(dir) {
  const abs = path.join(ROOT, dir);
  if (!fs.existsSync(abs)) return [];
  return fs
    .readdirSync(abs, { withFileTypes: true })
    .filter((e) => e.isFile() && e.name.endsWith(".md"))
    .map((e) => `${dir.replace(/\/$/, "")}/${e.name}`)
    .sort();
}

function epicDirs(onlyPacks) {
  const bases = onlyPacks
    ? ["docs/epics"]
    : ["docs/epics", "docs/business-requirements", "docs/issue-implementation"];
  const out = [];
  for (const base of bases) {
    const abs = path.join(ROOT, base);
    if (!fs.existsSync(abs)) continue;
    for (const e of fs.readdirSync(abs, { withFileTypes: true })) {
      if (e.isDirectory() && /^epic-\d+/.test(e.name)) out.push(`${base}/${e.name}`);
    }
  }
  return out;
}

const epicNumberOf = (dir) => Number((/\/epic-(\d+)/.exec(dir) ?? [])[1]);

function epicMerge(epicId, merges) {
  const re = new RegExp(`^Merge pull request #(\\d+) from \\S*/epic-${epicId}-`);
  const hit = merges.find((m) => re.test(m.subject));
  if (!hit) return null;
  return { pr: re.exec(hit.subject)[1], date: hit.date, sha: hit.sha, subject: hit.subject };
}

function storyStatus(text) {
  const m = /^\s*-\s+\*\*Status\*\*:\s*(.+)$/m.exec(text) ?? /^\*\*Status:\*\*\s*(.+)$/m.exec(text);
  return m ? m[1].trim() : "";
}

const isCompletedStatus = (status) => /^completed\b/i.test(status);

function isClosed(dir) {
  const readme = path.join(ROOT, dir, "README.md");
  if (!fs.existsSync(readme)) return false;
  const text = fs.readFileSync(readme, "utf8");
  const fm = /^---\n([\s\S]*?)\n---/.exec(text);
  if (fm && /^status:\s*(completed|closed)\b/im.test(fm[1])) return true;
  const line = /^\*\*Status:\*\*\s*([^\n]+)/m.exec(text);
  return line ? /^(completed|closed)\b/i.test(line[1].trim().replace(/^\*\*|\*\*$/g, "")) : false;
}

function untickedACs(text) {
  const out = [];
  let inAc = false;
  let level = 0;
  for (const [i, line] of text.split("\n").entries()) {
    const h = /^(#{1,6})\s+(.*)$/.exec(line);
    if (h) {
      const depth = h[1].length;
      if (/acceptance criteria/i.test(h[2])) {
        inAc = true;
        level = depth;
      } else if (inAc && depth <= level) {
        inAc = false;
      }
      continue;
    }
    if (inAc && /^\s*-\s*\[\s\]/.test(line)) out.push({ line: i + 1, text: line.trim() });
  }
  return out;
}

// Epic-level close truth (H1/H2): an unticked epic AC means the epic is `completed-with-gaps`,
// not `completed`; gates 11 and 12 need a recorded PASS row in the close record, not a skipped one.
const CLOSE_GATE_ROWS = [
  { gate: "11", name: /frontend[ -]audit/i },
  { gate: "12", name: /backend[ -]audit/i },
];

function closeGateFindings(text) {
  const rows = text.split("\n").filter((l) => /^\|/.test(l));
  return CLOSE_GATE_ROWS.filter(({ gate, name }) => {
    const row = rows.find((l) => new RegExp(`^\\|\\s*${gate}\\b`).test(l) && name.test(l));
    if (!row) return true;
    return !/\bpass\b/i.test(row) || /not run|skipped|blocked/i.test(row);
  }).map(({ gate }) => gate);
}

function storyKeyCommit(storyToken, rel, commits, completed) {
  if (!completed) return UNKNOWN["Key Commit"];
  const tokenBoundary = new RegExp(`(?:^|[^0-9a-z-])${storyToken}(?![0-9])`, "i");
  const matches = commits.filter(
    (c) => header(c.subject).tokens.includes(storyToken) || tokenBoundary.test(c.subject),
  );
  const impl = matches.filter((c) => header(c.subject).type !== "docs");
  const pick = (impl.length ? impl : matches)[0];
  if (pick) return `${pick.sha.slice(0, 8)} — ${pick.subject}`;
  const added = parseRecords(
    git(["log", "--diff-filter=A", `--format=${RECORD}`, "--date=short", "--", rel]),
  );
  const first = added[0];
  return first ? `${first.sha.slice(0, 8)} — ${first.subject}` : UNKNOWN["Key Commit"];
}

function parseArgs(argv) {
  const args = { mode: null, epics: [], dirs: [] };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--check" || arg === "--sweep") {
      if (args.mode && args.mode !== arg.slice(2)) throw new CliError("choose --check or --sweep");
      args.mode = arg.slice(2);
    } else if (arg === "--epic" || arg === "--dir") {
      const value = argv[i + 1];
      if (!value || value.startsWith("--")) throw new CliError(`${arg} needs a value`);
      if (arg === "--epic") {
        for (const n of value.split(",")) {
          if (!/^\d+$/.test(n.trim())) throw new CliError(`--epic "${n}" is not a number`);
          args.epics.push(n.trim());
        }
      } else args.dirs.push(value.replace(/\\/g, "/").replace(/^\.\//, "").replace(/\/$/, ""));
      i += 1;
    } else {
      throw new CliError(`unknown argument "${arg}"`);
    }
  }
  args.mode ??= "check";
  return args;
}

function resolveTargets(args) {
  const explicit = args.dirs.length > 0 || args.epics.length > 0;
  let dirs = explicit ? epicDirs(false) : epicDirs(true);
  if (args.epics.length > 0) {
    const wanted = new Set(args.epics.map(Number));
    dirs = dirs.filter((d) => wanted.has(epicNumberOf(d)));
  }
  if (args.dirs.length > 0) dirs = [...dirs, ...args.dirs];
  return { dirs: [...new Set(dirs)], explicit };
}

function sweep(dirs) {
  const merges = readLog(["--merges"]);
  const commits = readLog(["--no-merges", "--reverse"]);
  let filled = 0;
  const changedFiles = new Set();
  console.log(`\n🔍 epic-close sweep — ${dirs.length} epic folder(s)`);
  for (const dir of dirs) {
    const epicId = epicNumberOf(dir);
    const merge = epicMerge(epicId, merges);
    for (const rel of mdFiles(dir)) {
      const abs = path.join(ROOT, rel);
      const text = fs.readFileSync(abs, "utf8");
      const lines = text.split("\n");
      const story = STORY_FILE.exec(path.basename(rel));
      const completed = isCompletedStatus(storyStatus(text));
      let touched = false;
      for (let i = 0; i < lines.length; i += 1) {
        const m = TBD_FIELD.exec(lines[i]);
        if (!m) continue;
        const field = m[2];
        let value;
        if (field === "PR") value = merge ? `#${merge.pr}` : UNKNOWN.PR;
        else if (field === "Merge Date") value = merge ? merge.date : UNKNOWN["Merge Date"];
        else if (story)
          value = storyKeyCommit(`story-${story[1]}-${story[2]}`, rel, commits, completed);
        else value = merge ? `${merge.sha.slice(0, 8)} — ${merge.subject}` : UNKNOWN["Key Commit"];
        lines[i] = `${m[1]}${value}`;
        filled += 1;
        touched = true;
        console.log(`  ${rel}:${i + 1}  ${field} -> ${value}`);
      }
      if (touched) {
        fs.writeFileSync(abs, lines.join("\n"), "utf8");
        changedFiles.add(rel);
      }
    }
  }
  console.log(`\n${"─".repeat(64)}`);
  console.log(
    `  epic-close sweep: ${filled} field(s) filled · ${changedFiles.size} file(s) written` +
      (filled === 0 ? " — nothing to do" : ""),
  );
  console.log(`${"─".repeat(64)}\n`);
  return 0;
}

// A1 (owner rule, 2026-12-20): the close may not change a binding epic's status to `completed`, or
// tick one of its acceptance criteria, without an owner ack in the commit that makes the change.
// The ack is a body line `Owner-ack: <date> "<owner's words>"`. Checked on git history, because the
// binding text is what wins on conflict and a close record can be rewritten after the fact.
const BINDING = (epicId) => `docs/planning/epics/epic-${epicId}.md`;

function ownerAckFindings(epicId) {
  const rel = BINDING(epicId);
  if (!fs.existsSync(path.join(ROOT, rel))) return [];
  const shas = git(["log", "-G^epic-status:", "--format=%H", "--", rel])
    .split("\n")
    .filter(Boolean);
  const findings = [];
  for (const sha of shas) {
    const diff = git(["show", "--format=", "-U0", sha, "--", rel]);
    const addedStatus = diff.split("\n").filter((l) => /^\+epic-status:/.test(l));
    const completedNow = addedStatus.some((l) => /completed\b/.test(l) && !/with-gaps/.test(l));
    const ticked = diff.split("\n").filter((l) => /^\+\s*-\s*\[x\]/i.test(l)).length;
    if (!completedNow && ticked === 0) continue;
    const body = git(["log", "-1", "--format=%B", sha]);
    if (!/^Owner-ack:\s*\S/m.test(body)) {
      const what = [
        completedNow ? "epic-status set to completed" : null,
        ticked ? `${ticked} AC tick(s)` : null,
      ]
        .filter(Boolean)
        .join(" and ");
      findings.push(
        `${rel} ${what} in ${sha.slice(0, 8)} without an owner ack (add an \`Owner-ack: <date> "<words>"\` line to that commit's body)`,
      );
    }
    break; // only the latest change to the binding status is the close being judged
  }
  return findings;
}

// An epic does not close over a question nobody was asked (epic 54 left a screen unbuilt that way).
const OPEN_QUESTION = /needs (an )?owner('s)? (answer|decision)/i;
const OPEN_QUESTION_FROM = 55;

function check(dirs) {
  const findings = [];
  console.log(`\n🔍 Epic close check — ${dirs.length} epic folder(s)`);
  for (const dir of dirs) {
    const closed = isClosed(dir);
    if (closed && epicNumberOf(dir) >= GATES_FROM)
      findings.push(...ownerAckFindings(epicNumberOf(dir)));
    for (const rel of mdFiles(dir)) {
      const text = fs.readFileSync(path.join(ROOT, rel), "utf8");
      const lines = text.split("\n");
      if (closed) {
        lines.forEach((line, i) => {
          const m = /^-\s+\*\*(PR|Merge Date|Key Commit)\*\*:\s*TBD\b/.exec(line);
          if (m)
            findings.push(
              `${rel}:${i + 1} mandatory field \`${m[1]}\` is still TBD in a closed epic`,
            );
        });
      }
      // Epics before GATES_FROM closed under the old rule; their debt is recorded, not re-judged here.
      const epicNum = Number(/epic-(\d+)/.exec(rel)?.[1] ?? 0);
      if (closed && PACK_EPIC_README.test(rel) && epicNum >= GATES_FROM) {
        const gapsStatus = /^status:\s*completed-with-gaps\b/im.test(text);
        if (!gapsStatus) {
          for (const ac of untickedACs(text)) {
            findings.push(
              `${rel}:${ac.line} unticked epic AC on a completed epic: ${ac.text.slice(0, 80)} (tick it, or set status: completed-with-gaps)`,
            );
          }
        }
        for (const gate of closeGateFindings(text)) {
          findings.push(`${rel} gate ${gate} audit is not recorded as PASS in the close record`);
        }
      }
      if (closed && epicNum >= OPEN_QUESTION_FROM) {
        lines.forEach((line, i) => {
          if (OPEN_QUESTION.test(line))
            findings.push(`${rel}:${i + 1} open owner question in a closed epic: ask it`);
        });
      }
      if (PACK_STORY.test(rel) && isCompletedStatus(storyStatus(text))) {
        for (const ac of untickedACs(text)) {
          findings.push(
            `${rel}:${ac.line} unticked AC on a completed story: ${ac.text.slice(0, 80)}`,
          );
        }
      }
    }
  }
  for (const f of findings) console.log(`  ✗ ${f}`);
  console.log(`\n${"─".repeat(64)}`);
  console.log(`  epic close check: ${findings.length} finding(s)`);
  console.log(
    findings.length === 0
      ? "  ✅ every closed epic in scope is truthful: no mandatory-field TBD, no unticked AC"
      : `  ❌ ${findings.length} finding(s): fill the close record from git, or tick the AC the close verified`,
  );
  console.log(`${"─".repeat(64)}\n`);
  return findings.length === 0 ? 0 : 1;
}

try {
  const args = parseArgs(process.argv.slice(2));
  if (args.mode === "sweep" && args.dirs.length === 0 && args.epics.length === 0) {
    throw new CliError("--sweep needs a target: --epic <NN[,NN]> or --dir <path>");
  }
  const { dirs, explicit } = resolveTargets(args);
  if (dirs.length === 0 && explicit) throw new CliError("no epic folder matched the target");
  process.exit(args.mode === "sweep" ? sweep(dirs) : check(dirs));
} catch (err) {
  if (err instanceof CliError) {
    console.error(`epic-close: ${err.message}`);
    console.error(USAGE);
    process.exit(2);
  }
  throw err;
}
