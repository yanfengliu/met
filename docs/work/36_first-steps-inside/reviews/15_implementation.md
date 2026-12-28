# Review 15: implementation

## Target

The museum at `251ee70eed8c7bbb98f7ff1c05d767c98616eaba` on main. The three reviews of unit test time also cover `18de9e211999f17b0f9bf08628e61ea8938bf68d`. Check the lighting data calculated at `0ebb165`, the explanation of the walk, and the difference between the first picture and the same view after the rooms arrive. The browser review also covers inserting `if (target.distance > WALK_REACH) return;` in `doorCycles` immediately before the E press, with these sources unchanged otherwise.

## Reviewers and coverage

Local reviewers read the source and the lighting and browser records. The first three reports on the entrance preceded the repeated redraws. The follow-ups address measurements from the same production build, with the installation unchanged. The extra WebGL reads, redraws and comparisons belong to the local diagnostics described below. The review of the guide refers to the committed README at this revision. The preview was checked here at its native 1200 × 630. [Review 5](5_implementation.md) records the gap in external review.

The door review checks the proposed line against the original source. The trace extract and four adjoining images in `tmp/delivery/door84/` preserve the failed attempt. The test driver’s individual actions take time while the walker continues to move.

## Reports

### The light field (lightread82)

At `251ee70eed8c7bbb98f7ff1c05d767c98616eaba`, no material defect found in `0ebb165`. It changed seven field parts, shape metadata and two comment lines only. The later commit left lighting untouched. `tmp/delivery/bake80.log:1–9,25` confirms a full 224-ray, six-bounce run over 579,906 probes in 1,347.6 seconds. `src/viewer/light/field-shape.ts:6` matches. The 20m24s source comment describes an earlier run.

`tmp/delivery/fieldGreen81.log:28–39,73–74` confirms the updated center ratios 2.22/10.21, ratios of medians 2.20/10.29 and 64 focused passes. `src/viewer/light/field.test.ts:171–191` asserts bounds at three points only. The conservative lower estimate across the landing and vestibule squares is 1.95, so avoid claiming every sample clears 2.

**Diagnostic limit.** `scripts/light/bake.ts:216–246` counts 109,321 probes before filling, including zero-reach and very dim probes. `tmp/delivery/unlit.mjs:12–16` excludes zero-reach and black probes and finds matching positive neighbors. Neither establishes a residual black count. `--check` reports discrepancies without assertions (`bake.ts:269–275`). Only 67.2% of vestibule/hall comparisons fell within a quarter (`bake80.log:15`).

**After E2E**, investigate the opening failure, inspect the final summary and run enforced budgets separately. `tmp/delivery/verify81.log:15–16,288,357–363` shows 1,870 unit passes, an opening failure and unenforced walking overruns. No evidence here warrants another bake.

### Running the visit (planread82)

- **Port conflict.** [README.md:30–42](../../../../README.md#L30) leads from `npm run dev` straight to `npm run visit`. Both claim port 5310 by default, and the recorder fails if it’s occupied ([run.ts:32,181](../../../../scripts/visit/run.ts#L181)). Tell operators to stop the dev server first or set a different `MET_PORT` for the recording.
- **Reproducing the filmed walk.** [README.md:36–38](../../../../README.md#L36) links to the interactive walk with the page’s default crowd, seed 1. The film uses seed 71629, hidden controls, and a 1600 × 900 viewport ([route.ts:5–18](../../../../scripts/visit/route.ts#L5)). Add the filmed starting URL and point to `output/visit/visit.json` for exact inputs. Clarify that **R** resets the museum clock only. Reload the starting URL to restore the walker and doors, or rerun `npm run visit` for the timed replay.

### The clock, camera and eye (eye82)

The evidence points first to variation between redraws. I found no CPU-side cause that explains 122 scattered, nearly balanced ±1 changes.

- Each arrival forces a redraw. Two animation frames alone don’t guarantee a redraw (`src/main.ts:404,422–430`, `tests/e2e/helpers.ts:90–91`).
- The clock starts paused, visitors are absent, and Escape cancels Dendur before release (`src/main.ts:76,162–164,199–212`, `src/viewer/first-choice.ts:25–40,60–63`).
- The 16∶9 entrance pose matches the previous revision. A source-based calculation found that idle orbit updates stabilize by update four, before the five-frame readiness check (`src/viewer/presets.ts:193–202`, `src/main.ts:59,433`). I didn’t verify this in a browser.
- Exposure settles exactly, but the redraw threshold means `eye.still` alone cannot prove which exposure the last frame used (`src/viewer/light/eye.ts:98–121`, `src/viewer/viewer.ts:255–271,295–299`).

For diagnosis, pair each pixel read with `__met.camera`, `perf.lastDrawn`, `eye`, `time`, `sky`, `view`, `water` and `detail` in the same `page.evaluate`. Add a read after Escape before release. If only post-release pixels differ, repeat with `&eye=held` to isolate exposure while preserving the opening path. Keep the exact pixel assertion. No files changed.

### Drawing the later rooms (arrival82)

Direct effects from late geometry, material sharing, or shadows look unlikely. The sky uses none of those inputs (`src/viewer/light/sky-dome.ts:56–103`). Waiting meshes cast shadows from frame one (`src/viewer/light/sun-shadows.ts:232–258`), and the rebaked field loads before the first frame (`src/main.ts:82,107`). Program sharing preserves material-specific uniforms and draw order.

One timing gap remains. The test holds only newly linked programs (`tests/e2e/opening.spec.ts:35–46`). A waiting material that reuses an existing program can arrive during the hold (`src/viewer/early-links.ts:106–120`).

For diagnosis, compare a run holding every arrival at `src/viewer/arrivals.ts:81` with one suppressing only the layer switch at line 82 while preserving redraws. A separate `?life=0&eye=held` run isolates exposure and white-balance drift. Source review only. The cause remains unconfirmed.

### Separating the display from the scene (gpu82)

The first check should compare the resolved RGBA16F room texture before and after arrivals, then replay only the final display pass at [contact-shading.ts:361](../../../../src/viewer/contact-shading.ts#L361) with identical inputs. The changed pixels rule out the proposed grain calculation. If the room and uniforms match, the [film curve](../../../../src/viewer/light/film.ts#L89) is the next place to inspect. The cause remains unconfirmed. I made no edits or launches.

### After the redraws (arrival82)

I’d leave redraw scheduling unchanged for this release. The same 122 pixels change and recover during forced redraws after arrivals finish. Skipping arrival frames could obscure that behavior without resolving it.

A separate optimization could skip an arrival-only redraw when every newly enabled mesh lies outside all active camera and reflection frusta. `src/viewer/arrivals.ts:74–88` deliberately spreads first draws and texture uploads across frames. Deferring them risks a stall when someone turns toward the rooms. An entrance-camera check alone also misses reflections (`src/viewer/viewer.ts:289–293`), and many hidden rooms lie inside that camera’s frustum.

I’d pursue this only if profiling shows substantial avoidable GPU work. Measure eligible frames, GPU time, texture uploads and worst frame time on an immediate turn or walk indoors. Keep the exact opening comparison and force a fresh complete render after all arrivals, then repeat it across the observed transient interval. Include mirrors, varied aspect ratios and movement during startup.

### After comparing the textures (gpu82)

One correction from `case1/spins.json` matters. All 3,257 room channel changes span one half-float step. **333 of 3,832 contact changes exceed one step**, reaching 24 at `(599,303)`, from `0.0000811219` to `0.0000825524`. That weakens a final half-float rounding explanation.

`benchmark(1)` runs two complete renders, including a moving-shadow refresh. The AO pass reads only resolved depth and lens. Unchanged half-float `contact.g` cannot prove identical 24-bit input depth. Small depth changes can alter reconstructed normals and sample weights at [contact-shading.ts:41–84](../../../../src/viewer/contact-shading.ts#L41).

For the smallest discriminating probe, intercept the AO `drawArrays` immediately after the actual call while its framebuffer, program, textures, viewport and VAO remain bound. Repeat that same call 96 times synchronously, reading RGBA/FLOAT from the contact framebuffer after each. Keep the resolved depth texture frozen. No benchmark, app callbacks or extra scene passes.

If the 3,832-pixel signature returns, the variation occurs within repeated identical GPU draws. If stable, compare resolved depth between benchmark frames with a `texelFetch` → `floatBitsToUint` diagnostic pass. The current evidence leaves driver optimization and upstream depth variation open.

### Earlier browser checks after the bake (tones83)

All flagged checks passed after `0ebb165`. `tmp/delivery/verify81.log:2` identifies `251ee70`.

- Dendur relief passed at log line 265. Both registers exceeded 14% contrast. The test does not print the measured fractions, so the header’s 23% and 30% are historical (`lighting.spec.ts:133–152`).
- All four court tests passed, including 35739’s far/mid ratios of 1.015 and 0.995 against 1 ±10% (log 113–132, `court-tones.spec.ts:60–65,104–113`, `mounted.ts:159–161`). No readings justify another re-pin. The previous changes are explained in `docs/work/36_first-steps-inside/reviews/2_repairs.md:48`.
- The preset check moved from `detail.spec.ts:351` to `:352` and passed (log 151). `pool.spec.ts:24` passed with 267 changed cells against a threshold of 90 (log 293–294, source 39–44).

**Next check** is the live run’s `opening.spec.ts:31`. It was the sole E2E failure, with 122 changed pixels against zero (log 380–391, 410–412).

### Coverage of the baked field (gridcheck83)

`check-grid.mjs` uses stale indices. The baked field now has 26 grids. Above-ground galleries use 22, room 599 uses 23, and 980–981 use 24. Grid 25 covers the whole site and must stay excluded. `clip()` agrees with `FieldReader.inside()`.

Use the baked data directly and replace the room selection in the ignored diagnostic.

```js
const { FIELD_GRIDS: grids } = await load('/src/viewer/light/field-shape.ts');
// Inside the room loop
const reach = clip(grids[floor > 0 ? 22 : name === '599' ? 23 : 24]);
```

For a rooms-only check, omit the `cams3.json` and `groups.forEach` lines. That separate check also has stale indices. Its ten old indices map to `[0,1,3,4,14,15,16,17,18,19]`. Keep the JSON write and fail on zero rooms or any faults.

```js
if (!rooms.length || Object.keys(out).length) process.exitCode = 1;
```

Run from the repository root after those edits.

```powershell
node tmp/delivery/ssr.mjs . tmp/delivery/check-grid.mjs tmp/delivery/grid-251ee70.json
```

Source review only. I made no edits and ran no diagnostic.

### Operating the door while backing up (coast85)

Accept the guard at `251ee70`. The trace shows a 1.9301 m target, just 7 cm inside reach. The prompt disappeared by the action snapshot 43.7 ms later. E reads the target afresh, and at 2 m/s the walker can cover that gap in 35 ms.

The 1.7 m guard defers the attempt to a later turn without advancing `next`. All four swing starts and settled states, turn limits, continuous timing, movement and frame budgets remain required. The guard addresses this trace but cannot make sampling and input atomic. The first attempt still occurs while backing up, so an unusually long dispatch delay could outrun its 30 cm margin.

I’d repeat test #35 with tracing enabled and run its budget gate. I did no writes or test runs.

### Repair at `18de9e211999f17b0f9bf08628e61ea8938bf68d` (coast85)

Accept `18de9e2`. The sole executable change is the reviewed 1.7 m guard. All four swing assertions, movement thresholds, timeouts and budget checks remain intact. Stress reproduced a lost target from 1.815 m after 135.5 ms. The page recorded all four E presses on the middle door at 1.01–1.47 m, and both cycles completed. All three regular walks also completed, with movement in every measured step. The stress test timed out loading the next scene and one regular run exceeded 50 seconds. Timing budgets were exceeded and unenforced. The guard addresses the observed failure but cannot guarantee delivery after arbitrary input delays.

### The product tests that ran long (sampler93)

Leave the test unchanged. `src/model/collection/place.ts:253–263` looks up each catalogue entry twice, but eliminating that small duplication is unlikely to recover 3.9 seconds. Skipping unsampled placements would lose coverage of the `-1` slot assertion at `src/model/collection/samples.test.ts:124–129`. Rerun the case on idle CPU and time `stepArtworks`, shader setup and `checkColours` separately if it still exceeds 10 seconds. No changes or tests run.

### Steel (polish93)

Leave the test unchanged and rerun `npm run budgets` through the gate lock on an idle machine. At `src/viewer/steel-environment.test.ts:55`, each filter recomputes `formKey(declared.record)` for every object. Hoisting it once per armour is low risk, but there’s no evidence it would recover 1.892 seconds. The full timeline at line 120 supports the model-wide exclusion check at line 141. Sharing it with lines 147 and 174 would leave the first build cost intact and risk carrying mutable lighting state between tests. No changes or tests run.

### Plants (planting93)

`src/planting/shares.test.ts:23,33–36` grows the full scene three times. Both worker counts run the same generators in the same order (`src/planting/grow.ts:71–93`, `src/planting/shares.ts:12,29–39`). Keep `grow()` independent and reuse one set of real worker payloads across both counts, cloning each before delivery to isolate mutations. This saves one full growth pass. Risk is higher peak memory and one fewer independent generation. Verify both tests, idle timing and peak memory before adopting. No changes or tests run.

## Findings and disposition

- F15a (lightread82) accepted. The three point samples and the ratios of medians each pass the intended bounds. The comparisons with rays show how far the field can depart locally. Keep both numbers.
- F15b (planread82) accepted. Give the address with the film’s seed, the reset behaviour and a way to avoid occupying the recorder’s port.
- F15c (eye82, arrival82, gpu82) open. The exact difference can recur when all rooms are already present. Neither the clock, the recorded camera, the eye nor the display uniforms changed. Keep the pixel check and the redraws. Skipping redraws could leave the view stale. No layer change is required to reproduce the difference, so the test of suppressing a layer switch would answer a different question. The eye stayed at its exact target, including white balance.
- F15d (tones83, gridcheck83) accepted. Keep the armour limits and read the grids from the actual field. Check room extents against the three regional grids before falling back to the site grid. Use decoded radiances for a separate count of black probes.
- F15e (coast85) accepted. Use the existing 1.7 m turning distance before pressing E. The test still fails on a lost press and counts the extra wait in its measurement. The simulation keeps its two metre interaction range.
- F15f (sampler93, polish93, planting93) declined. Keep the full checks. Reusing a growth pass would lose a run of the generator. None of these cases went over the headroom allowance on every run. Measure again on the delivery revision.

## Verification

The bake took 1,347.6 seconds with 20 threads, 224 rays and six bounces. At the three test points the two drops with the doors shut were 2.22 and 10.21. The corresponding ratios between medians over three squares were 2.20 and 10.29. Across the 1,049 places checked in the vestibule and Great Hall, the median ratio of stored to traced light was 1.08. Of those comparisons, 67.2% fell within a quarter. See `tmp/delivery/bake80.log` and `fieldGreen81.log`.

The first full check at `251ee70` passed 1,870 tests, type checking, lint, the production build and 185 of the 186 browser cases. The raw frames in the trace of `tests/e2e/opening.spec.ts:31` differ at 122 of 921,600 pixels, each in one channel by one level of 255. Both were read at native size. The opening and link checks then passed three consecutive runs apiece with no changes.

On the production build, a redraw of the finished museum after closing the view menu reproduced exactly those two buffers (`tmp/delivery/test82/case2`). In a separate run, 24 successive redraws after the rooms were in showed the same 122 changes. The last 71 agreed with the start (`trials82/case1`). Of the 122 locations, 46 had a changed input in the room texture, 74 had a changed contact sample in range and seven had both. Nine had neither. No attribution to a single calculation follows from this.

Repeating the same draw with the textures held fixed gave 864 exact matches for the contact pass and 864 for the display pass (`fixed82`). The four more runs with readback of resolved depth had 224 matching depth and display samples (`depth82`). The difference did not recur on those runs, so they do not tell whether depth varied in the first run.

During the next run, `doors.spec.ts` read the middle door at 1.930075 m. The action snapshot 43.7 ms later shows the prompt hidden. Two neighbouring screenshots put its disappearance between 29.1 and 49.8 ms after the read completed. There was no longer a door to open at the E press.

The second full check passed all 1,870 unit tests, the type, lint and build gates and 184 browser cases, including the original exact opening check. In addition to the door failure, the approach to Ruth timed out at its 30 s limit. The run printed the same mean change (0.0452 of a level) and 95th percentile (zero) as the earlier pass. CPU use was 94 to 100% across five samples six seconds apart during those two navigations. Keep the timeout.

A local copy of the driver deliberately waited for the prompt to disappear before using the reading at 1.815 m. On the guarded version, four E keydowns reached the page at 1.015, 1.465, 1.118 and 1.473 m. Both walking cycles completed. The following navigation timed out. In three paired runs of the ordinary tests, Ruth passed three times with the same measurements. All three completed both walking cycles. The first door run timed out on the last stationary swing. The next two passed. Type checking and lint passed. See `stress84.log`, `green84.log` and `typeReach85.log` under `tmp/delivery/`.

The repeat in `stress85.log` passed in 48.2 s. The prompt was gone 97.3 ms after the read at 1.845 m. The keydowns landed at 1.031, 1.375, 0.985 and 1.398 m. The walker covered 15.88 m in 397 moving steps and completed the checks from both viewpoints. At 28.2 ms the worst walking callback took longer than the 16.7 ms target.

At `18de9e2`, the third full check passed 1,870 unit tests in 275 files, type checking, lint, the build and 182 of 186 browser tests. The opening, the approach to Ruth, both Great Hall door cycles and the gallery checks passed. The test of the sampled works' slots took 13.881 s against a ten second headroom allowance. The camera drag and two armour views timed out at 30 s. Weston's porch timed out at 40 s. The median CPU readings across those cases lay between 95.2% and 98.7% including Chrome. Five to seven readings per test give context only. See `tmp/delivery/verify83.log` and `timeouts86.json`.

All nine checks in `redo86.log` passed on the same revision with no changes to the time limits. These included all four failures, the other four armour views and the Great Hall swing. The rerun began after a 75 s sample of machine load with median CPU use of 28%. The Great Hall swing reached 45.3 ms on one callback, the walk 32.4 ms. Both exceed the 16.7 ms target.

In `verify86.log` the same revision passed all 1,870 unit tests without a headroom warning. Type checking, lint and the build passed. The browser ran for 58.7 minutes and passed 183 of 186. These are separate attempts. No single full run passed at this revision.

- The drag test ran out of time waiting for the page. Chrome had already shown the first picture. Waiting for the fully populated view took more than twenty seconds. CPU use during the case reached 99.7%.
- On the closest comparison behind the mounted armour, the second view had yet to finish loading when the time ran out. Both loads together took over twelve seconds just to navigate.
- The first and last movements of the Weston leaves from the court took at most 14.0 and 10.7 ms of work per frame respectively. The trip to the second view took 24.64 seconds, leaving too little time to finish the case. The timing of those final swings is unknown for this run.

The preflight in `verify87-load.log` found no sustained opening in fifteen minutes, so it did not start the gate. At `9ae656f` the README includes the filmed entrance and the reset and the film now keeps individual moving-frame intervals. The check of the timing record rejected twelve mismatched copies.

## Round outcome

Keep the baked field, camera and interaction checks. Report the timeouts, the isolated passing rerun and the sporadic difference on a redraw. Leave the timings and image comparisons unchanged for the full run with the latest visitors.
