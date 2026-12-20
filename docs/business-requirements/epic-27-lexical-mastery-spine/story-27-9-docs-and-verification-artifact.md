---
purpose: "Record the as-built epic and the verification artifact: migration shape, count arithmetic, seed counts and projection parity"
status: completed
last-verified: 2026-12-15
type: story
---

# Story 27.9: Docs and Verification Artifact

**Last Updated:** December 15, 2026

## Description

**As the** next epic,
**I want** the migration shape, the count arithmetic and the projection parity measured and recorded,
**So that** nothing in 28–48 has to re-derive them.

## Business Value

Every later epic reads this one. Epic 28 builds on the four dimensions and the count set; 34 and 45 replace the
scheduler over this key; 46 sells HSK framing on these labels; 35 and 38 compose from these tags. If the
evidence lives only in a chat or a scratch database, the next epic re-derives it — and the re-derivation is
where a stale number enters the plan.

The artifact is deliberately measurement, not narrative: the migration's up/down shape, the arithmetic that
ties 11,092 / 10,943 / 99 / 50 / 11,042 / 11,000 together, the per-level character counts, the flag's default,
the seed's idempotency, and the parity run's output. Each number either reproduces from a file or command in
the repo, or is labelled unverified with the epic that owns it.

## Acceptance Criteria

- [x] The verification artifact exists at `verification-artifacts/epic-27-lexical-mastery-spine.md` and
      records: the migration up/down output and the empty `migrate diff`; the PostgreSQL version and the
      `NULLS NOT DISTINCT` proof; the duplicate split (11,092 / 10,943 / 99 / 50 / 11,042); the syllabus table
      and the 57-word delta; the per-level character counts; the 100-flag assertion; the seed idempotency
      result; the parity-test output; the flag's default. _Verify: every figure is a command output or a query
      result, not a restatement of the BR._
- [x] The as-built record is written into the mirrored implementation docs, with the BR/implementation pairs
      sharing names. _Verify: the file names match one-to-one._
- [x] The primary-source outcome for the syllabus PDF is recorded, resolved or not. _Verify: the line exists
      and names what was attempted._
- [x] The two Phase gates' new reachability is recorded as an intended change with its calibration owner
      (epic 35). _Verify: the line exists in the implementation doc._
- [ ] Epic and story docs carry current status, dates and PR/commit values, with no literal `TBD` left on a
      merged story. _Verify: a read of every file in the pair._ **Not met as written (recorded
      2026-12-15):** PR/Merge/Key Commit stay literal `TBD` on the story pairs at close; the AC is
      unticked honestly. Epic 27 stays closed/completed.
- [x] The system map is regenerated and current. _Verify: the generator run; `check:system-map` passes._
- [x] Every relative link in the pair resolves. _Verify: a link check across the folder._
- [x] Deferrals are recorded in the receiving epic's own file, not only in this epic's table. _Verify: the
      deferral rows in the BR point at files that name the incoming item._

## Business Rules

1. **Measure, do not restate.** A number without a command or file behind it does not go in the artifact.
2. **Label the unverified.** A figure from a secondary source says so, in the same line.
3. **Pair the names.** BR and implementation files match by name so the close phase can find them.
4. **No `TBD` survives a merge.** _(Deviation recorded 2026-12-15: literal `TBD` PR/Merge/Key Commit fields were carried at Epic 27's close.)_
5. **A carry-forward goes into the receiving epic's file.** The close-out table alone is not enough.

## Related Issues

- **Epic 27: Lexical & Mastery Spine** _(link to [`README.md`](README.md))_ (Parent)
- All stories **27.1–27.8** (Predecessors — the measurements this story records)
- **Epic 28** (Consumer — reads the count set, the dimensions and the reconciled tags)

## Implementation Status

- **Status**: Completed _(corrected 2026-12-15 from body `Planned` to match front-matter/README)_
- **PR**: #69
- **Merge Date**: 2026-12-14
- **Key Commit**: 7e7410d1 — docs(story-27-9): close the epic with its verification artifact
