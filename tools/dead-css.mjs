#!/usr/bin/env node

/**
 * dead-css.mjs — which classes Mandarin defines but nothing can emit?
 *
 * The consumer's port of spine's `packages/gates/class-inventory.mjs`. It exists because a naive scan
 * is untrustworthy in a specific way: it called 191 of 713 classes unused, and that number counted
 * dynamic and interpolated names as dead. This resolves the shapes the app actually uses first:
 *
 *   - a literal in `className="a b c"`, in any quoted string, or in a template literal's
 *     finished tokens; the token touching `${` becomes a prefix
 *   - a template prefix: `tone-${n}` covers every class starting with `tone-`
 *   - a bare string in a lookup table, which is emitted by a key somewhere
 *
 * A class is only reported when nothing can produce it. That is still not permission to delete: the
 * rule used on 2026-12-13 was stricter than this report — a class was removed only when its name
 * appeared **nowhere outside its own stylesheet** (12 of 46 candidates). The 13 that a helper or a
 * lookup table produced were kept, because a report is a hypothesis and a deletion is a fact.
 *
 * State: 0 findings, and `--check` is therefore wired — as `check:dead-css` (root) and as a step in
 * `.github/workflows/design-gates.yml`, which is currently dispatch-only, so a push can still land
 * dead CSS until that workflow is restored. Run it directly before touching stylesheets.
 *
 * Run: `npm run dead-css -w apps/frontend` (paths resolve from this file, so cwd does not matter).
 *
 * Usage: node tools/dead-css.mjs [--check] [--list]
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

// Resolved from this file, not the cwd: the script is invoked from a workspace (`apps/frontend`).
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SRC = path.join(ROOT, "apps/frontend/src");
const files = [];
(function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (!/node_modules|storybook-static|dist/.test(full)) walk(full);
    } else if (/\.(css|tsx?)$/.test(entry.name)) {
      files.push(full);
    }
  }
})(SRC);

const cssFiles = files.filter((f) => f.endsWith(".css"));
const codeFiles = files.filter((f) => /\.tsx?$/.test(f));

function definedClasses() {
  const defined = new Map();
  for (const file of cssFiles) {
    // Strip comments, then anything a class selector cannot live in: `url(...)`, quoted attribute
    // values, and at-rule preludes. Without this, `.css` in `@import "./x.css"` reads as a class.
    const css = fs
      .readFileSync(file, "utf8")
      .replace(/\/\*[\s\S]*?\*\//g, "")
      .replace(/url\([^)]*\)/g, "")
      .replace(/"[^"]*"|'[^']*'/g, '""')
      .replace(/@[a-z-]+[^;{]*;/gi, "");
    for (const block of css.matchAll(/([^{}]+)\{/g)) {
      // Utility classes escape their punctuation (`.disabled\:op-30`); capture the whole name and
      // unescape it, or the fragment before the backslash is taken for the class.
      for (const m of block[1].matchAll(/\.((?:[_a-zA-Z-]|\\.)(?:[\w-]|\\.)*)/g)) {
        const name = m[1].replace(/\\(.)/g, "$1");
        if (!defined.has(name)) defined.set(name, file);
      }
    }
  }
  return defined;
}

function isClassShaped(token) {
  // Colons and slashes are part of a class name, not delimiters: `hover:op-90`, `w-1/2`.
  return /^[a-zA-Z][\w:/.\\-]*$/.test(token);
}

function emittedClasses() {
  const literals = new Set();
  const prefixes = new Set();

  for (const file of codeFiles) {
    const src = fs
      .readFileSync(file, "utf8")
      .replace(/\/\*[\s\S]*?\*\//g, "")
      .replace(/^\s*\/\/.*$/gm, "");

    for (const m of src.matchAll(/className\s*=\s*(?:"([^"]*)"|\{'([^']*)'\})/g)) {
      for (const token of (m[1] ?? m[2] ?? "").split(/\s+/)) if (token) literals.add(token);
    }
    // `cx(...)` needs no branch of its own: its arguments are quoted strings, and the
    // sweep below reads every quoted string in the file.
    for (const m of src.matchAll(/`([^`]*)`/g)) {
      const pieces = m[1].split(/\$\{[^}]*\}/);
      if (pieces.length > 1) {
        for (const piece of pieces) {
          // The token touching `${` is incomplete and becomes a prefix; everything
          // before it is a finished class name and must not be dropped.
          const tokens = piece.trim().split(/\s+/).filter(Boolean);
          for (const token of tokens.slice(0, -1)) if (isClassShaped(token)) literals.add(token);
          const last = tokens[tokens.length - 1];
          if (last) prefixes.add(last);
        }
      }
    }
    // Any quoted string, wherever it sits: a table value, a conditional, a helper's
    // return, or `optionClass += " a b"`. Split on whitespace, because a quoted class
    // list and a quoted single class are the same thing to a reader.
    for (const m of src.matchAll(/'([^'\n]*)'|"([^"\n]*)"/g)) {
      for (const token of (m[1] ?? m[2] ?? "").trim().split(/\s+/)) {
        if (isClassShaped(token)) literals.add(token);
      }
    }
    // Concatenation builds classes too: `'m-' + size`, `'bg-' + tone + '-bg'`.
    for (const m of src.matchAll(/'([a-z][\w-]*-)'\s*\+/g)) prefixes.add(m[1]);
    for (const m of src.matchAll(/\+\s*'([a-z][\w-]*-)'/g)) prefixes.add(m[1]);
  }
  return { literals, prefixes };
}

function main() {
  const defined = definedClasses();
  const emitted = emittedClasses();
  const dead = [];
  for (const [cls, file] of defined) {
    if (emitted.literals.has(cls)) continue;
    let covered = false;
    for (const prefix of emitted.prefixes) {
      if (prefix && cls.startsWith(prefix)) {
        covered = true;
        break;
      }
    }
    if (covered) continue;
    dead.push([cls, file]);
  }

  const byFile = new Map();
  for (const [cls, file] of dead) {
    if (!byFile.has(file)) byFile.set(file, []);
    byFile.get(file).push(cls);
  }

  console.log(`classes defined: ${defined.size}`);
  console.log(`no emitter found: ${dead.length} (in ${byFile.size} files)`);
  for (const [file, list] of [...byFile].sort((a, b) => b[1].length - a[1].length).slice(0, 12)) {
    console.log(`  ${String(list.length).padStart(3)}  ${path.relative(ROOT, file)}`);
    console.log(`       ${list.slice(0, 10).join(" ")}${list.length > 10 ? " …" : ""}`);
  }
  if (process.argv.includes("--list")) {
    for (const [cls, file] of [...dead].sort(
      (a, b) => a[1].localeCompare(b[1]) || a[0].localeCompare(b[0]),
    )) {
      console.log(`${cls}\t${path.relative(ROOT, file)}`);
    }
  }

  if (process.argv.includes("--check") && dead.length) process.exit(1);
}

main();
