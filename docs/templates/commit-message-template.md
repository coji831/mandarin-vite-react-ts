---
purpose: Conventional Commits message format reference — type(scope): description
status: active
last-verified: 2026-12-14
type: template
---

# Commit Message Template

**Last Updated:** December 14, 2026

All commits must follow the Conventional Commits format:

```
<type>(<scope>): <description>
```

- **type**: feat, fix, docs, style, refactor, test, chore
- **scope**: file, feature, story, or module (optional)
- **description**: concise summary of the change

**Enforced rule:**

- **type**: one of `feat`, `fix`, `docs`, `style`, `refactor`, `test`, `chore` (lowercase).
- **scope** (optional): lowercase comma-separated tokens — `epic-N`, `story-N-N`, or a lowercase module token; no spaces inside the parentheses.
- **description**: starts with a lowercase letter or digit; no trailing period; no trailing whitespace.
- **subject**: the whole first line is at most 72 characters.
- **body**: optional, after one blank line.
- **footer**: optional.

Enforced by gate 21 — `npm run check:commit-message`.

**Examples:**

- `feat(story-3-2): centralize progress types and localStorage logic in hook`
- `docs(workflow): add commit message convention section`
- `fix(flashcard): correct review count calculation`
