# Build checks

- **One screen end to end first**: endpoint, data and view on the local database, before the next screen.
- **Cheapest layer first**: a story runs `npm run story:check` (static and unit). Layers it lists as due at
  epic close run then, with `--close`; database tests run at once only for a schema or contract change.
- **One session per story**; the story doc is the handover.
- **Verdict per changed screen**: compare with its frame (`npm run frame -- <id>`), report rows, widths,
  centring and colour. `LAYOUT=1 npm run e2e:screens` reports the first three.
- **Review per story** by an agent that did not build it, including any change to the screen check's stubs
  or exemptions: the builder does not grade its own check.
- **"Already broken"** is claimed only after a run on `main`; "CI will fail" names the job.
- **Flaky or known** only after running that test file 10 times.
- The shared UI package is in `apps/frontend/node_modules/@coji831/spine-react`; never search from `/`.
- Start the app with `npm run smoke` or `npm run e2e:screens`; both stop what they start.
- Put more than a one-line script in a file and run it; shell quoting breaks inline scripts.
