# Review 16: implementation

## Target

The opening of the museum on main through `18de9e211999f17b0f9bf08628e61ea8938bf68d`. Find the time between collecting the galleries and mounting the viewer. Preserve the opening and input during arrival, the worker fallback, all room geometry, the display quality and the clocks.

## Reviewers and coverage

These are local source and measurement reviews. Earlier experiments kept the same page sources. `251ee70` and `18de9e2` differ in a browser check alone.

Local reviewers read source, production timings, the separate worker records and the CPU profile where available. Each report says what its author saw. Paths to the two files in the last report are relative here. The host load in the diagnostic runs is a limit on any estimate. The separate worker and the batches in this review are local experiments, kept outside the site. See [review 5](5_implementation.md) for the gap in external review.

## Reports

### Page modules (pagepath83)

**Leave production module loading alone for the 4-second target.** In four earlier `tmp/delivery/perf-finish76-*/load.json` runs, all 34 initial requests began within 17 ms and finished by 217–240 ms. Vite already preloads them in the built HTML. The 17 gallery sample chunks accounted for 10.08 MB of 13.43 MB (`vite.config.ts:24,86–92`).

The model began at 945–1,138 ms and the first usable picture arrived at 7,165–7,962 ms. Even eliminating *all* pre-model time would leave 6,183–7,017 ms in these captures. The gap after transfer includes other initialization, so it cannot be attributed to JavaScript parsing alone.

`tmp/delivery/perf-variants.py:15–19,84–85` already explored separate startup entries. The earlier `perf-ahead4` capture reached model start at 2,585 ms, though it was not a controlled comparison with these runs.

If revisiting this later, measure module evaluation separately using marks at the first executable line of `src/viewer/head-start.ts` and immediately before `Viewer.start` in `src/main.ts`. Avoid deferring required gallery data until that evidence shows a meaningful gain. No code changed or tests launched.

### Uploading the light field (latepath83)

**Try preloading the shared light-field texture** with `r.initTexture(uniforms.map)` immediately after `createEnvironment()` in `src/viewer/viewer.ts:167`. `LightField` has populated the `RGBA32UI` 3D texture by then. Three.js tracks its version, so drawing should reuse the upload. This gives the GPU a chance to work while the page finishes setup and waits for helpers.

Across the four earlier `perf-finish76-*/load.json` runs, shader readiness preceded the first canvas by **791–867 ms**. The first uses of `limestoneDark` and `huntHallTrim` were **36–44 ms** apart. That interval could include the shared lighting upload, but these logs don’t isolate it. Expect a modest saving at best. The larger 243–282 ms gap before the first shadow program needs separate attribution.

Run alternating cold production starts and time `texSubImage3D`, first canvas, `met:ready` and first camera movement. Verify one upload, unchanged opening pixels and no GL errors. Drop the change if it simply moves a blocking call earlier. No changes or tests run.

### Ordering the carvings (workerpath83)

**Try scheduling Carpeaux’s bust (824469) alongside the highest-priority Roman carvings.** `src/viewer/first-model.ts:62–75` ranks it by its 30,000 near-view triangles. Its actual sampling grid uses 0.42× the ordinary cell width (`src/model/collection/roman/index.ts:56,72,84`, `works-bust.ts:103`, `work.ts:43–50`). Raise its scheduling weight alone. Leave geometry, worker count and both queue drains unchanged.

The four `perf-finish76-*` logs lack worker events. Earlier instrumented `perf-b52`, `perf-wu52` and `perf-t52` runs show this bust finishing last, **101, 82 and 110 ms** after the previous worker. `perf-w52` ended with a different carving and a 5 ms gap. This is a measurable opportunity, unlikely to close the full deficit alone.

**Prediction** — moving 824469 into the first Roman batch cuts median time from the last worker dispatch to first drain by at least 40 ms. Another late carving or parallel shader linking could absorb the gain.

Alternate equal-load cold production runs, logging worker IDs, `p:first-helped`, `p:linked`, first canvas and `readyMs`. Reject if usable startup fails to improve or completion or motion regresses. Run `first-model.test.ts` across all four worker modes to check byte identity. No edits or tests performed.

### Delay between worker jobs (dispatch85)

Measure the gallery split first. `first-model.ts:98–112` yields after 12 ms only **between** steps. Splitting long steps also lets the page hear initial worker greetings. Prefetch cannot help before `here`. Compare worker completion-to-next-start gaps while jobs remain, page fallback counts, `finish()` duration and `readyMs`. Try prefetch only if gaps still delay completion.

Smallest experiment in `helpers.ts:39–45,95–133` — use a FIFO of up to two requests per worker. Always fill idle workers first. Allow one extra only after that worker’s first answer, while building with a substantial backlog, for adjacent synchronous `carve`/`armour` jobs. Preserve the initial expensive-job distribution and leave the tail for the page. Keep `field` strictly alone. `detail-worker.ts:27–31` doesn’t serialize promises, and `light/unpack.ts` awaits decompression. Generic FIFO pairing risks sending answers to the wrong caller.

On failure, error or dismissal, requeue every unanswered entry once, ignore stale messages and wake `finish()`. Keep workers busy until both answers arrive. Preserve late `duringBuild()` fallback and the separate texture phase.

Extend `helpers.test.ts:44–115` for delayed greetings, idle-first distribution, ordered pairs, asynchronous field isolation, failure before/after first reply, dismissal and stale replies. Repeat `first-model.test.ts` byte comparisons across all helper modes. No changes or measurements made.

### Measuring the workers (service85)

`tmp/delivery/flow80.mjs:44–57` and `trace53.mjs` record page-side send and receipt only. `workerprobe.mjs` times Vite requests. `cold81.mjs` profiles the page. Successful forms and tiles already carry worker-local `event.data.ms` (`src/build/forms.ts:242–270`). Startup helper replies lack timing.

In a throwaway build, capture `start = performance.now()` inside `detail-worker.ts`’s message handler. Add `{origin: performance.timeOrigin, start, end: performance.now()}` to each object reply immediately before posting, preserving transfer lists and the string handshake. Capture `end` inside both `help(job).then` callbacks after preparing transfers. `field` awaits decompression, so `end - start` measures elapsed service including asynchronous waits, not CPU time.

Have `flow80` retain unrounded send/receive times and read the extra fields in its existing listener. Convert worker times to page milliseconds with `(origin - performance.timeOrigin) + timestamp`. Pair by worker and outstanding job, since each handles one at a time. Report dispatch delay, service, and return delay separately. Return delay includes transfer and page scheduling. `Helpers.finish()` also handles jobs locally, outside worker counts.

### Earlier loading trials (historic86)

The split **advanced helper startup but showed no consistent end-to-end gain**. No trial isolated it. Under `tmp/delivery/`, `prep-fast12.log:5` combines `worker`, `boot`, `cache` and `single`. The startup bundle fell from 1.95 MB to 1.18 MB (`out-fast{1,2}/assets`). `pilot12.log` shows fast2 ready 1.02 s earlier than fast1 under 96–97% CPU, but moving p95 worsened from 25.1 to 41.7 ms. At lower, unequal loads, tweak2b versus rev27 was **0.85 s slower ready and 1.71 s slower through arrivals** (`launch-gl/attempt.md:7–15`).

One measured bottleneck was dispatch. Worker creation advanced from 302 to 28 ms, yet the page sent hello at 794 and 798 ms. The first job advanced 455 ms. In tweak2b the page processed 34 of 39 replies just after long main-thread tasks (`launch-data/attempt.md:9,17`). This cannot establish worker idle time or explain the entire difference.

`worker61` tested `launch54/carvings.patch` and retained the baseline detail bundle. The 12.8→3.2 s result in `docs/work/36_first-steps-inside/plan.md:189` concerns development bundling. `launch-goal.md:7,11` requires matched cold production runs, fallback, input, arrivals and motion checks.

### Starting a smaller worker (near86)

Only `kind === 'sculpture' && record['work'] !== undefined` needs `near.js` (`sculpture/form.ts:146–150`, `near.ts:32`). Startup calls `carving(record, false)` directly (`viewer/help.ts:75`). The tile is armour ornament (`build/form-kinds.ts:19–20`), requested on every full load. Keep hello, helper, tile and ordinary form paths synchronous.

`detail-builds.ts:135–155,176–183` permits one outstanding job per worker, so awaiting gallery registration preserves pool ordering. Direct callers can post batches (`tests/e2e/detail.spec.ts:450–463`), which may complete out of order. Catch import rejection and reply `{ job: job.job, error: String(error) }` with `[]` or readiness can hang. Failed keys stay failed (`detail-layer.ts:249–251,321–325,377`).

**Safer startup optimization** is to extract the existing hello/ask handler into `helper-worker.ts`, point `head-start.ts:17` there, add `viewer/helper` to `scripts/worker-modules.ts:12`, and keep static registration in the detail worker. Dev forces a single bundle (`worker-modules.ts:31–37`), so dynamic imports retain gallery bytes. Production defaults to IIFE (`vite/dist/node/chunks/node.js:38872`). Splitting entries avoids either concern. Extend `detail-builds.test.ts:166–185` to check both entries. Its static import traversal misses dynamic imports, and lines 154–163 expect synchronous ordinary replies.

Read-only review. No builds or tests run.

### Filling the painting rows (painttime86)

Try **one reusable 128×128 RGB buffer per `paintRow`**. `painted/read.ts:37–51` creates a fresh `Easel` for every work and immediately copies out its pixels. At `painted/easel.ts:107–119`, allow a caller-supplied buffer and retain the full ground reset. Keep standalone and nested easels independent. This avoids at least 59 MiB of cumulative allocations across six rows. Speedup remains unproven.

`tmp/delivery/perf-turn80-control80-0/load.json` shows 3,678 ms of overlapping job durations spanning 1,186 ms. Painting ended at 4,734 ms, carving at 5,840 ms. `viewer/first-model.ts:98–112` waits on both. Earlier ground-copy and tighter-bounds experiments saved only 2% (`tmp/delivery/fast-paint27/RESULTS.md`).

Compare all 25,165,824 row bytes including padding against the current revision, then alternate cold controls and candidates. Retain only if the final helper or first frame consistently improves. No edits or runs.

### Batching the model (startcost91)

**No substantial win from deferring packing.** Across 16 busy diagnostic runs, median timeline packing was 92.6 ms, cap setup through mount was 33.4 ms, and the gallery material pass was 9.1 ms. Even subtracting packing, cap setup and every shader-linking span leaves the fastest run at 6.10 s, holding other work fixed.

One small experiment could avoid redundant identity-matrix writes in [batch.ts](../../../../src/build/batch.ts#L62) and [cap-pass.ts](../../../../src/viewer/cap-pass.ts#L43). The profile sampled about 43 ms in those writes combined. Actual savings remain unmeasured. Deferring whole batches risks missing first-frame shadows and breaking deterministic slot order.

Read-only audit completed without builds, browser runs or edits.

### Bolton and the loggia (join95)

**Keep Bolton split.** `src/model/galleries/bolton-glass.ts:212–230` compiles separate music, Jubal and Miriam code. `bolton-lancets.ts:140,160` also bakes in each panel ID. Sharing a cache key would paint the wrong figures. A combined shader would reverse an intentional compile-time optimization enforced by `bolton.test.ts:68–79`.

**The loggia pair is a plausible one-program saving.** `src/model/roche-north/loggia.ts:65,77,83` and `loggia-parts.ts:92–102` show that only backlit glass sets `emissiveMap`. Giving Favrile its existing `map` as `emissiveMap` while keeping its default black emissive color should preserve the result. Three multiplies that zero by the sampled color. This costs an extra texture lookup. The per-material drawing hook still runs before shared program acquisition (`WebGLRenderer.js:2248–2250`).

Test with a cold load checking one fewer linked program and both textures initialized, then compare close-up Gallery 701 pixels and frame times. No changes or tests run.

### Woodwork (wood95)

Leave all six programs separate. Each of the eight `tmp/delivery/perf-boot86-*/load.json` files shows the same six distinct shader lengths and hashes, once each.

- `src/model/collection/sculpture/stand.ts:175–211` generates four different fragment shaders for plain, pool, carved and Hamilton stands. The carved pair already shares one program through `inscribed`. Using roughness to recognize pool stands would introduce a hidden dependency on material values.
- `src/model/galleries/deck.ts:90–109` and `src/model/galleries/pedestal.ts:148–161` share the deck code. The boxed version also enables alpha-to-coverage and changes vertex placement, coverage, normals and lighting.

A discriminating check would compare the final vertex and fragment sources after removing only `SHADER_NAME`, alongside the renderer defines. Identical pairs with different keys would justify sharing. The recorded length differences already rule that out here. No changes or tests run.

### The Lehman Wing (weave95)

The best isolated experiment is `fitIvy` in [lehman-surface.ts lines 87–115](C:/Users/38909/Documents/github/met/src/model/roche-south/lehman-surface.ts#L87). Its three fixed loops can expand to 18 copies of a branch-heavy leaf calculation with trigonometry. Actual driver unrolling is unconfirmed.

Try supplying the two inner loops’ upper bound as an integer uniform set to `2` in [lehman-finish.ts](C:/Users/38909/Documents/github/met/src/model/roche-south/lehman-finish.ts#L63), preserving traversal order and arithmetic. Compare alternating cold runs for link completion, first frame, ivy frame cost and pixels. Keep only a repeatable improvement. The existing material split already addresses Direct3D compile cost. I found no clear duplicate shader generation. No changes or measurements made.

## Findings and disposition

- F16a (pagepath83, startcost91) closed. Leave the loading of the modules and the packing of the scene as they stand. The measured intervals are too small to explain the miss even if the whole cost could go away. A piece hidden from the camera may still cast a visible shadow.
- F16b (latepath83, workerpath83) open. Measure the first use of the field and the last carving independently. Neither estimate fills the gap to the target.
- F16c (dispatch85, service85) accepted for measurement. Start with the time spent between jobs on the same worker. Keep the rule of one job at a time until we can see whether the queue is holding up the picture.
- F16d (historic86, near86) tested in isolation. The page does start a lighter worker with the split. Other jobs still hold up the frame. Keep the present worker and its fallback.
- F16e (painttime86) deferred. The painters finish ahead of the last sculpture. Reusing a buffer could save memory, with no measured effect yet on the first picture.
- F16f (join95, wood95) closed. Keep the three windows and the distinct stands. An extra texture lookup throughout a visit to the loggia would be a cost for an uncertain saving in an earlier link. None of these programs came in last.
- F16g (weave95) accepted for a timed experiment in the browser. Compare the compiled sources as the page sent them to WebGL. Separate the effect of a loop limit from drawing and uploading the geometry.

## Verification

Use separate clocks for the worker and the page and retain the wait for the last of the carvings. A worker reply follows the slowest remaining job. It can arrive while the page is still occupied. The time spent waiting for replies measures both effects.

The tests of a separate startup worker, the shorter gallery batches and the earlier texture requests used copies under `tmp/delivery/`. The build and first drawing stayed on the same clocks. The profile started at the document's setup script because two attempts to start it in the preceding document missed by 15.55 and 11.62 ms. Screen, main thread and worker timings come from separate measurements. The profiler does not time the GPU.

In the profile at `profile86/cold81.json`, collecting and assembling the model occupied 9.89 s, including 5.39 s on the renderer's main thread clock. During the following arrivals, the 5.00 s ascribed to the call drawing the room was sampled elapsed time. That includes the library calls that set the drawing program and issue the draw calls. It cannot tell how long the GPU spent on the room.

The two cold, instrumented starts in each row varied widely in machine load. These comparisons can rule out a clear win under the conditions recorded. They cannot establish an effect on an idle machine.

| How the page collected the works | First picture in seconds | All arrivals in seconds | CPU during opening |
| --- | --- | --- | --- |
| Current page | 7.16, 8.49 | 17.88, 17.53 | 89%, 92% |
| Shorter gallery batches | 7.61, 7.38 | 16.64, 16.68 | 86%, 90% |
| Separate worker bundle | 8.50, 9.58 | 18.49, 19.73 | 96%, 96% |
| Both changes | 8.01, 7.18 | 17.25, 19.55 | 92%, 83% |

The order was current, worker, both, batches, then the reverse. One run with both changes held a frame for 2.02 s as the rooms arrived. In the preceding series the batches alone had opened 0.44 s before and 0.80 s after their controls and finished arriving later both times. Asking for the textures earlier cut that wait but added time elsewhere. See `perf-boot86-*/load.json`, `perf-turn80-*/load.json`, `wait86.py` and `perf83.py`. Leave the worker bundle alone.

In `kernels95.log`, three trials using the ordinary Lehman material recorded 2,865, 3,348 and 2,476 ms from submission through shader linking. Changing the ivy loop alone recorded 2,830, 3,168 and 2,709, changing the carpet alone 2,982, 3,075 and 2,718, both together 2,411, 3,142 and 2,050. All three paired readings favour the combination, but CPU use varied and the effect on the first picture is unproven. A material change would require new checks of the weave at full and reduced size.

## Round outcome

Retain the existing worker boundary, field and finishes. The timing comparisons in this round are isolated trials. None licenses a claim about the final opening or the path through the doors.
