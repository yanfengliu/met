# Review 17: implementation

## Target

The development server on main at `18de9e211999f17b0f9bf08628e61ea8938bf68d`. Several pages ran out of time on a heavily loaded machine. The camera test received 1,194 responses totalling 67.6 MB before its first drag. Improve the speed of the development page and preserve its purpose as a test of the real viewer. Keep the time limits, the worker URLs, all controls, the page's diagnostic state and the material comparisons.

## Reviewers and coverage

Three local reviewers worked independently. Two covered the site and the browser tests, the third the scheduling of the run. The times below are UTC. The development server and the site that goes to Pages serve different requests. A saving in local development does not establish an improvement in the production page. See [review 5](5_implementation.md) for the limit on external review.

## Reports

### Choosing a module boundary (imports96)

Bundle only `/src/main.ts` in a serve-only `load` hook patterned on `scripts/worker-modules.ts:23–43`. Preserve that URL for `tests/e2e/opening.spec.ts:79`. Keep production, parts and direct imports unchanged. Use unminified ESM with source maps and watch every bundled input. Keep generated data external to avoid duplicating it in maps (`vite.config.ts:62–69`).

Externalize these modules at canonical `/src/…ts` URLs, plus their runtime dependencies and Three, to preserve module identity and Vite transformations.

- `viewer/head-start.ts:17,35` must execute first (`src/main.ts:6`), `viewer/detail-builds.ts:59` and `life/cast/factory.ts:66` also construct workers.
- `viewer/light/field-shape.ts:8` loads seven chunks dynamically.
- `viewer/detail-pattern.ts` must remain individually interceptable (`tests/e2e/detail.spec.ts:188–198`).

Bundling `build/sequence.ts` alone risks duplicating shared model state (`viewer/first-model.ts:21–34`). Avoid experimental global bundled dev.

Check cold request counts, unchanged opening and detail tests, all three worker URLs, and cache invalidation after a nested edit using `scripts/worker-modules.test.ts:31–43`. Read-only assessment, no timings measured.

### Requests the tests need (network96)

A self-contained bundle breaks two checks. A partial bundle can preserve coverage.

- `tests/e2e/network.spec.ts:34–51` requires each page to request at least one optimized dependency, all from its port’s cache. Keep `three`, its subpaths and `three-mesh-bvh` external through Vite to preserve one Three.js instance.
- `tests/e2e/detail.spec.ts:188–197` intercepts `/src/viewer/detail-pattern.ts*`, rewrites one shader line and verifies exactly one execution. Keep that module external.
- `tests/e2e/opening.spec.ts:73–92` holds `/src/main.ts*` while checking initial HTML. Serve the bundle at that URL, optionally with a query suffix.
- `tests/e2e/detail.spec.ts:437–448` imports forms and the registry directly and starts the real module worker. Preserve these paths and worker URL resolution (`src/viewer/head-start.ts:17,35`, `src/viewer/detail-builds.ts:59`, `src/life/cast/factory.ts:66`).
- Apply the same optimization to ordinary dev and E2E. `tests/e2e/layout.spec.ts:236–245` measures navigation through first picture on the dev server (`docs/design/spec.md:375`). An E2E-only speedup undermines that budget.

### When to measure (window96)

No sampled 65-minute window stayed quiet. The lowest average was Dec 27, 17:31–18:36 UTC, at 33.7% CPU, with 10 of 649 samples above 90%. The quietest 55 minutes were 17:47–18:42 UTC, averaging 30.3%. On Dec 28, even the best 65 minutes averaged 60.7% and reached 100%.

If fresh readings confirm low load and the gate is free, starting around 17:37 UTC would put browser tests in yesterday’s quietest stretch. A single observation gives little reason to delay an earlier quiet opening. Samples were roughly six seconds apart, with gaps over ten seconds excluded from windows. Coverage ends Dec 28 at 16:00 UTC. The fastest successful run fell in an unsampled gap.

## Findings and disposition

- F17a (imports96) accepted for an isolated experiment. Compare two fresh copies at the same revision, collecting cold and repeat timings. Include a source edit and watch for a stale page.
- F17b (network96) accepted. Check the request paths as well as the network, shader and first-load tests. Leave the optimized dependencies, the direct imports used to compare the workers and the worker entry points with Vite.
- F17c (window96) accepted. Use recent CPU measurements to choose a start. Keep the readings during the gate with the test results.

## Verification

In the first development trial Chrome made 96 requests in place of 1,194. The complete view took 14.42 seconds on first load and 8.00 on the repeat. The control took 16.53 and 16.08. The CPU readings were 96.4% and 89.8% for the trial and 99.5% and 100% for the control.

Keeping the worker and comparison imports separate and leaving the seven pieces of the light field deferred gave 101 requests against 1,194 and 69,203 KB against 72,276 KB. A map of the large module listed 1,083 unique sources and no duplicates. Both versions started eighteen workers. The first and second pictures with the entire scene ready took 17.88 and 9.75 seconds with the change, 16.17 and 8.25 with Vite. CPU use was 98.1% and 94.9% with the trial, 93.7% and 84.5% with the original. See `tmp/delivery/dev96.log` and `dev97.log`. These were development pages, separate from the production timings. Neither pair controls for other users of the machine.

In `watch99.log` two tests and lint passed. The draft failed strict type checking, as Vite's `ModuleInfo` had no declared `isExternal` property. The lower request count had already proved inconclusive, so this trial stopped. It never ran through all of the browser checks in F17b.

## Round outcome

Keep the ordinary Vite server and the normal browser tests. A smaller request count alone does not justify the extra compiler on each reload. Use the machine log to distinguish failures while loading from failed assertions in the running museum.
