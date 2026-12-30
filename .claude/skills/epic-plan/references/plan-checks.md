# Plan checks (before the exit gate)

Sorted against the 18 questions epic 54 had to ask while building: each check below would have raised
at least one of them at plan time.

1. **Claims carry proof.** Each statement about existing code names its file and line, or shows a real
   response (a seed file, an endpoint field, a data flag).
2. **One real sample per value**, read from the local database (`npm run db:local`).
3. **State table per screen**: guest, new, empty, loading, error, offline, not found, nothing due. Every
   cell filled; a state with no frame is an owner question now.
4. **Frame against text**: list where a frame disagrees with an AC, a story or a design rule, and ask.
5. **Story order**: no story links to or needs what a later story builds; every control has one owner.
6. **Run approvals**: a `## Run approvals` section in the epic README records what the owner allowed for
   the whole run (commit per story, where to stop).
7. **Second reader**: an agent that did not write the plan audits it against 1-5.
