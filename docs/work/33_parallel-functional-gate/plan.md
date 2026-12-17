# The functional gate's browser tests on several workers

Status: active
Owner: Claude on main, from the Windows machine (coordinator)
Created: 2026-11-11
Updated: 2026-12-17

## Problem and outcome

`npm run verify` runs its 93 browser tests on one Playwright worker, one after another, in 7 to 9 minutes of a run of 8 to 10. They ran that way because they held frame budgets, which another page drawing beside them would have broken. Since work unit 30 `npm run verify` asserts no timing budget, so that reason is gone.

The gate is what every landing and every worker's hand-back queues for: one expensive gate runs at a time (`tmp/gate.sh`), and on 2026-11-11 five workers waited on it for most of the day. Slowness on the critical path is a defect to fix (AGENTS.md, R22).

Outcome: `npm run verify` runs its browser tests on several workers and takes at most half the time it takes today, as reliably as today. `npm run budgets` still runs its tests one at a time.

## Scope

In: `playwright.config.ts`; `scripts/budgets.ts` and its test, where the budgets gate must say it runs on one worker; `tests/e2e/global-setup.ts`, `tests/e2e/browser-server.ts` and `scripts/window-station.*` only if the one browser every worker connects to cannot serve several; a spec only where its test assumes it is alone on the machine, with the reason in its header; AGENTS.md's Gates, the spec's Verification and `docs/policies/local-rules.md` where they say how the gates run.

Out: every budget's number and the budgets gate's one worker; anything under `src/`; any assertion's meaning. A test that fails beside others is repaired at its assumption or run on its own, never loosened.

Limits: the browser stays in the separate window station on Windows, where a pointer lock cannot take the owner's cursor, for every worker (`cursor.spec` holds it); never a headed run and never `MET_E2E_DESKTOP`. One dev server, one port.

## Approach

Measure before choosing. Run the browser tests with 1, 2, 4 and 6 workers, three runs each, through the gate lock, and record the wall time and every failure with its cause: focus, the pointer lock, the one shared browser, a port, a wait that another page's load outlasts. From that, the count to take, with room; what must run alone, and how it is kept alone (a serial project or a file's own mode); and whether files or tests are the unit that runs in parallel.

### Read again on 2026-12-16

A planner's read of the suite at `248eb36`, with times from two `npm run verify` logs of that day (106 tests, 638 and 685 s of test time on one worker). It replaces nothing above; it says how the measurements and the change are to be made on today's suite.



**Today, and what N workers would share.**
- One worker, files in order, no retries (playwright.config.ts:20-22). On Windows the setup checks the port pool and starts one browser server in the window station (global-setup.ts:101-127); every worker connects to it (playwright.config.ts:33). One Vite server (:35-41).
- N workers would share that one Chrome and its GPU process (its server takes any number of connections), each test in its own context; the one GPU, which a single page already loads (a GPU-synced render takes 5 to 16 ms in today's log); the dev server. Focus is emulated per page. Whether one headless Chrome grants several pointer locks at once is unknown. The system cursor is out of the browser's reach; only cursor.spec reads it.
- Only the config's `workers: 1` keeps `npm run budgets` on one worker (scripts/budgets.ts:29-32).

**Classes.**
- Pointer lock and focus: unknown until tried; alone if it fails. 19 tests ask for the real lock (65 s). 11 assert it: walk.spec.ts:179, mouse-look.spec.ts (4), door-look.spec.ts:71, doors.spec.ts:240 and :272, labels.spec.ts:240 (2), cursor.spec.ts:28. 8 need it kept, a lost lock leaving walk mode (src/walk/walk-mode.ts:394-395): walk.spec.ts:265, :312, :376, :383, :390, labels.spec.ts:217 (2), floors.spec.ts:251. labels.spec.ts:134-140 and :286-291 open a tab and call bringToFront.
- System cursor: cursor.spec reads the desktop's clip, which no browser in the window station can set, so it may run beside others, and one shared browser needs one check. It takes a lock, so it follows the class above.
- Real-time walks and holds (routes.spec 125 s, stairs.spec 93 s, walk.spec.ts:227, touch-walk.spec, labels.spec.ts:67): may run in parallel; they wait on the page's state, and routes.spec and walk.spec pass at 4x throttle. Unknown: held keys dropped on blur (src/ui/keyboard.ts:91-97); windows no throttle scales (doors.spec.ts:111-119, :151, :163, :173; walk.spec.ts:159-162); the 0.56 s release bound (routes.spec.ts:28-34).
- Frame timing: the 7 `@budget` tests (61 s) run alone, under budgets and in verify, where their printed readings mean nothing beside other pages. Unknown: `settledCamera` (helpers.ts:165-175) and stairs.spec.ts:87-97 take a page stalled 150 or 100 ms for a settled one.
- Unit 34 (gallery.spec, lighting.spec, touch-walk.spec): no lock; may run in parallel. Unknown: what gallery.spec.ts:9's 350 canvas readbacks do to neighbours; touch-walk.spec.ts:97-99, where one tap must move the walker 2 cm.

**Design.**
Landing 1, verify unchanged: budgets gets its own `--workers=1` (scripts/budgets.ts:31, scripts/budgets.test.ts:43), and `budgetCheck` (helpers.ts:254) refuses to assert on more than one worker. Then the measurements, which need no edit because the command line's worker count overrides the config: the experiment below, then 2, 4 and 6 workers, three runs each, with each failure's cause and each test's time against its timeout.

Landing 2, the split in playwright.config.ts: N workers in all, two projects cut by one shared regex. `alone`: tests tagged `@budget` or `@alone`, one worker. `together`: the rest, tests as the unit (no spec has beforeAll or serial mode; by file it cannot beat routes.spec's 110 s), depending on `alone`, so it starts once `alone` has finished green. `@alone` goes only on tests the measurements name, the reason in the header: the 18 untagged lock tests if locks cannot share (25 tests alone, 125 s), else none (7 tests, 61 s). The gate documents change with it (AGENTS.md:63-71, :119).
- N: the largest of 2, 4, 6 with three green runs and no test over half its timeout, then one step down. A fixed number: the GPU bounds it, not the 32 logical processors.
- On one worker: `alone`, runs of chosen specs, and all of budgets, whose grep selects only `alone`, which depends on nothing.
- Load or defect: retries stay 0. `alone` runs first, as today, so its failures are not load. A `together` failure is rerun alone five times on the same tree: any failure is a defect; five passes mean load, the gate run stays red, and the test is repaired at its assumption or tagged `@alone`. The walk helpers already name lag (routes.spec.ts:161, route-holds.ts:36).
- Accept: a one-worker baseline in the same hour (11.1 and 11.7 min on 2026-12-16); 20 green e2e runs in a row at N, in gated batches of 5 (20 bound false reds under about 14%, 5 only under 45%); then 5 verify runs beside a second heavy job, the Load rule's three, and budgets three times (it failed 1 of 3 before any change). Target: half the baseline. At four workers the estimate is 4.7 min if locks share and 5.5 if not, guessing tests run 1.3 times slower beside others.
- Nothing dropped: the listed total (106 in 21 files on 2026-12-16) equals each accepted run's passed total, with 0 skipped and 0 "did not run"; a unit test holds that both projects use the one regex and no file filter.

**Risks, unknowns, first experiment.**
- GPU saturation by N render loops and by each page load's upload and shader compile.
- Thin deadlines: floors.spec.ts:276 takes 45.5 s of 120; mouse-look.spec.ts:136, menus.spec.ts:22, doors.spec.ts:288 and camera.spec.ts:41 take 8 to 9 s of the default 30.
- The dependency: a run of chosen `together` specs first runs all of `alone`, so such runs, the Load rule's included, add `--no-deps --workers=1`; a red `alone` leaves `together` as "did not run".
- Landing 1 of unit 31 changes the 106; tags and counts wait for it.
- If the shared browser fails beyond the lock: one browser server per worker, dearer, and cursor.spec must then check each.

First experiment, two minutes, no edit, through the gate lock: the 11 lock-asserting tests and labels.spec.ts:67 on four workers, fully parallel, each repeated five times. A refused or lost lock shows as a timeout at mouse-look.spec.ts:41, helpers.ts:65 or cursor.spec.ts:38. Then the whole suite once the same way, about four minutes.

## Acceptance criteria

- [ ] A table in this plan: wall time and failures for 1, 2, 4 and 6 workers, three runs each, with each failure's cause.
- [ ] At the count taken, `npm run verify` passes five runs in a row while a second heavy job runs on the machine, and its browser tests take at most half the time one worker takes on the same machine in the same hour.
- [ ] `npm run budgets` runs its browser tests on one worker by its own setting, whatever the config's default, and holds every budget.
- [ ] Every test given a change says why in its header, and the diff drops no assertion.
- [ ] `cursor.spec` passes at the count taken, and `routes.spec` and `walk.spec` pass three runs in a row at `MET_CPU_THROTTLE=4` as AGENTS.md's Load asks.
- [ ] AGENTS.md, the spec and the local rules say how each gate runs.
- [ ] An independent review of the exact revision, both lanes once, has no finding left that matters.

## Implementation steps

- [ ] Worker: the measurements, the change, the runs, the documents, hand back.
- [ ] Coordinator: review, accept, land, devlog line.

## Outcome

Pending.

Measured on 2026-12-16, on the Windows machine after a full restart, on `56a9783`: `npm run verify` took 797 and 827 s, the browser tests 11.1 and 11.7 minutes of it for 106 tests on one worker (93 tests took about 7.4 minutes when this plan was written), and `npm run budgets` 119 to 123 s. Nothing of this plan is built yet.

One run of three of `npm run budgets` failed there, on the slowest frame of Weston's door's swing (`tests/e2e/doors.spec.ts`, "its leaves casting a shadow"): 18.6 ms against 16.7. Of five repeats of that test alone, one failed the same way at 21.1 ms. Each slow swing timed fewer frames than the others (132 and 116 against about 168), which says a hitch in the machine or the browser, not a slow scene: every other swing's slowest frame was 7.6 to 11.7 ms. The change under test could not reach a frame (`scripts/port-pool.ts`, read before the browser starts), and a read-only planner was the only other work of this session running during the first failure. Not looked into further: if it comes back, the first questions are what else ran on the machine then and whether a swing's first frames compile a shader.
