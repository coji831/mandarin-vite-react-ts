# Story 55-3: Grammar patterns by level (backend)

**Status:** planned

## Requirement

**As a** learner preparing for HSK 1 or 2, **I want** the grammar patterns for my level listed, **so that** I can study
them in order.

### Acceptance criteria

- [ ] `GET /v1/grammar/patterns?hskLevel=1` and `?hskLevel=2` return only patterns of that level (verify: backend HTTP test
      on the seed).
- [ ] The route without `hskLevel` keeps its current behaviour (verify: existing grammar tests still pass).
- [ ] An `hskLevel` other than 1 or 2 is rejected with the project's validation error format (verify: HTTP test).

### Rules

- The route already exists as `grammarPatterns` in `ROUTE_PATTERNS`; this story adds a query parameter, not a path.
- Data source is the grammar module's Prisma repository, as it is today.

## Verification

| Command                            | Result                                 |
| ---------------------------------- | -------------------------------------- |
| `npm run test` (in `apps/backend`) | <pass, or the key line of the failure> |
| `npm run check`                    | <pass, or the key line of the failure> |

## Status

- Commits: <one line: what landed>
- Not done / limitations: <what was left, and where it went>
