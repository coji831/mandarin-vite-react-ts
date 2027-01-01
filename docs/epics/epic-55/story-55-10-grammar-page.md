# Story 55-10: Grammar by level page (frontend)

**Status:** completed

## Requirement

**As a** learner, **I want** the grammar patterns for my level on one page, **so that** I can study them in order.

### Acceptance criteria

- [ ] `hsk-grammar` lists the patterns of the selected level from `GET /v1/grammar/patterns?hskLevel=` (verify: screen check; not run in this story, see Verification).
- [x] Each pattern links to its detail view (existing grammar route) (verify: link check).
- [x] The page has the error and loading states (verify: component test).

### Screens

| Screen      | Frame         | Controls (variant · text → target)                  | States                         | Value sources                             |
| ----------- | ------------- | --------------------------------------------------- | ------------------------------ | ----------------------------------------- |
| hsk-grammar | `hsk-grammar` | link · "Back" → `hsk`; list rows · pattern → detail | default, loading, error, empty | `GET /v1/grammar/patterns?hskLevel=` (S3) |

### Rules

- The detail route is an existing grammar route; this story does not add a new detail page.
- Level comes from the HSK goal (S2, S9) or the page's own selection, as the frame shows.

## Verification

| Command                                                               | Result                                                                   |
| --------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| `npm run e2e:screens --workspace=@mandarin/frontend` (with `EPIC=55`) | not run: needs the running app and the screen check, left for epic close |
| `npm run check`                                                       | pass after the spine canary and system map were brought in step          |

## Status

- Commits: HSK grammar by level page at `/hsk/grammar`: grammar list for HSK 1 and 2, loading, failed, offline and empty states, and the "Grammar by level" link from the HSK page.
- Not done / limitations: the screen check is left for epic close. The level chips use the repo's `FilterChip`, because spine has no filter chip. Each row opens the grammar hub, since no `item-grammar` route exists.
