#!/usr/bin/env node

/**
 * check-doc-links.mjs
 *
 * Standalone link-target companion to check:system-map (C2). Walks docs/**,
 * .github/** and repo-root *.md, reports relative markdown links whose targets
 * do not resolve, and compares that set against the pinned baseline below.
 *
 * Rules:
 *   - Only RELATIVE links are checked (http(s)://, mailto:, tel:, data:,
 *     file://, and bare `#anchor` links are skipped).
 *   - Targets are resolved against the containing file's directory. A trailing
 *     `/` resolves as a directory link. A `#fragment` is stripped before the
 *     file-existence check.
 *   - `<!-- link-ignore: <path> -->` inside a file exempts any broken link in
 *     THAT file whose target matches <path> (raw target or normalized path).
 *   - Gitignored `wip/` and `verification-artifacts/` are skipped (they keep
 *     pointer rows, never content — per the two-layer design).
 *   - build artifacts (node_modules, dist, storybook-static, .git, .terraform)
 *     are not scanned.
 *
 * THE RATCHET
 *   The tree carries 128 unresolved relative links that predate this check, so "red on any break"
 *   made the gate permanently red and therefore uninformative: a new break looked exactly like the
 *   debt already there. `.github/doc-links-baseline.json` pins the accepted set as link IDENTITIES
 *   (containing file + raw target), not as a count. A count lets a fix in one file pay for a new
 *   break in another - the number stays 128, the gate stays green, the regression ships. Identities
 *   make both directions visible:
 *     - a break that is not in the baseline is a NEW BREAK: named individually, exit 1;
 *     - a baseline entry that is no longer broken is a STALE entry: named, exit 1, lower the
 *       baseline. A baseline that never expires is a rubber stamp. Same both-ways rule as the
 *       pinned-dead probes in check-gate-liveness.mjs;
 *     - neither means exit 0, with one line carrying current, baseline, new and stale counts so it
 *       is obvious a real measurement happened.
 *
 * Usage:
 *   node scripts/check-doc-links.mjs                  # ratchet verdict against the pinned baseline
 *   node scripts/check-doc-links.mjs --print-baseline # print the current set as baseline JSON
 *
 * The spine canary
 *   `docs/guides/design/spine-usage.md` states five facts about the installed design system. A doc that
 *   states numbers it does not verify is how DESIGN.md listed sixteen component files the migration had
 *   deleted while every gate stayed green, so its `spine-canary:` line is re-derived here from the
 *   package manifest, the source tree, the barrel and the component registry. A disagreement is a
 *   finding, and the printed `derived:` line is the replacement text.
 *
 * `--print-baseline` writes to stdout and nowhere else, on purpose: a legitimate change is made by
 * redirecting into `.github/doc-links-baseline.json` and REVIEWING THE DIFF. A flag that rewrote the
 * file in place would let a break be accepted by rerunning the check, which is how a ratchet stops
 * ratcheting. The provenance fields are carried over from the committed baseline when it parses.
 *
 * Exit codes:
 *   0 = the current set matches the baseline
 *   1 = at least one new break, or at least one stale baseline entry
 *   2 = the baseline is missing, is not valid JSON, or is not shaped like a baseline
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const BASELINE = path.join(ROOT, ".github", "doc-links-baseline.json");
const printBaseline = process.argv.includes("--print-baseline");

// Directories/files never scanned (build artifacts + gitignored governance dirs).
const SKIP_DIRS = new Set([
  "node_modules",
  ".git",
  "dist",
  "storybook-static",
  ".terraform",
  "wip",
  "verification-artifacts",
]);
const SKIP_FILES = new Set(["package-lock.json"]);

function* walkMd(dir) {
  if (!fs.existsSync(dir)) return;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (!SKIP_DIRS.has(entry.name)) yield* walkMd(full);
    } else if (entry.isFile() && entry.name.endsWith(".md")) {
      yield full;
    }
  }
}

function collectScannedFiles() {
  const files = new Set();
  for (const dir of [
    path.join(ROOT, "docs"),
    path.join(ROOT, ".github"),
    path.join(ROOT, ".claude"),
  ]) {
    if (fs.existsSync(dir)) {
      for (const f of walkMd(dir)) files.add(f);
    }
  }
  // Repo-root *.md (README.md, DESIGN.md, CLAUDE.md, TODO.md, AGENTS.md …).
  for (const entry of fs.readdirSync(ROOT, { withFileTypes: true })) {
    if (entry.isFile() && entry.name.endsWith(".md") && !SKIP_FILES.has(entry.name)) {
      files.add(path.join(ROOT, entry.name));
    }
  }
  return [...files].sort();
}

/**
 * Backticked document paths, resolved uniquely or not at all.
 *
 * Why this exists: a skill cites the files it depends on in backticks - `backend-error-messages.instructions.md`
 * - and nothing validated those. `extractLinks` only reads markdown links, so a renamed instruction file left
 * six citations pointing at nothing while every gate stayed green. This is the same defect class as a
 * `last-verified:` label naming a dead key, and it recurred four times before this was written.
 *
 * Scope is the RULE surface only: the files an agent is told to obey. Prose docs cite code paths in
 * backticks constantly and those are shorthand (`paths.ts`), not contracts, so scanning them would trade a
 * real signal for a hundred false ones. Only document extensions are checked - a `.md`, `.json` or `.yml`
 * under `.github/` or `docs/` is a thing a reader is expected to open.
 *
 * Resolution order: relative to the citing file, then the repo root, then `.github/`, then a unique basename
 * anywhere outside the skipped dirs. Bare filenames are the case that matters most - they resolve today only
 * because the reader knows to prepend a directory.
 */
const DOC_EXT = /\.(md|json|ya?ml)$/i;
const RULE_SURFACE = [path.join(ROOT, ".claude", "skills"), path.join(ROOT, ".claude", "rules")];

function collectRuleSurface() {
  const out = [];
  for (const base of RULE_SURFACE) {
    if (!fs.existsSync(base)) continue;
    for (const entry of fs.readdirSync(base, { withFileTypes: true })) {
      const full = path.join(base, entry.name);
      if (entry.isDirectory()) {
        const skill = path.join(full, "SKILL.md");
        if (fs.existsSync(skill)) out.push(skill);
      } else if (entry.name.endsWith(".md")) {
        out.push(full);
      }
    }
  }
  // T0 as well: it is the file that points at everything else.
  const t0 = path.join(ROOT, ".claude", "rules", "agent-instructions.md");
  if (fs.existsSync(t0)) out.push(t0);
  return out.sort();
}

let basenameIndex = null;
function uniqueBasename(name) {
  if (!basenameIndex) {
    basenameIndex = new Map();
    const walk = (dir) => {
      if (!fs.existsSync(dir)) return;
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        if (entry.isDirectory()) {
          if (!SKIP_DIRS.has(entry.name)) walk(path.join(dir, entry.name));
        } else if (DOC_EXT.test(entry.name)) {
          const list = basenameIndex.get(entry.name) ?? [];
          list.push(path.join(dir, entry.name));
          basenameIndex.set(entry.name, list);
        }
      }
    };
    walk(ROOT);
  }
  const hits = basenameIndex.get(name) ?? [];
  return hits.length === 1 ? hits[0] : null;
}

function extractDocPaths(text) {
  const targets = [];
  const re = /`([A-Za-z0-9_][\w./-]*\.(?:md|json|ya?ml))`/gi;
  let m;
  while ((m = re.exec(text)) !== null) {
    const raw = m[1];
    if (raw.startsWith("http")) continue;
    targets.push(raw);
  }
  return targets;
}

/** A doc path is a break only when none of the four resolutions finds it. */
function docPathResolves(file, raw) {
  const candidates = [
    path.resolve(path.dirname(file), raw),
    path.resolve(ROOT, raw),
    path.resolve(ROOT, ".github", raw),
  ];
  if (candidates.some((c) => fs.existsSync(c))) return true;
  return !raw.includes("/") && uniqueBasename(raw) !== null;
}

/**
 * Full repo-relative code paths cited in a contract doc. Deliberately narrow: it
 * matches only a backticked path that starts at a repo root directory, so prose
 * shorthand (`Chip.tsx`, `paths.ts`) is never pulled in.
 */
const CONTRACT_PATH_RE = /`((?:apps|scripts|tools|content|packages)\/[^`\s]+|\.github\/[^`\s]+)`/g;

function extractContractPaths(text) {
  const targets = [];
  for (const m of text.matchAll(CONTRACT_PATH_RE)) {
    const raw = m[1].replace(/[.,;:)]+$/, "");
    if (/[*{}$]/.test(raw)) continue;
    targets.push(raw);
  }
  return targets;
}

/**
 * The spine canary: the five facts `docs/guides/design/spine-usage.md` states about the installed
 * design system, each re-derived from the file that owns it. Not a theory of the repo - a comparison
 * against the package manifest, the source tree, the barrel and the component registry, so it can
 * disagree and be wrong in exactly one direction.
 */
const SPINE_DOC = path.join(ROOT, "docs", "guides", "design", "spine-usage.md");
const FE_SRC = path.join(ROOT, "apps", "frontend", "src");
const BARREL = path.join(ROOT, "apps", "frontend", "src", "shared", "components", "index.tsx");
const MANIFEST = path.join(ROOT, "apps", "frontend", "package.json");
const REGISTRY = path.join(ROOT, ".github", "component-registry.json");
const CANARY_RE = /spine-canary:[^\S\n]*([^\n]*)/;
const EXPORT_STATEMENT_RE = /^\s*export\s+(type\s+)?\{/;
const DIRECT_SPINE_IMPORT_RE = /\bfrom\s+["']@coji831\/spine-react["']/;

function readJson(file) {
  try {
    return JSON.parse(fs.readFileSync(file, "utf-8"));
  } catch {
    return null;
  }
}

/** A specifier -> the version it names, so `^0.10.0` and `0.10.0` compare equal. */
const versionOf = (spec) =>
  String(spec ?? "?")
    .replace(/^[~^>=<\s]+/, "")
    .trim();

/** Count source files under `apps/frontend/src` that import `@coji831/spine-react` directly. */
function countDirectSpineImports(dir) {
  let count = 0;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      count += countDirectSpineImports(full);
    } else if (/\.(tsx?|jsx?|mjs)$/.test(entry.name)) {
      if (DIRECT_SPINE_IMPORT_RE.test(fs.readFileSync(full, "utf-8"))) count += 1;
    }
  }
  return count;
}

function deriveSpineCanary() {
  const manifest = readJson(MANIFEST);
  const registry = readJson(REGISTRY);
  if (!manifest || !registry || !fs.existsSync(BARREL)) return null;
  if (!fs.existsSync(FE_SRC)) return null;
  const deps = {
    ...manifest.dependencies,
    ...manifest.devDependencies,
    ...manifest.peerDependencies,
  };
  const statements = fs
    .readFileSync(BARREL, "utf-8")
    .split("\n")
    .filter((line) => EXPORT_STATEMENT_RE.test(line));
  const valueStatements = statements.filter((line) => !EXPORT_STATEMENT_RE.exec(line)[1]);
  const localValue = valueStatements.filter((line) => !/@coji831\/spine-react/.test(line));
  const directImports = countDirectSpineImports(FE_SRC);
  const entries = Object.keys(registry.components ?? {}).length;
  return (
    `spine-react ${versionOf(deps["@coji831/spine-react"])} · ` +
    `spine-tokens ${versionOf(deps["@coji831/spine-tokens"])} · ` +
    `${directImports} files import @coji831/spine-react directly · ` +
    `${localValue.length} local exports · ${entries} registry entries`
  );
}

/** The doc's stated line against the derived one. Returns findings; an absent doc states nothing. */
function checkSpineCanary() {
  if (!fs.existsSync(SPINE_DOC)) return { findings: [], derived: null, stated: null };
  const stated = CANARY_RE.exec(fs.readFileSync(SPINE_DOC, "utf-8"))?.[1]?.trim() ?? null;
  const derived = deriveSpineCanary();
  if (!derived) {
    return {
      findings: [
        "the spine canary could not be derived - a package manifest or the barrel is unreadable",
      ],
      derived: null,
      stated,
    };
  }
  if (stated === derived) return { findings: [], derived, stated };
  return {
    findings: [
      stated === null
        ? `no \`spine-canary:\` line in ${path.relative(ROOT, SPINE_DOC).replace(/\\/g, "/")}`
        : `the spine canary no longer matches its sources: stated \`${stated}\``,
    ],
    derived,
    stated,
  };
}

/**
 * Remove fenced code blocks (``` or ~~~) so markdown-looking text inside code
 * (prompt templates, shell/PowerShell snippets) is not treated as links.
 */
function stripFenced(text) {
  return text.replace(/```[\s\S]*?```/g, "").replace(/~~~[\s\S]*?~~~/g, "");
}

/**
 * Extract { inline } and { definitions } markdown links from a file body.
 * Inline: [text](target) and ![alt](target). Definitions: [label]: target "title".
 */
function extractLinks(text) {
  const links = [];
  const reInline = /!?\[[^\]]*\]\(<([^>]+)>\)|!?\[[^\]]*\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g;
  let m;
  while ((m = reInline.exec(text)) !== null) {
    const target = m[1] ?? m[2];
    if (target) links.push(target.trim());
  }
  const reDef = /^\[([^\]]+)\]:\s*<?([^\s>]+)>?(?:\s+["'(][^"')]+["')])?/gm;
  while ((m = reDef.exec(text)) !== null) {
    const target = m[2].trim();
    // A reference "destination" without a dot or slash is prose, not a path
    // (e.g. `[Rationale]: Break the epic into …`). Skip it.
    if (!/[./]/.test(target)) continue;
    links.push(target);
  }
  return links;
}

function isSkippable(target) {
  return (
    /^(https?:|mailto:|tel:|data:|file:|ftp:)/i.test(target) ||
    target.startsWith("#") ||
    target.startsWith("<") // inline HTML or bare angle target
  );
}

/** Resolve a relative target against the file's dir; returns an absolute path (fragment stripped). */
function resolveTarget(file, target) {
  const clean = target.split("#")[0].replace(/^<|>$/g, "");
  if (!clean) return null;
  const abs = path.resolve(path.dirname(file), clean);
  return abs;
}

/** The `<!-- link-ignore: path -->` escapes declared in a file. */
function linkIgnores(text) {
  const out = [];
  const re = /<!--\s*link-ignore:\s*([^-]+?)\s*-->/g;
  let m;
  while ((m = re.exec(text)) !== null) out.push(m[1].trim());
  return out;
}

/** A stable identity for one unresolved link: containing file + raw target, forward-slashed. */
function identity(relFile, target) {
  return { file: relFile.replace(/\\/g, "/"), target };
}

/**
 * Ordinal compare, not localeCompare: the baseline is a committed artefact, so its entry order must
 * be the same on every machine that reprints it.
 */
function compareEntries(a, b) {
  if (a.file !== b.file) return a.file < b.file ? -1 : 1;
  if (a.target !== b.target) return a.target < b.target ? -1 : 1;
  return 0;
}

const keyOf = (entry) => `${entry.file}\n${entry.target}`;
const BASELINE_REL = path.relative(ROOT, BASELINE).replace(/\\/g, "/");
const PLACEHOLDER_REASON = "TODO: why these links are accepted, and what clears them";

function failBaseline(message) {
  console.error(`doc-links: ${message}`);
  process.exit(2);
}

/** Read and validate the pinned baseline. A bad baseline is exit 2, never a silent empty set. */
function loadBaseline() {
  if (!fs.existsSync(BASELINE)) {
    failBaseline(
      `baseline missing at ${BASELINE_REL} - create it with: node scripts/check-doc-links.mjs --print-baseline > ${BASELINE_REL}`,
    );
  }
  let parsed;
  try {
    parsed = JSON.parse(fs.readFileSync(BASELINE, "utf8"));
  } catch (err) {
    failBaseline(`baseline is not valid JSON at ${BASELINE_REL} - ${err.message}`);
  }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    failBaseline(`baseline at ${BASELINE_REL} is not a JSON object`);
  }
  if (typeof parsed.reason !== "string" || !parsed.reason.trim()) {
    failBaseline(`baseline at ${BASELINE_REL} declares no "reason" string`);
  }
  if (typeof parsed.pinned !== "string" || !parsed.pinned.trim()) {
    failBaseline(`baseline at ${BASELINE_REL} declares no "pinned" string`);
  }
  if (!Array.isArray(parsed.entries)) {
    failBaseline(`baseline at ${BASELINE_REL} declares no "entries" array`);
  }
  const entries = [];
  const seen = new Set();
  for (let i = 0; i < parsed.entries.length; i += 1) {
    const entry = parsed.entries[i];
    if (!entry || typeof entry.file !== "string" || typeof entry.target !== "string") {
      failBaseline(
        `baseline entry ${i} at ${BASELINE_REL} is not { "file": <string>, "target": <string> }`,
      );
    }
    const one = identity(entry.file, entry.target);
    const key = keyOf(one);
    if (seen.has(key)) {
      failBaseline(`baseline entry ${i} at ${BASELINE_REL} repeats ${one.file} -> ${one.target}`);
    }
    seen.add(key);
    entries.push(one);
  }
  return entries.sort(compareEntries);
}

/** The current set, printed in the baseline's exact shape so it can be redirected and reviewed. */
function printCurrent(entries) {
  let reason = PLACEHOLDER_REASON;
  let pinned = new Date().toISOString().slice(0, 10);
  if (fs.existsSync(BASELINE)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(BASELINE, "utf8"));
      if (typeof parsed.reason === "string" && parsed.reason.trim()) reason = parsed.reason;
      if (typeof parsed.pinned === "string" && parsed.pinned.trim()) pinned = parsed.pinned;
    } catch {
      // An unreadable baseline is the ratchet's exit 2; printing the current set must not depend on it.
    }
  }
  process.stdout.write(`${JSON.stringify({ reason, pinned, entries }, null, 2)}\n`);
  process.exit(0);
}

function main() {
  const files = collectScannedFiles();
  const current = [];
  const ruleSurface = new Set(collectRuleSurface());
  let docPathsChecked = 0;
  // The docs whose backticked code paths are contracts, not shorthand.
  const contractDocs = new Set([path.join(ROOT, "DESIGN.md")]);
  let contractPathsChecked = 0;
  const missingContractPaths = [];

  for (const file of files) {
    let text;
    try {
      text = fs.readFileSync(file, "utf-8");
    } catch {
      continue;
    }
    const ignores = linkIgnores(text).map((p) => path.resolve(ROOT, p));
    const seen = new Set();
    const body = stripFenced(text);

    for (const target of extractLinks(body)) {
      if (isSkippable(target)) continue;
      const abs = resolveTarget(file, target);
      if (!abs || seen.has(abs)) continue;
      seen.add(abs);

      // File exists → OK. Directory (trailing /) → OK if dir exists.
      if (fs.existsSync(abs)) continue;

      // link-ignore escape: exact raw target or normalized path exempts it.
      if (ignores.includes(abs)) continue;

      current.push(identity(path.relative(ROOT, file), target));
    }

    // Backticked doc paths, rule surface only. Same baseline, same identity shape, so an accepted
    // citation costs nothing new to maintain.
    if (ruleSurface.has(file)) {
      for (const target of extractDocPaths(body)) {
        docPathsChecked += 1;
        if (docPathResolves(file, target)) continue;
        current.push(identity(path.relative(ROOT, file), target));
      }
    }

    // Backticked CODE paths in a contract doc, no baseline. Prose cites code paths as shorthand and
    // the check above deliberately ignores them; a contract doc does the opposite - DESIGN.md's
    // component catalogue writes full `apps/frontend/src/...` paths, and on 2026-12-13 sixteen of
    // them pointed at files the spine migration had deleted while every gate stayed green. Only a
    // full repo-relative path counts, so `Chip.tsx` here is still shorthand and still ignored.
    if (contractDocs.has(file)) {
      for (const target of extractContractPaths(body)) {
        contractPathsChecked += 1;
        if (fs.existsSync(path.resolve(ROOT, target))) continue;
        missingContractPaths.push({ file: path.relative(ROOT, file), target });
      }
    }
  }
  current.sort(compareEntries);

  const canary = checkSpineCanary();

  // Only `--print-baseline` may emit JSON, and it must be the only thing on stdout.
  if (printBaseline) printCurrent(current);

  const baseline = loadBaseline();
  console.log(
    `\n🔍 Doc link checker — ${files.length} markdown file(s) scanned, ${docPathsChecked} backticked rule-surface path(s) resolved`,
  );
  console.log(
    `   contract paths: ${contractPathsChecked} backticked repo path(s) in DESIGN.md, ${missingContractPaths.length} missing`,
  );
  if (canary.derived) {
    console.log(
      `   spine canary: ${canary.stated === canary.derived ? "matches" : "MISMATCH"} - ${canary.derived}`,
    );
  }

  const baselineKeys = new Set(baseline.map(keyOf));
  const currentKeys = new Set(current.map(keyOf));
  const added = current.filter((entry) => !baselineKeys.has(keyOf(entry)));
  const stale = baseline.filter((entry) => !currentKeys.has(keyOf(entry)));
  const findings = [];

  for (const entry of added) console.log(`  ❌ new break: ${entry.file} → ${entry.target}`);
  for (const entry of stale) {
    console.log(`  ⚠ stale baseline entry: ${entry.file} → ${entry.target}`);
  }
  for (const miss of missingContractPaths) {
    console.log(`  ❌ missing contract path: ${miss.file} → ${miss.target}`);
  }
  if (missingContractPaths.length) {
    findings.push(
      `${missingContractPaths.length} repo path(s) cited in DESIGN.md do not exist - a catalogue row ` +
        `that names a deleted file is a contract the tree no longer honours`,
    );
  }
  for (const finding of canary.findings) {
    console.log(`  ❌ spine canary: ${finding}`);
    if (canary.derived) console.log(`     derived: ${canary.derived}`);
  }
  if (canary.findings.length) {
    findings.push(
      `${canary.findings.length} spine canary finding(s) - the doc states values its own sources ` +
        `no longer agree with`,
    );
  }
  if (added.length) {
    findings.push(
      `${added.length} new break(s) not in ${BASELINE_REL} - fix the link, or accept it on purpose ` +
        `with --print-baseline and review the diff`,
    );
  }
  if (stale.length) {
    findings.push(
      `${stale.length} stale baseline entr(ies) no longer broken - lower ${BASELINE_REL} to match`,
    );
  }

  const uniqueFiles = new Set(current.map((entry) => entry.file)).size;
  console.log(`\n${"─".repeat(72)}`);
  console.log(
    `  doc links: ${current.length} current · ${baseline.length} baseline · ${added.length} new · ` +
      `${stale.length} stale · ${files.length} scanned · ${uniqueFiles} file(s) with breaks · ` +
      `${findings.length ? "FAIL" : "ok"}`,
  );
  for (const finding of findings) console.log(`  ✗ ${finding}`);
  console.log(
    `  ${
      findings.length
        ? `❌ ${findings.length} finding(s): the pinned baseline and the tree disagree`
        : `✅ every one of the ${current.length} unresolved link(s) is pinned in ${BASELINE_REL}`
    }`,
  );
  console.log(`${"─".repeat(72)}\n`);
  process.exit(findings.length ? 1 : 0);
}

main();
