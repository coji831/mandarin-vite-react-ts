# Story 55-10: Grammar by level page (frontend)

**Status:** planned

## Requirement

**As a** learner, **I want** the grammar patterns for my level on one page, **so that** I can study them in order.

### Acceptance criteria

- [ ] `hsk-grammar` lists the patterns of the selected level from `GET /v1/grammar/patterns?hskLevel=` (verify: screen check).
- [ ] Each pattern links to its detail view (existing grammar route) (verify: link check).
- [ ] The page has the error and loading states (verify: component test).

### Screens

| Screen      | Frame         | Controls (variant · text → target)                  | States                         | Value sources                             |
| ----------- | ------------- | --------------------------------------------------- | ------------------------------ | ----------------------------------------- |
| hsk-grammar | `hsk-grammar` | link · "Back" → `hsk`; list rows · pattern → detail | default, loading, error, empty | `GET /v1/grammar/patterns?hskLevel=` (S3) |

### Rules

- The detail route is an existing grammar route; this story does not add a new detail page.
- Level comes from the HSK goal (S2, S9) or the page's own selection, as the frame shows.

## Verification

| Command                                                               | Result                                 |
| --------------------------------------------------------------------- | -------------------------------------- |
| `npm run e2e:screens --workspace=@mandarin/frontend` (with `EPIC=55`) | <pass, or the key line of the failure> |
| `npm run check`                                                       | <pass, or the key line of the failure> |

## Status

- Commits: <one line: what landed>
- Not done / limitations: <what was left, and where it went>
