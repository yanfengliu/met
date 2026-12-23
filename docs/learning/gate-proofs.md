# Gate proofs

The record that each gate was made to go red by reintroducing the defect it claims to prevent, or by planting a fault it must catch. A gate whose test header lists its red proofs keeps them there; this file holds the rest.

The first entries are the gates that retired a lesson of [lessons.md](lessons.md). Each names the gate, the mutation, the failure it produced, and the last commit before the lesson's deletion, from which `git show <sha>:docs/learning/lessons-evidence.md` reads the lesson's evidence back.

Under [Red proofs by gate](#red-proofs-by-gate), each gate's other red proofs are filed under its test. Most came from AGENTS.md's Gates section, where each work unit wrote them until work unit 12 moved them here; a gate's new red proofs go there too, or in its test's header. Each names the mutation, and the failure and the commit it was red at where the record gives them. Their review rounds and finding IDs (review 17, F46) are work unit 2's, in `docs/work/2_doors-and-collection/reviews/`.

## A cited reference photograph must be recorded as viewed

**Lesson:** a model source may cite a reference photograph only once `docs/research/` records it as viewed and says what it shows, or a guessed form stands beside the photograph that contradicts it (the Weston door's head, modelled round in `20e9547` while `src/model/core/weston-facade.ts` cited #33, then marked "Not viewed"; `defect-register.md`).

**Gate:** `src/cited-images.test.ts`, "marks viewed every image a file under src/model/ cites from interior-images.md or exterior-images.md" (work unit 4). Every mention of `interior-images.md` or `exterior-images.md` under `src/model/` must cite entries by ID, `interior-images.md #33` or `#33 and #35`, with no ID left apart from its list or written without its `#` straight after it (a measurement after the list is set off with a colon), and every cited entry must be marked viewed. Its header names its bounds, a photograph cited without its index's name among them.

**Proved red (2026-10-28):** each mutation was made on the finished work, after review 3's repairs, and undone.

- #33's entry put back to "Not viewed", as it stood when the door's head was guessed: red, 7 problems, one for each citation of #33: `src/model/core/materials.ts:4`, `core/weston-facade.ts:3` and `:43`, `frame.ts:47` and `:48`, `roche-south/kravis.ts:4` and `:37`, each "cites interior-images.md #33, which interior-images.md:107 does not mark viewed ("Not viewed")".
- A citation of an unviewed entry added, `exterior-images.md #43` (a 1997 lawn photograph) in `src/model/site/park.ts:94`: red, that one problem.
- An ID left apart from its list behind initials, `#33, J.-C. Benoist 2012, and #14` in `core/weston-facade.ts:3`, which the gate of `1ce5977` passed (review 0, F0): red, "the same clause holds #14 apart from them".
- An ID written without its `#`, `interior-images.md #36 and 42` in `hunt/stair.ts:9`, which the gate of `1ce5977` read as #36 alone (review 0, F2): red, "then writes "and 42" after its list".
- The same at a line's end, `// interior-images.md #P6 and 6` before a line of code in `collection/spaces-a.ts:72`, which the gate of `4042ce4` passed (review 1, F10): red, "then writes "and 6" after its list"; with the test of `4042ce4` put back, green.
- An ID behind a parenthesis opened after the list, `(interior-images.md #33 (Benoist 2012) and #17 (Haklai 2012))` in `roche-south/kravis.ts:37`, which the gate of `586fcfc` passed (review 2, F16): red, "the same clause holds #17 apart from them"; with the test of `586fcfc` put back, green.
- The test run on the model sources and indexes of `53a981c`, the last commit before the gate: red, 24 problems. 22 are mentions with no ID after them ("item 30", "37 to 40", "primary 9" and prose), one is `kravis.ts:37`'s #35 written apart from its list, and one is the lesson's defect: `src/model/core/choir-screen.ts:4` cites #29, which `interior-images.md:95` marked "Not viewed".

With the work's indexes and citations, all 7 of the file's tests pass. Its detector tests also hold the forms on synthetic input, among them a "Viewed from the north" sentence and a `(primary, viewed)` outside a heading line, neither of which is a mark.

**Evidence:** `git show 53a981c:docs/learning/lessons-evidence.md` reads the lesson's evidence back, and `git show 53a981c:docs/learning/lessons.md` its line.

## A rebuilt ornament's joints can float with every gate green

**Lesson:** a rebuilt ornament's joints, each placed by hand from measured heights, can float apart with every gate green: before review, check that its pieces form one group standing on its support. The choir screen's side pediments of `a064995` touched nothing while `npm run verify` passed (work unit 4, review 4, F26).

**Gate:** `src/model/core/choir-connected.test.ts`, "is one group of parts, each within 8 mm of another, standing on the hall floor" (work unit 4's F-owner-5, review 6). The choir screen's pieces, read by its artwork tag, are taken apart into the parts their merged meshes hold (triangles that share corners), and the parts, joined wherever two lie within 8 mm by the exact distance between their world meshes (three-mesh-bvh `closestPointToGeometry`), must form one group whose lowest point stands at the hall floor's level. Until 2026-12-23 it joined the kit's pieces, each then one part, at 1 mm; the rebuilt screen lays its flat ornament up to 7 mm before the face it sits on, so that the depth buffer keeps the two apart, and a gap under 8 mm passes.

**Proved red (2026-10-28):** each mutation was made on the finished work and undone.

- `a064995`'s `src/model/core/choir-screen.ts`, the lesson's defect: red, 5 groups of the screen's 580 pieces, the four halves of the side pediments apart (#447, #448, #473 and #474, each 1.6 cm from its nearest piece).
- The gate's first version passed `a064995`: it took any answer of `closestPointToGeometry` with a `maxThreshold` of 1 mm as touching, but the threshold only prunes the search by bounds, and a nearest pair farther than it still comes back. Reading the distance made it red.
- On the work's own gate frame, the four jamb bars lifted 5 mm off their jambs and stopped 1 cm under their head pieces: red, 5 groups of 565, those four bars apart.

With the work's screen the gate is green: one group of 565 pieces, its lowest point on the floor.

**Proved red (2026-12-23):** the screen as rebuilt in merged meshes, before its joints were gone over: 45 groups of its 5,248 parts hung farther than 8 mm from their neighbours, the farthest 35 mm (the urn's foot, the finials' knobs, curls of the tracery, the shell's leaves, the gate head's curls). With those closed the gate is green: one group of 5,242 parts.

**Evidence:** `git show db1e297:docs/learning/lessons-evidence.md` reads the lesson's evidence back, and `git show db1e297:docs/learning/lessons.md` its line.

## Closed connections that Windows never clears stop the browser tests at their setup

**Lesson:** on Windows, closed sockets can stop clearing, and then the browser tests cannot load the page (`net::ERR_ADDRESS_IN_USE`) and the run hangs, whatever the change. On 2026-12-16, `npm run verify` on `0b5bdc3` (a picture, tags and a unit test; no page code) failed 10 of its first 34 browser tests so and hung at the 35th: 20,930 sockets waited in TIME_WAIT, holding 15,588 of the 16,384 local ports Windows hands out, in a session of Windows that Fast Startup had resumed after a month switched off. The owner's Restart cleared it: 70 waited afterwards, 415 just after a full run of the browser tests, and the same gate passed.

**Gate:** `tests/e2e/global-setup.ts` asks `scripts/port-pool.ts` before it starts the browser, and the run stops there, naming the count, where to look and Restart as the fix, when `netstat -an`'s TCP rows in TIME_WAIT hold more than half of the 16,384 local ports. `scripts/port-pool.test.ts` holds the reading; the module's header names its bounds.

**Proved red (2026-12-16):** each fault was planted on the finished work and undone.

- The setup's reading given a table of 15,588 waiting ports in place of `netstat -an`'s: `npm run test:e2e -- smoke.spec` ended with status 1 in 20 s on "closed connections that Windows has not cleared (TIME_WAIT in `netstat -an`) hold 15588 of its 16384 local ports", thrown in `globalSetup`, and ran no test.
- In `scripts/port-pool.ts`, the limit never reached (`waiting <= DYNAMIC_PORTS`): red, 2 tests, "runs at half of the local ports and stops at one more" and "stops on a table like 2026-12-16's, naming the count, where to look and the fix".
- Rows counted in place of ports: red, 2 tests, "counts each local port once, over both families and every local address" and the table like 2026-12-16's, whose 20,930 rows hold 15,588 ports.
- Every TCP row counted, whatever its state: red, "reads only TCP rows in TIME_WAIT".
- The table read on every platform: red, "does not ask for the table off Windows".
- The limit set to a quarter of the ports: red, "runs at half of the local ports and stops at one more".

**Evidence:** `git show 9ba44bd:docs/learning/lessons-evidence.md` reads the lesson's evidence back, and `git show 9ba44bd:docs/learning/lessons.md` its line.

## Red proofs by gate

### `src/repo-conventions.test.ts`

- AGENTS.md within 30,000 bytes (work unit 12, 2026-10-29): with `8a6a0c2`'s AGENTS.md put back, the last before work unit 12, red: "AGENTS.md holds 69357 bytes with CRLF line endings, 39357 over the 30000-byte bound, and Codex reads only its first 32 KiB: …" (69,223 bytes with LF endings, 134 lines); with work unit 12's, green. Its detector test passes 30,000 bytes of synthetic text and fails 30,001, read with LF endings or CRLF.
- The one committed render (item 10 of work unit 27, 2026-12-16), each mutation made on the tree of `8faf04d` with the gate in place, and undone: the picture retaken at JPEG quality 100, 436,198 bytes: red, the one problem "public/preview.jpg holds 436198 bytes, and it must hold under 300 KiB (307200 bytes): …"; a 1600 × 900 progressive JPEG from another encoder in its place, with `og:image` pointed at `preview.png`: red, its size read from the frame header ("is 1600 by 900 pixels") and the address named; the frame captured as `docs/stray-render.png` and staged: red, "docs/stray-render.png is a raster image git tracks, and the repository tracks one alone, public/preview.jpg …"; on `f820e3a`, before the picture, the head's tags and the README's image: red, five problems and the picture missing from git's listing. Its detector tests pass 307,199 bytes and fail 307,200.

### `tests/e2e/walk-screen.spec.ts`

- Each state read once the page's next frame has applied it: red at `acc0e0a` with the page's animation frames held 60 ms by a timer: the fold read failed in 5 of 6 runs, the leave read in 1; with the waits, still red when the bar never folds again or the orbit view's bar stays folded. The bar's fold went with the build replay (work unit 26).
- The build replay's own gates (`tests/e2e/replay.spec.ts`, `tests/e2e/walk-build.spec.ts`, `src/ui/timeline-bar.test.ts`, the replay checks in the other specs and the `replay=0` warning's test) were deleted with the replay in work unit 26 (2026-11-11), and their red proofs from this file with them; they are in this file's history before that unit.

### `tests/e2e/stairs.spec.ts`

- The rendered eye on a flight, never dropping climbing nor rising descending, and drawn from the walker's eye: red with the eye of `db4cc47`: drops of 6.5 to 14.4 cm climbing, rises of 5.9 to 13.3 cm descending; red with a dip added in `setWalkView`, which left `walk.eye` alone: frames drawn 3.1 cm from the eye.
- The eye at rest on the plaza, 1.6 m over the surface under it: red with the published eye 3 cm high on the plaza, which the spawn-height check it replaced passed; with the key held 0.4 s past its stop that old check read 3.15 cm out and this one stayed green.

### `src/model/hunt/routes.test.ts`

- R5 through the cross hall's doorway into gallery 600: red with the doorway walled up: stalled at the back wall, 6.06 m short.
- R7 from gallery 153 through its south wall's door: red with R7 led through gallery 153's south wall: stalled at it, 44.48 m short.

### `tests/e2e/routes.spec.ts`

Work unit 2's follow-up (reviews 23 to 27) replaced the route walks of `3860384` with one short real-key walk and fixed places set by `spawn=x,y,z,tx,ty,tz` (review 22, F66). Each proof the walks held was planted again on 2026-10-29 in the work's tree and undone, the tests named running unthrottled:

- F30, the door prompt left showing once a door has shown it (`src/main.ts`, the look target's hook keeping the last door): the short walk, no frame with the card and no prompt.
- F46, the closed doors' doorways out of the hit query (`src/viewer/doors.ts` `registerWith`), as at `0defda0`: the short walk, 89 of 186 frames walking straight at the closed door within 1.9 m with no "E Open"; the middle door from the Great Hall, 144 of 257.
- F54, the door planted to swing open by itself toward the plaza 3 s after E shuts it (`src/viewer/doors.ts` `use`): the short walk, the door found open at −90° as the walker came back to it from the plaza.
- F55, a hop planted on the way to Ruth Gleaning (`src/walk/walker.ts` `update`, once, 1.5 m from R6's end): its approach, 98 frames off the ground.
- The door's hold, the middle door's leaves out of the door world (`src/walk/door-world.ts`): the short walk, held at Z −14.20 by the information desk, 12.86 m past the leaves; the middle door from the Great Hall, no stop before the plaza, at Z 25.57.
- Walked through, the leaves' collision left closed while they swing (`door-world.ts` `pose`): the short walk, the middle door from the Great Hall, and Weston's door from the Petrie Court and from gallery 529, each stuck in its doorway.
- Weston's door, its leaves out of the door world: from the Petrie Court, held at X −37.10 in wing B, 12.6 m past the leaves.
- R5's doorway walled up (`src/model/hunt/stair.ts`, the cross hall's back wall with no opening): the short walk, stuck at Z −66.44 before the wall; the place in the doorway, the walker lifted 7 m onto the wall's top.
- The Dendur pool 0.6 m deep (`POOL_FLOOR_Y`, `src/model/roche-north/plan.ts`): stuck in its north arm, no 5 cm of progress walking out.
- The gate's rail taken away (`src/model/roche-north/sackler.ts`): the walker went on to the gate's riser, held at Z −64.68 instead of before the rail.
- The gate's passage left unfilled: the walker from the forecourt dropped into it and could not walk back out onto the forecourt.
- The walking eye 3 cm high (`src/walk/walker.ts` `eye`): the short walk on the landing, and the places in R5's doorway, on the landing, on the forecourt and at the head of the south flight, 2.5 to 3.0 cm off.
- An artwork's card reach 8 m (`src/walk/look.ts`): the short walk's Triumph of Marius, and Ruth Gleaning, cards shown farther than 6 m; the Sphinx's from where its approach set off, 7.7 m out.
- Each key let go 0.7 s late (`tests/e2e/route-keys.ts` `Keys`), past the release the door's stretch allows: the short walk, "at rest 2.43 m out from the leaves … where it can shut the door from 0.95 to 2.28 m out; it went on 1.62 m past where W was let go, 0.74 s of walking after its coast".

With the work as committed, all pass: 14 tests unthrottled in 94 s, inside `npm run verify`, and 12 at 4× in 109, 111 and 106 s in three runs in a row, its two frame budgets skipped there.

The late keys planted again on 2026-10-30, once work unit 2's next follow-up (reviews 28 on) had taken the lag learning and the stops out of `tests/e2e/route-keys.ts` and left `Keys` there: the short walk red, "at rest 2.45 m out from the leaves … where it can shut the door from 0.95 to 2.28 m out; it went on 1.64 m past where W was let go, 0.75 s of walking after its coast".

Work unit 18 moved Weston's door to its porch's front, and its two walks with it (2026-11-04, review 0, F6): the walk from the court goes on through the porch into gallery 529, and the walk back starts inside the porch. The two proofs above that name Weston's door were planted again on that work's tree and undone, the two Weston tests running unthrottled:

- The leaves' collision left closed while they swing (`door-world.ts` `pose`): both red, stuck in the doorway, the eye at X −51.98 before the leaves from the court and at X −51.22 behind them from the porch.
- Weston's leaves out of the door world: from the Petrie Court, held at X −37.10 in wing B, 14.5 m past the leaves' face; the walk from the porch, which no closed leaf has to hold, green.

### `src/model/roche-north/walk.test.ts`

- No trap at Dendur, from every start 2 m apart over the pool's water: red with the 0.6 m pool: 89 starts trapped.
- On the gate's axis from the terrace the walker stops at the rail, and from the forecourt it walks into the passage on the forecourt's level and back: red with the passage unfilled and no rail: it walks into the passage from the terrace and drops off the forecourt's level.

### `tests/e2e/zoom.spec.ts`

- Every wheel notch within 1 cm of the ray under the pointer, until it stops 0.5 m before the first surface there or at the camera floor: a picker returning the camera-to-target distance, a ray biased 1.5 mrad, or a zoom without the camera floor as a bound turns it red.
- On the camera floor, looking down from the far bound a notch out still moves, and looking up a notch out stays on the floor while a notch in moves: both red with the zoom of `8a5f651`.
- Under a footing on the floor, a right-drag that pans the camera under the floor and a wheel notch sent at once leave the view as it was: red at `29c93d3`: turned 7.0°.

### `tests/e2e/network.spec.ts`

- No request but to the page's own host: red with a planted fetch of a Collection API record.
- The optimized dependencies from the port's own cache: under [The dev server's own Vite cache](#the-dev-servers-own-vite-cache-scriptsmet-porttestts-and-testse2enetworkspects), below.
- No socket (2026-12-19): Vite's live-reload socket timed out connecting under load twice that day, each time failing a test on the console error it logged (touch-walk.spec in a verify of `b89c366`, doors.spec's Great Hall swings in a budgets run). The server the browser tests start (`MET_E2E=1`) now takes no WebSocket and serves its pages without Vite's client (`vite.config.ts`). Red, each at the parts page, through the gate lock, the files restored after, their bytes checked: with `MET_E2E` taken out of `playwright.config.ts`, the page opened `ws://127.0.0.1:5348/?token=…`; with `server.hmr: false` alone, the same; with `server.ws: false` alone, the client still tried twice, and `smoke.spec.ts` failed at both pages on its handshake errors ("Error during WebSocket handshake: Unexpected response code: 200", "[vite] failed to connect to websocket."). As committed: `network.spec.ts` 3 of 3, `smoke.spec.ts` 4 of 4, `touch-walk.spec.ts` 4 of 4 and doors.spec's Great Hall swings passed.

### `tests/e2e/labels-view.spec.ts`

- A 2 px click on the painting shows its card and moves nothing, the preset staying in view (and, until work unit 26 removed it, the follow camera on): red at `86bdf0c`, where the camera moved 0.514 m (review 6, F25).

### `tests/e2e/doors.spec.ts`

- `doors=open` and `doors=closed` under `shot=1`, the doors set before the walker is placed and both before the first frame drawn: red with the set-up moved after the placement, after the first frame, marked at load but done after the first frame, or done after the first render in the same callback, which the probe of `7b7fe94`, reading the doors' state at the callback's end, passed.
- The slowest frame of each swing under 16.7 ms of work: the walked cycles red at 147.8 ms with 12 ms planted in each swing check while walking; red with 40 µs of work planted for each object drawn on a swing's frames: 30.3 ms facing in, which the gate of `d4d716d`, facing out only, passed at 11.5 ms.
- The locked click now the browser's own lock, taken by a click of the view (work unit 14): with the click while locked using no door (`src/main.ts`), the entrance test red, the wait for the closing swing timing out.
- Weston's swing, whose leaves cast a shadow, its slowest frame under 16.7 ms of work (work unit 18): with 40 µs of work planted for each draw call on the frames that redraw the shadows (`src/viewer/viewer.ts` `render`), red at 41.0 ms opening, while the entrance's test, whose swings redraw none, stayed green (8.2 ms at most).

Work unit 2's follow-up (reviews 28 on) moved this file's walks up to the doors onto fixed places set by `spawn=x,y,z,tx,ty,tz` (2026-10-30). Each proof above was planted again on that work's tree and undone, the tests named running unthrottled:

- The `shot=1` test: with the set-up moved after the placement, red, "the page marks the door set-up, then the walk placement". With the set-up and its mark moved after the first frame, with the mark at load and the set-up after the first frame, and with the set-up right after the first render in the first frame's callback, each red, "doors=closed: the first frame drew the doors as at ready": four doors drawn by the timeline's closed leaves where ready drew the stand-ins.
- 12 ms planted in each swing check while the walker moves (`src/walk/door-world.ts` `advance`): the walked cycles red at 155.1 ms; the swings standing, which the plant leaves alone, at 10.0 and 11.3 ms.
- 40 µs planted for each draw call on a swing's frames (`src/main.ts`, after the render): the first swing facing in red at 41.8 ms.
- The locked click using no door: the entrance test red, the wait for the closing swing timing out.
- New with the places: the walking eye 3 cm high (`src/walk/walker.ts` `eye`): every test of this file and `tests/e2e/door-look.spec.ts` that stands at a place red at the place's check (`tests/e2e/route-places.ts` `standAt`), 3.0 cm off; the `shot=1` test, which places none, green. `door-look.spec`'s own proof is in its header.

### `src/build/window-parts.test.ts`

- Every role of a door, each leaf apart among them, placed with the rest: red with a leaf left out of the closed leaves.

### `src/walk/door-world.test.ts`

- A closing door held by a walker between its leaves, turned back open on the side it stands: review 15, F43, red at `7b054d7`: held at ±66.4°, "opening", into the walker.
- The leaves against the walker, through stalled frames of 0.25 s and 2 s: red with only each step's end pose tried, with no hold, with the leaves out of the walls, and with the swing moved once a frame: held at 90° after the stalls against 66.4°.

### `src/walk/door-settle.test.ts`

- A door's step completing with the walker in its doorway opens the door away at once, the walker's feet on the floor and no leaf in it: red with no release after the check: shut on it; and with the leaves in the static world: moved 25 cm by `settle`. Gone with the build replay (work unit 26).
- A door shut in the orbit view onto the place the walker left opens away from it at once when walk mode is entered again there, its feet on the floor and no leaf in it: red with no release after walk mode's check of its place: shut on it, 0° (work unit 26, 2026-11-11). A walker set down by a jamb, and in a locked door's doorway, stays on the floor pushed out of the leaves: red with the leaves in the static world: lifted 0.184 m by `settle`, in both cases (2026-11-11). Where the leaves come into a walker by a jamb, no pose clear, the door opens away a quarter turn and the walker is pushed out: red with such a door left shut (`clear ?? 0` in `DoorWorld.release`): 0°; and a locked door's leaves pushed out of a walker in them: red with `release` passing over locked doors: the leaves 0.35 m inside the body (review 0, F1, 2026-11-11).

### `src/viewer/doors.test.ts`

- The timeline's meshes byte for byte a timeline's without the door layer, the layer hiding by layer masks only: red when it hides by `visible`.
- A door's piece that the step's resting pieces leave out, a locked door's included, refused naming the door and the piece: red with the silent skip of `0defda0` (review 17, F47).

### `src/viewer/pick.test.ts` and `src/walk/look.test.ts`

- A tagged glass piece found when accepted and stopping the ray when not, as a glazed door out of reach does: red at `a9f6f5a`, which passed a glass door out of reach; in the look target, the glass door red at `a9f6f5a` too.

### `src/viewer/mixed-pointers.test.ts`

Mixed pointer input before the orbit view's camera input is arbitrated (work unit 10, for work unit 2's F39: OrbitControls keeps a finger's position but not a mouse's or a pen's, and takes every pointer it hears for its own).

- Mixed sequences on the real rig, with the click and without: red with the rig, the zoom and the click of `8a6a0c2` as they were, in all ten rows: eight threw inside OrbitControls (`Cannot read properties of undefined (reading 'x')`), the pen's hover left the camera 6.07 m off, and the pinch a mouse joined ended 6 cm off.
- The rig refusing an OrbitControls already connected: red with that check left out ("expected [Function] to throw an error").

### `src/viewer/pointer-arbiter.test.ts`

- The camera freed only once every consumer has heard each holder's end: red with it freed at the first consumer that hears an end.

### `src/viewer/click-random.test.ts`

- Mixed pointer types (work unit 10): with the rig, the zoom and the click of `8a6a0c2`, every run red, since the test hears the zoom through the filter that `8a6a0c2`'s zoom does not take, and the controls through listener fields that the test's mock wraps only after the constructor, given the canvas by `8a6a0c2`'s rig, has connected them. With that mock made to disconnect, wrap and connect again (the zoom left unheard), 237 of the 400 seeds threw inside OrbitControls, with the click and without.
- Why these sequences passed at `8a6a0c2`: their generator was written around F39 when review 11 deferred it, so that nothing pressed while a mouse or a pen was down, no finger ended while one was, and no middle button pressed while a finger was. That test, with only those rules lifted, threw in 284 of its 400 seeds at `8a6a0c2`.
- A sub-slop press released while walking: red with the click of `8a6a0c2` alone in 3 seeds (32, 130 and 139), each dropping its held move as a click's.
- With the arbiter freeing the camera at the first consumer that hears an end, and the rig's relay of cancels left out: 110 of the 800 runs red, 12 of them throwing inside OrbitControls; with the work's freeing rule, the same 110 red and none throwing.
- Review 11's files of `42722e9` on the mixed sequences: its click as it was, red in 19 seeds (a click from a press another pointer was down during, a finger whose capture was lost among them, F37, or whose buttons changed, F38, and held moves dropped at a release); its zoom, its listeners put through the arbiter's filter, red in 268 of the 800 runs (ends heard on the canvas only, F37); the rig's relay of cancels left out, red in 110 (F37).
- Before work unit 10, on the sequences of `4e16588`, written around F39: red with the gate, zoom and rig of `42722e9` in 308 of the 400 seeds; with each alone, its gate 44 (seed 29, a click from a press whose buttons changed, F38; seed 76, a mouse click while a finger whose capture was lost was down, F37), its zoom 250 (seed 34, a zoom on one finger's move, a finger released over another element left behind; seed 45, a zoom on a left drag, a cancelled middle drag left behind), its rig 145 (seed 1, the controls never hearing a finger's cancel over another element; 61 seeds then threw in the controls).

### `tests/e2e/mixed-pointers.spec.ts`

- In a worktree at `8a6a0c2` with only the spec added: three uncaught exceptions from OrbitControls, as the finger landed during the mouse drag and as it lifted, and as the finger lifted while the mouse was down.

### `src/model/lib/dome.test.ts`

- The Great Hall pendentives' seams, read at every detail: red with the spandrels on their old points, apart from the curved faces', with 48, 96 and 160 edges borne by an odd number of faces.
- `barrelVault` refusing coffers whose openings' or floors' corners would stand out of the chords of its outer face's facets above them: red with the refusal off, with one share for every corner, or with the openings unread.
- `barrelVault` refusing ribs that leave a coffer less than 1 mm of floor across or along, naming a rib that passes and, where the shell is too thin, a thickness enough for any rib up to it (work unit 9, answering work unit 7's F39; `docs/work/9_barrel-rib-refusal/`). A floor is its cell inset 0.8 ribs from each side, so where 1.6 ribs reach the cell's width on the inner face or its length, its sides cross: F39's vault, span 4 m, ten coffers across and ribs of 0.5 m, built at `8a6a0c2` with all 20 floor faces facing away from the axis. A floor short of crossing can still be lost, since `MeshBuilder.polygon` leaves out a face under 5e-13 m² and Float32 positions can close one under a micrometre, so 1 mm is asked (work unit 9's F0).
  - The gate, two tests. The first reads the floors' width or length off the built faces of two vaults that build, ribs 0.05 and 0.1 m, on semicircles of 2 m radius whose floors close across (ten cells, 0.6283 m wide on the inner face) or along (ten cells, 0.3 m long), and on a segmental vault of rise 1 m, 2.5 m in radius about an axis 1.5 m below its springing. It finds the rib at which that line gives 1 mm of floor: 0.3920737, 0.1868750 and 0.2891548 m. With a rib 0.1 mm short of it every floor must build facing the axis, 1 to 1.2 mm across or along; 0.1 mm past it the vault must be refused, naming a rib whose floors build so. The second pins, as worked by hand, the rib and thickness named for three shells that some rib up to the one named would leave too thin: 0.1868 and 0.0594 m, 0.1957 and 0.0564 m, and 1.874 and 0.06 m. It builds every rib up to each, 5 mm apart, in the shell named. It holds the rib refusal before the thickness refusal, N8's whole message, Codex's floor 1.6e-14 m long, a defaulted rib, cells under 1 mm one way or both, a need and a room of 2097152 m for the rounding's arithmetic only, and a rise whose radius overflows, with coffers and without.
  - Bounds. The fixtures stand 0.1 mm of rib either side of the least floor, so `<` and `≤` are not told apart there; the sweep reads ribs 5 mm apart, and review 1's F9 argument covers those between. Review 3 left four bounds unrepaired, far from any vault the model builds (F24 to F27). The radius check lets a radius of 0 through, as for a span and rise of 5e-324 m. It calls an overflow on the way to a radius that is a number, at spans over about 1.34e154 m, a radius too large. It stops float64 overflow, not positions past Float32's 3.4e38 m. The depth named can be refused again at radii over about 1e5 m, where numbers lie farther apart than its margin. Fewer coffers can be offered where even the least count leaves the cells 1 mm or less.
  - Red (2026-10-29), each mutation made on the work's `dome.ts` after review 2's repairs and undone, the file restored byte for byte. Both tests go red with the refusal deleted ("width, rise 2: expected '' to match /^barrelVault: coffers\.rib …/"); with floors allowed down to none (`FLOOR_LEAST` 0), F39's own bound; at 1.5 ribs, Codex's sliver building; at 1.7 ribs, the named 0.1868 m refused in turn; with the cell's chord for its width ("at most 0.3904 m"); with half the span for the radius in the cell's width (0.3709 m for 0.4636 m); and with only `buildVault`'s floors inset 1.7 half-ribs, all 40 floor faces of a named vault facing away, the thickness test reading 424 lines through pockets. One test goes red with π for the arc in the cell's width, the segmental vault 0.1 mm past building; with the radius left unchecked, the overflowing vault refused for its thickness; with no thickness named with the rib; with the shell read at the rib named alone, review 0's repair, the third shell told "at most 1.874 m." alone; with the thickness's rounding unstepped ("2097152.0000"); with the depth's unstepped, its own depth named; with fewer coffers along offered at one, and across at two; with the two sides joined by " and "; and with the shell read before the rib ("barrelVault: thickness first"). With the work's `dome.ts` the file's 10 tests pass.

### `tests/e2e/mouse-look.spec.ts` and `src/walk/walk-lock.test.ts`

Mouse-look and Esc (work unit 14, 2026-10-29): each mutation made on the work and undone, the file restored byte for byte (`mutate.py` in the session's scratchpad, not kept).

- Entering no longer asks for the lock (`askLock` left out of `enter`): `walk-lock.test.ts`'s first test red ("entered in a gesture, the last press a mouse's (none yet: the keyboard): expected +0 to be 1"); `mouse-look.spec`'s first and third tests red, the waits for the lock after the Walk toggle (line 81) and after F (line 124) timing out.
- The lock asked for after a finger's or a pen's press (`lastPress` unread): the first unit test red ("entered after a touch press: expected 2 to be 1"); the touch test red ("requests for the lock after a tap": 1).
- The lock asked for with no gesture (the activation flag unread): the first unit test red ("entered with no gesture, as at load with walk=1: expected 2 to be 1").
- Esc no longer read while walking (the old keyboard): `mouse-look.spec`'s first and third tests red, the wait for the orbit view after Esc timing out with the pointer locked (lines 94 and 126; headless Chrome hands Esc to the page and keeps the lock).
- The lock lost while walking leaving nothing (the old `pointerlockchange` handler's exit gone): the third unit test red ("walk mode after the lock was lost: expected true to be false"); `mouse-look.spec`'s third test red after `document.exitPointerLock()` (line 139), its first test green.
- The page's own release taken for a loss (`releasing` unread): the fourth unit test red ("entered again before the browser told the release: still walking: expected false to be true").
- A lock that comes once walk mode was left kept: the fourth unit test red ("a late lock freed: expected +0 to be 1").
- The old drag rule, no drag while the pointer is locked: the second unit test red, a finger's 60 px drag taken as the locked mouse's 999 px movement ("expected -1.2987 to be close to -0.078").
- The old hint rules, a look and the lock ending the hint: the fifth unit test red ("the hint once walking, the pointer locked: expected false to be true").
- An open menu not taking Esc (`menus.ts` without its `preventDefault`): `mouse-look.spec`'s third test red ("the menu closed, still walking": "orbit").
- A free move with no button held turning the view (planted): `mouse-look.spec`'s second test red ("a free move with no button held").
- Review 0's repairs (work unit 14), each made on the repaired work and undone:
  - A finger's press under the mouse's lock asking for pointer capture (F0): `walk-lock.test.ts`'s second test red ("captures asked for under the lock…: expected 1 to be +0"); the touch test red in Chrome itself ("uncaught exception: Failed to execute 'setPointerCapture' on 'Element': InvalidStateError").
  - A drag under the lock turned by its clientX travel, which Chrome freezes at the lock's place for every pointer: the second unit test red ("a finger dragged 60 px…: expected +0 to be close to -0.078"); the touch test red ("a finger dragged 80 px to the right with the mouse locked": 0).
  - A drag's end heard on the canvas alone: the second unit test red ("the next pen drag, 20 px: expected +0").
  - A key not counted as the entering input (F1): the first unit test red ("entered by a key after a finger's press: expected 2 to be 3").
  - No lock asked again when walk mode is entered before the page's own release is told (F2): the fourth unit test red ("and the lock asked for again (F2): expected 1 to be 2").
  - Leaving with the last frame's target, no fresh find, or the fresh find with no null told after it (F3): the fifth unit test red either way ("turned to nothing, then left: no card kept (F3): expected '11013' to be null").
  - A held Esc's repeats dismissing the card (F4): `labels.spec`'s locked test red at both sizes ("the card kept in the orbit view": null).
  - A menu left open when F locks the pointer (F6): `mouse-look.spec`'s first test red ("the menu once the pointer locks": visible).
  - The locked card's place (F7), with a 400 px tall hint planted: `labels.spec`'s locked test red at 390×844 ("art-card clips its content"); at 1280×720, where the card grows instead of scrolling and stays clear, green.
- Review 1's repairs (work unit 14), each made on the repaired work and undone:
  - Menus closed on every frame the pointer is locked, as round 0's repair did (F12): `mouse-look.spec`'s first test red ("the menu the keyboard opened, five frames on": hidden).
  - A drag under the lock that the lock leaves mid-way, taken from the lock's place (F14): `walk-lock.test.ts`'s drag test red ("30 px under the lock and 20 px after it: expected 0.195 to be close to -0.065").
  - A held key's repeat counted as the keyboard (F15): the first unit test red ("entered by a tap with a key held: expected 4 to be 3").
  - The locked card planted 40 px in from the left while its hint shows (F18): `labels.spec`'s locked test red at both sizes ("the locked card at the bottom left": 40; at 390×844 "art-card inside the viewport").

### `tests/e2e/walk.spec.ts`

- The Walk toggle's view once the pointer locks (work unit 2's follow-up, reviews 28 and 29, F84 and F94; 2026-11-04). One pixel of turn was planted where the page hears the lock taken (`src/walk/walk-mode.ts`, the `pointerlockchange` listener), made once the walker is placed. `enter` asks for the lock before the frame that places the walker, so a turn made at a lock that comes first is undone by the placement: planted at once, the yaw went red in two runs and the pitch stayed green in one. Each placed plant was run twice and undone:
  - Yaw: the toggle test red ("the pointer locked: on the plaza spawn’s line, looking as the spawn does": the look's X 0.00129 for 0), and `tests/e2e/door-look.spec.ts`'s middle-door test red at its own check of the lock ("the pointer locked by a click that turned nothing": 0.00129 for under 1e-6).
  - Pitch: the toggle test red at the look's Y, 0.13789 for 0.13917, its X still 0, so the check's first form, of X alone, would pass.
  - Both tests green with the plant undone.

### `tests/e2e/labels.spec.ts` and `src/viewer/art-label.test.ts`

- The card left behind on leaving walk mode, the old `frame` (work unit 14): `art-label.test.ts`'s keep test red ("left looking at it: the orbit view keeps its card: expected null to be '11013'"); `labels.spec`'s locked test red at both sizes ("the card kept in the orbit view": null).
- A preset's dismissal not dropping the card leaving would keep: the keep test red ("a preset chosen while walking: none: expected '11013' to be null").

### `tests/e2e/cursor.spec.ts`

- The browser back on the desktop (work unit 20, 2026-11-04, on the change's own tree before its commit): `tests/e2e/global-setup.ts` made to start no server, with a `return undefined;` before its first line, so the workers launched Chrome on the desktop as before. The spec went red ("while the e2e browser held a pointer lock the system cursor was confined to 17,68,847,473 of the screen 0,0,2560,1440", at 150% display scale), and a cursor watch outside the browser saw the clip change twice and the cursor jump twice, to (445, 305) on the lock and to (18, 65) on the unlock. With the setup restored the spec passed in 4.4 s and the watch saw no change.

### `scripts/window-station.test.ts`

- The browser server hearing its input's end only once the browser is up, review 0's F2 (work unit 20, review 1, F7, on the change's own tree before its commit): `tests/e2e/browser-server.ts`'s three input listeners moved below `chromium.launchServer`. "ends at once when its input ends while the browser starts" went red ("expected +0 to be 1": the server closed the browser it had finished starting, where it must exit before the browser is up), and green with the listeners restored.

### `src/model/reach.test.ts`, the fit-out pieces of the collection

- A fit-out part with a floor no visitor stands on (work unit 29, 2026-11-11, on the change's own tree, made and undone): the Temple of Dendur's part in `src/model/collection/fit-out.ts` given a floor 3 m under its dais. "reaches every artwork near enough to look at it" and the test that counts the five parts went red, each naming "fit-out: 547802 (the Temple of Dendur) at (133.47, -85.02) on Y 2.86: nearest place 0.31 m away at (133.24, 6.01, -84.81)", the fill running to its end in 39 s. The other gates of the fit-out pieces keep their red proofs in their headers: `src/model/collection/fit-out.test.ts`, `fit-out-labels.test.ts`, `scripts/met-catalogue-fit-out.test.ts` and `tests/e2e/labels-landmarks.ts`.

### The timing budgets: `npm run budgets` and `npm run verify` (work unit 30)

Each timing budget was proved both ways on 2026-11-11, on the work's tree at `f2e576d` with defects planted in the working tree: with the switch off, no budget failed a test, each printed as not asserted, and `npm run verify` was green in set 1 and red in sets 2 and 3 on `mouse-look.spec.ts:173` alone, a functional check (the finding below); with it on (`MET_BUDGETS=1`), `npm run budgets` failed and named the budget. Each run went through the gate lock; the plants were then undone with `git checkout --` and the planted test deleted, and `git status` was clean. A test stops at its first failing assertion, so the defects were planted in three sets, each failing a different budget first in the tests that hold one. The machine was busy with other sessions throughout.

- Set 1, a slow build, a slow collision build, a slow GPU-synced render and a slow unit test: 3.5 s of work in the page's build of the terrain step (`src/model/site/terrain.ts`, in the page only), 2.5 s in the page's first BVH build after ready, the collision's when walk mode is entered then (`src/walk/bvh-cache.ts`), 20 ms more in each of the benchmark's 30 renders (`src/viewer/viewer.ts` `benchmark`), and a unit test that waits 11 s of its 60 s (`scripts/budget-plant.test.ts`).
  - `npm run verify`, the switch off: green, 804 unit tests, typecheck, lint, build and 93 e2e tests, in 1158 s. It printed "test headroom (scripts/test-headroom.ts): 1 of 804 tests take over a sixth of their timeout, not asserted since MET_BUDGETS is not 1 (npm run budgets asserts it)", naming the plant at 11018 ms; "the build, from navigation to ready: over its budget, not asserted …: ready 5343 ms after navigation … Expected: < 4000"; "the collision’s build: over its budget, not asserted … Received: 2583.6", against 2000; "a GPU-synced render through the open doorway: over its budget, not asserted … Received: 33.48"; and "a walking frame’s GPU-synced render: over its budget, not asserted" at all nine of its calls, 25.25 to 34.49 ms.
  - `npm run budgets`, the switch on: red, exit 1 after 389 s. The unit run: "test headroom (scripts/test-headroom.ts): 2 of 804 tests fail the run", the plant at 11052 ms and, from the machine's load, `src/model/closure.test.ts`'s fold test at 14388 ms. The e2e run, 6 failed and 1 passed: `doors.spec.ts:376`, the render through the open doorway, 34.36 ms against 16.7; `layout.spec.ts:220`, ready 5396 ms against 4000; `walk.spec.ts:317`, the collision 2608 ms against 2000; and `helpers.ts:266`, a walking frame's GPU-synced render, for `labels.spec` (31.00 ms) and `routes.spec` at R3's and R4's ends (29.66 and 29.20 ms). Weston's test, which reads no GPU-synced render, passed.
- Set 2, a frame made slow outside the page's own work: a `requestAnimationFrame` callback beside the page's own that takes 20 ms at every frame (`src/viewer/viewer.ts`, the constructor). It leaves the page's work a frame (`walk.frameMs`) and the benchmark's synchronous renders as they were, so it breaks the walking frame's interval first, and a swing's slowest frame, which times every callback.
  - `npm run verify`, the switch off: every budget printed and not asserted: "the slowest frame of a door’s swing: over its budget, not asserted …" at all eight swings, 20.1 to 21.1 ms; the walk through the cycles, 22.2 ms; "a walking frame’s median interval: over its budget, not asserted …" at all nine calls, 25 to 33.2 ms against 18.37; and, from the machine's load, the render through the open doorway at 18.02 ms and three unit tests' headroom, 10.8 to 15.8 s. But the run was red, 92 e2e tests passed and 1 failed, in 1115 s: `mouse-look.spec.ts:173`, "a tap on the Walk toggle under the lock", "orbit" where "walk" was expected, a functional check (see the finding after the sets).
  - `npm run budgets`, the switch on: red, exit 1 after 108 s. The unit run passed, 803 tests. The e2e run, 6 failed and 1 passed: `doors.spec.ts:232`, the slowest frame of a door's swing, 20.10 ms against 16.7, in both door tests; and `helpers.ts:267`, a walking frame's median interval, 25 ms against 18.37 for `labels.spec` and at R3's and R4's ends, and 29.1 ms for `walk.spec`. The build's test, which times no frame, passed.
- Set 3, a walking frame made slow: 20 ms more in each update of the walker while a movement key is held (`src/walk/walker.ts` `update`, in the page only, on one line, as a plant of six lines took the file to 501 and `src/repo-conventions.test.ts` failed the first try). It leaves standing frames as they were, so it breaks a walking frame's median work first, and the walk through the door cycles but not the swings, which are timed standing.
  - `npm run verify`, the switch off: "the slowest walking frame through two door cycles: over its budget, not asserted …" at 29.6 ms; and at all nine of the walking frame's calls "a walking frame’s median work: over its budget, not asserted …", 21.7 to 26.1 ms, and its median interval, 20.9 to 25 ms. Red only on `mouse-look.spec.ts:173` again, 92 e2e tests passed and 1 failed, in 597 s (see the finding).
  - `npm run budgets`, the switch on: red, exit 1 after 90 s. The unit run passed, 803 tests. The e2e run, 5 failed and 2 passed: `doors.spec.ts:389`, the slowest walking frame through two door cycles, 34.8 ms against 16.7; and `helpers.ts:265`, a walking frame's median work, 22.3 ms for `labels.spec`, 21.8 and 21.7 ms at R3's and R4's ends and 24 ms for `walk.spec`. Weston's test and the build's, which walk no frame, passed.

So with the switch on, each of the nine assertions in source failed its test at its own line in one of the three sets, and the headroom failed the unit run in set 1; with it off, each was printed over its budget and none failed a test.

Two functional checks failed on the way, neither a budget. `mouse-look.spec.ts:173`, "a tap on the Walk toggle walks with no request for the lock, and a finger’s drag turns the view the way it moves", failed at "a tap on the Walk toggle under the lock" in the full runs of sets 2 and 3: a finger's tap on the toggle while the mouse held the pointer lock left walk mode, where it must click nothing (the traces show the lock held and the view turned by the finger, then the orbit view and no lock after the tap). Run alone through the gate lock, with set 2's plant it failed 5 runs of 5 and without it passed 5 of 5; the whole spec with set 3's plant, which reaches no frame of that test, passed 3 runs of 3, and without it 3 of 3, the CPU at 81 to 99%. So it fails where every frame is slow, and now and then in a full run on a loaded machine. It stays as it is: `docs/work/27_improvement-list/plan.md`, item 6, takes it, the touch unit deciding what a finger's tap on the toggle under the mouse's lock should do.

`scripts/window-station.test.ts` failed under load in three ways: in set 1's `npm run budgets`, the machine at 100% CPU with 137 node processes, "ends at once when its input ends while the browser starts, and its folder is removed (review 1, F7)" missed its own 20 s wait for the launcher ("expected 'deadline' to be 1"); "closes the browser and ends with 0 when its input ends after its endpoint" failed once in a plain `npm test` of this work, after 13.4 s (its message not kept), and once, by the artworks worker's word, with status 1; and once that test took 10.3 s, over its headroom alone. Their two scenarios, run apart from the test (`tmp/u30-ws-diag.ts`, ignored), passed 3 runs of 3 at the machine's own load (74% CPU), the launcher ending about 1.2 s after its start. Beside 28 busy threads (100% CPU), 3 runs: input ended while the browser started, the launcher ended 40 to 53 s on, with status 1 as it must, past the old 20 s wait; input ended once the endpoint came (31 to 39 s on), the launcher ended 11 to 25 s later, with status 1 twice and 0 once, and nothing on standard error, so the server's own 10 s bound on the browser's close ran out (`tests/e2e/browser-server.ts` `CLOSE_MS`), not a crash; and once the launcher could not remove its temporary folder in its 10 s of tries (`scripts/window-station.ps1`). The test's own wait was the race, so it now waits up to 120 s, a bound on a hang, its three window-station tests given 180 s, and asserts all it did. The server's and the launcher's 10 s bounds are left as they are, reported to work unit 30's coordinator: each bounds a hang by design, the e2e teardown ignoring the status and removing the folder itself, but a machine loaded that far outlasts them, so the status 0 and the folder's removal can still fail there.

Review 0's repairs (2026-11-11), each planted on the repaired tree and undone:

- F1, a budget's reading asserted in either mode: with `walk.noteFrame` never called (`src/main.ts`) and `bvhMs` published as null (`src/walk/walk-mode.ts`), `npm run verify` with the switch off was red, 4 e2e tests failed and 89 passed, in 578 s: `labels.spec`'s walking test and both route budget tests at "a walking frame’s median work: measured, a finite number read from the page, not NaN", and `walk.spec`'s budget test at "the collision’s build: measured, a finite number read from the page, not NaN" (`helpers.ts:249`, the reading's check before the switch).
- F9, the entry of `npm run budgets`: with the guard given no script (`process.argv.slice(0, 1)`), as a guard on `import.meta.main` under Node 24.0 or 24.1 would find none, `scripts/budgets.test.ts`'s run of the real script went red, "expected +0 to be 2": the script ran nothing and exited 0.
- F7, a budget held in a test without the tag `@budget`: with the tag taken off the 4 s test (`tests/e2e/layout.spec.ts`), the test went red with the switch off and with it on alike, at `helpers.ts:255`: "The budget "the build, from navigation to ready" is held in "the whole sequence builds within the 4 s budget, from navigation to ready", which is not tagged @budget, so npm run budgets would never assert it: give the test { tag: '@budget' }."; and `--list --grep @budget`, what `npm run budgets` runs, listed 6 tests in 4 files, the 4 s test not among them.
- F10, the walking sampler bound in time: with a `requestAnimationFrame` callback beside the page's own taking 45 ms at every frame (`src/viewer/viewer.ts`), the `@budget` tests with the switch off, 6 with the 4 s test untagged by F7's plant, passed in 2.3 min, printing "walking frames sampled in 1.5 s: over its budget, not asserted …" at all nine of the walking frame's calls, 30 to 32 frames against 120 (the cap and its count were taken out again after review 1, F12; this stands as the record of that repair), beside the median interval at 46 to 50 ms, a swing's slowest frame at 45 ms and the walk through the cycles at 46.2 ms; with it on, all 6 red, `labels.spec`, both route tests and `walk.spec` at `helpers.ts:275`, the frames sampled (31 and 32 against 120), and both door tests at `doors.spec.ts:235`, a swing's slowest frame, 45 ms. That plant left more than 20 callbacks timed over each swing and more than 120 frames through the cycles, the eye moving and over 3 m walked, so those floors did not fail there.
- F3, a swing's floor of frames: with a swing planted to last 0.02 s (`src/viewer/door-swing.ts` `SWING_SECONDS`), Weston's door's budget test with the switch off passed, printing "frames timed over a door’s swing: over its budget, not asserted …" at its four swings, 9 to 12 against more than 20; with it on, red at `doors.spec.ts:234`, 9 frames. The floors through the door cycles, frames, moving share and metres, have no plant of their own: the walk at 20 frames a second kept them, and a shorter swing breaks the cycles' waits for a door under way before them; they stand behind the same `budgetCheck` as the rest.

### `tests/e2e/intro.spec.ts`, the title block (work unit 31, landing 1)

Each defect was planted on the landing's own tree before its commit, the spec run through the gate lock on its tests that hold the defect's rule, and undone (the planted files checked against copies taken before, byte for byte); with each undone, all 19 of the spec's tests pass.

- The block shown on a load with `view=` (`greet` in `src/main.ts` without `namedView`): "names a place" red at both sizes, "view=aerial-ne: the block": visible for hidden.
- The block taking pointer input (`pointer-events: none` taken off `.met-intro`): the mouse drag that starts on it red at both sizes and the finger's by touch, "metres the drag moved the camera": 0 for more than 1.
- The user-move hook not dismissing it (`ui.leaveIntro()` taken out of `rig.onUserMove`): the same three red, "the block after the drag": false for true, and "the block after the finger’s drag".
- No Esc listener (`src/ui/ui.ts`): "Esc dismisses it" red at both sizes, "the block after Esc": false.
- A preset, a floor and the Walk toggle not dismissing it (each `intro.leave()` taken out of its wrapper in `createUi`, one at a time): each test red at both sizes, "the block after the preset", "after the floor" and "after the Walk toggle": false.
- The block as wide as the canvas (`width: calc(100vw - 24px)`): "shows on a plain load" red at both sizes, "a plain load: controls intro lies over": `view-menu-button`.
- The fade under `shot=1` (the `[data-still]` rule taken out): "is drawn still" red at both sizes, "shot=1: no fade": `met-intro-in` at opacity 0.300383 for `none` at 1.
- The name over the walk status line (its yielding rule taken out): the Walk toggle's test red at both sizes, "walking: the name while the status line shows": a box at (12, 12), 150 by 25.5 px, for none.
- The block under the open View panel (its stepping-aside rule taken out): "steps aside" red at both sizes, "the block under the open panel": visible for hidden.
- The name at the top right (`right: 12px` for `left: 12px`): "Esc dismisses it" red at both sizes, "after Esc: controls page-name lies over": `view-menu-button`.
- The name at the bottom left (20 px off the bottom and the left): the touch test red only where walking by touch puts the arrows there, after its orbit view's check of the name passed, "walking by touch, the hint gone: controls page-name lies over": `touch-left`, `touch-back`, `touch-right`.

### The opening view: `src/viewer/presets.test.ts`, `tests/e2e/camera.spec.ts` and `tests/e2e/menus.spec.ts` (work unit 31, landing 1)

Each made on the landing's own tree and undone: the unit test's before the commits of the preset and the opening view (`09e137d`, `9f40ca9`), the e2e plants after them, with the title block's change still uncommitted in the tree, run through the gate lock.

- The front's share at the two shapes (`presets.test.ts`, "the opening view"): with `DEFAULT_PRESET` still `aerial-ne`, red, "the share of the width the front spans at 1280 by 720": 0.0546 for at least 0.8; with the wide framing's margin 1.1, 0.7229; with the tall framing turned to the wide one's direction, "the share of the height the front fills at 390 by 844": 0.2609 for at least a third.
- A box preset's framings and blend (`presets.test.ts`): with a switch from the tall framing to the wide one at aspect 1, red, "the largest move of the camera in one step of the blend": 46.75 m for under 1; with the wide framing alone at every shape, "entrance at 0.462: along its framing's direction": cos 0.8200 for 1.
- No refit of a box preset after a resize (`refit` in `src/main.ts` skipping `box` presets): `camera.spec`'s opening view test red, "metres from the opening view framed again for 390x844": 66.48 for under 0.001.
- A box preset framed for a square canvas (`presetPose` in `src/main.ts` passing aspect 1 for a `box` preset): `menus.spec`'s every-preset test red, "entrance: camera 47.94, 7.10, 59.05 looking at 0, 14.15, 1.70, 27.9702 m from the preset framed at the canvas's shape".

### The sight distance (work unit 35): `src/build/sight.test.ts`, `src/viewer/sight-view.test.ts`, `src/viewer/sight-pick.test.ts`, `src/viewer/sight-walk.test.ts`, `src/viewer/sight-cost.test.ts` and `src/model/sight.test.ts`

Each fault was planted on the landing's own tree, the named test run and the fault undone, the planted file checked by its hash against a copy taken before. A fault in a file the page served at the time was planted while holding the gate lock, so that no other gated run could load it. With all undone, the six files' 36 tests pass.

`src/build/sight.test.ts`, faults in `src/build/sight.ts`:

- A flag that is no distance refused by the reader: red with `sightOf` taking a wrong flag for none, "sightOf 0: expected [Function] to throw an error", and with a text that reads as a number taken, "the text "60": expected [Function] to throw".
- A distance that is not a finite number above zero refused by the setter: red with zero taken, "seenWithin 0: expected [Function] to throw", and with an infinite one taken, "seenWithin Infinity".
- Nothing written for a refused value: red with the setter writing before it checks, "nothing written for 0: expected { sight: +0 } to deeply equal {}".
- The material's other flags kept: red with the setter replacing them, "expected { sight: 60 } to deeply equal { solid: false, …(2) }".

`src/viewer/sight-view.test.ts`, faults in `src/viewer/sight-view.ts`:

- A mesh hidden beyond its sight distance: red with the filter never hiding, in six tests, "from a walking eye far from everything: expected [] to deeply equal [ Array(5) ]".
- Every mesh drawn in the orbit view: red with the filter hiding there as for an eye, "in the orbit view from the start: expected [ Array(5) ] to deeply equal []", and with the orbit view leaving the masks as they stand, in three tests.
- A mesh at its sight distance exactly drawn: red with the distance to be under it, "at the rider's sight distance exactly".
- The distance measured to the bounds, zero inside them: red with it measured to the box's middle (the hand's eye "in the middle of the court", the 400 random eyes and both frame tests) and with the farthest axis alone taken for it ("oblique to the rider, 20.30 m from its box", and the random eyes).
- Whether a mask changed: red with yes always and with no always, in the orbit view's test, the random eyes', "says whether a mask changed" and the frame's.
- No other mesh's mask owned: red with every mesh taken, flag or none, in eight tests, "owns no other mesh's mask" among them.
- Nothing else of the timeline written: red with the filter hiding by `visible` as well, "timeline state, in the middle of the court: expected 'court#0: count/visible 1/false vs 1/t…' to be null", and by the instance count as well, "…0/true vs 1/tr…".
- The number hidden: red with the shown counted, "expected +0 to be 5".
- Each guard: red with it switched off, its own test failing with "expected [Function] to throw an error": the material solid for the walker, the one that casts shadows, the landscape one, the door leaf's, and the mesh without bounds. With an artwork's tag taken for a door's, the test of a material the filter takes throws the door's message.
- The frame's rule: red with the camera filtered while walk mode prepares, "while walk mode prepares: expected { changed: true, hidden: [ …(4) ] } to deeply equal { changed: false, hidden: [] }"; with every mesh shown while it prepares, "while walk mode prepares again: expected { changed: true, hidden: [] }"; with the masks left alone in the orbit view, "back in the orbit view: expected { changed: false, hidden: [ …(4) ] }"; and with the orbit camera filtered as a walker's eye, "the orbit view: expected { changed: true, hidden: [ …(4) ] }".

`src/viewer/sight-pick.test.ts`, faults in the modules that read the camera's layers:

- A hidden mesh not the zoom's surface, the click's answer or the look target: red with the picker's check of the camera's layers taken out (`src/viewer/pick.ts`), "expected { zoom: '5.000 m', click: '7', …(1) } to deeply equal { zoom: '8.000 m', click: '8', …(1) }", and the card's test with it, "a click on it meets the artwork behind: expected null to be '8'".
- A hidden piece not drawn for its card: red with the layers' check taken out of `drawnPiece` (`src/viewer/art-label.ts`), "hidden: no piece of artwork 7 is drawn: expected [ true, '7' ] to deeply equal [ false, null ]".
- The face a cut leaves on a hidden mesh on no layer the camera draws: red with the cap pass no longer giving its stand-in the source's mask (`src/viewer/cap-pass.ts`), "hidden: expected { 'cap:room#0': true, …(1) } to deeply equal { 'cap:room#0': false, …(1) }".
- The filter itself: red with it never hiding, in the picker's test and the card's, as they stood before the cap pass's was added.

`src/viewer/sight-walk.test.ts`:

- The filter called after walk mode's frame and the camera's update: red, both tests, with the test's own frame calling it before walk mode's, "the first walking frame, from the eye over the place: expected { changed: false, … } to deeply equal { changed: true, … }".
- The masks standing while walk mode prepares: red with `frame` filtering by the camera then, "walk mode prepares: expected { changed: true, …(2) } to deeply equal { changed: false, …(2) }".
- Every mesh drawn in the orbit view: red with the filter hiding there, "the orbit view, 470 m off: expected { changed: true, …(2) } to deeply equal { changed: false, …(2) }", and with `frame` leaving the masks alone there, "back in the orbit view, the camera at the eye: expected { changed: false, …(2) }".
- The filter itself: red, both tests, with it never hiding.
- The order of the page's own frame, read from `src/main.ts`: red with the filter's call moved before walk mode's frame, before the rig's update, after the card's check and after the render, each "the calls in the order the page’s frame writes them"; and with the call taken out, and with its answer no longer drawing the frame, each naming the call the page's frame writes nowhere ("expected [ Array(1) ] to deeply equal []").

`src/viewer/sight-cost.test.ts`, faults in `drawnCost`:

- A mesh out of sight not counted: red with it counted, in three tests, "in the middle of the court: expected { sight: { meshes: 5, …(1) }, …(1) } to deeply equal { sight: { meshes: 2, …(1) }, …(1) }".
- Those with a sight distance apart from the rest: red with them counted among the rest, in three tests, "expected { sight: { meshes: +0, …(1) }, …(1) } to deeply equal { sight: { meshes: 2, …(1) }, …(1) }".
- Triangles counted as the timeline counts them: red with positions counted where there is an index, and with one instance counted a mesh, each in the hand-worked test and at the 400 eyes, and in `src/model/sight.test.ts`, whose rest no longer adds up to the timeline's ("333251 triangles without a sight distance of 2560545" with one instance a mesh).
- No mask read: red with the reading going by the masks as they stand and not by the eye, "expected { meshes: 5, triangles: 108 } to deeply equal { meshes: +0, triangles: +0 }".
- Every step read: red with the first step alone read, in the hand-worked test and at the 400 eyes, and in the model's, "5 meshes without a sight distance of 887".

`src/model/sight.test.ts`. A material of the model was given the flag in the test's own set-up, before the timeline is built, so that no file the page serves changed; the two guards' proofs gave it in `src/model/palette.ts`:

- The number of materials stated: red with the building's water seen within 40 m, "expected [ '"water"' ] to have a length of +0 but got 1", the rest no longer every mesh, "882 meshes without a sight distance of 887".
- Nothing drawn from the plaza spawn: red, that test alone, with the limestone made passable and shadowless and seen within 30 m and one material stated, "expected { meshes: 38, triangles: 213502 } to deeply equal { meshes: +0, triangles: +0 }".
- Under 300,000 triangles from every place: red with that limestone seen within 10 km, all 376 places listed, the plaza's reading "{ meshes: 157, triangles: 662226 }".
- While any material carries one, some place draws a mesh of it: red with the water seen within 1 mm and one material stated, "places that draw a mesh with a sight distance: none: expected false to be true".
- The page's guards over the model: red with the palette's bronze given a sight distance of 60 m, `Material "bronze" carries a sight distance (userData.sight, 60 m; step "hunt-windows", mesh hunt-windows#3) and is solid for the walker`; and with the palette's water given one, which the site's copy keeps, `Material "siteWater" carries a sight distance (… step "plaza-fountain-water", mesh plaza-fountain-water#0) and is landscape`. The reading refuses what the filter refuses, so the plaza's test and the cap's fail with the same message.
- The places read: red with no export of the routes' module taken for a route, "expected [] to deeply equal ArrayContaining{…}"; with only each route's start read, "to have a length of 18 but got 9"; with no gallery visit read, "expected 0 to be greater than or equal to 100"; and with the plaza's spawn left out, "expected 2 to be greater than or equal to 3", the plaza's own test failing too, "expected undefined to deeply equal { meshes: +0, triangles: +0 }".

### The detail layer (work unit 35, Approach 4b): `src/build/forms.test.ts`, `src/build/detail.test.ts`, `src/viewer/detail-near.test.ts`, `src/viewer/detail-builds.test.ts`, `src/viewer/detail-layer.test.ts`, `src/viewer/detail-walk.test.ts` and the count in `src/build/sequence.test.ts`

Each fault was planted on the landing's own tree by a script, its text replaced where it occurs once, the named test file run and the fault undone, the planted file checked by its hash against its bytes before. Every planted file is served by the page or is a test, so the whole run held the gate lock. All 75 faults were red. Two were green on the first run, a moved cut that did not have the layer choose again and a failed form warned of at every answer, and the layer's test was made to catch both before they were recorded here (`ef8fe90`). With all undone, the seven files' 66 tests pass.

`src/build/forms.test.ts`, faults in `src/build/forms.ts`:

- The same bytes on the page's thread, through the worker's path and under Node: red with a build that depends on the builds before it (the sun's byte one higher after the first), "Node's bytes: expected { …(3) } to deeply equal { …(3) }", and with the digest reading half of each array, the same.
- The key: red with the keys not sorted, "expected '{"kind":"vessel","w":1,"h":2,"part":{…' to be '{"h":2,"kind":"vessel","part":{"a":nu…'".
- The sun's byte from the box's diagonal: red with the height alone, "vertex 0: expected [ 140, +0, 67 ] to deeply equal [ 140, +0, 86 ]".
- A record that is not plain data refused: red with a number that is not finite taken, in "refuses what is not a record, naming what is wrong", no message given, ".toMatch() expects to receive a string, but got object".
- A kind not registered refused by its message: red with the check taken out, "but got 'builder is not a function'", the worker's path answering with that too.
- A builder's bad output refused: red with an index past its vertices taken, "expected [Function] to throw an error".
- A failed build answered with its message, not thrown: red with `formJob` throwing, "Error: the profile does not close".
- Buffers a builder shares copied apart, so each can be handed over: red with none copied, "DataCloneError: Transfer list contains duplicate ArrayBuffer".

`src/build/detail.test.ts`, faults in `src/build/detail.ts`, `src/build/kit.ts`, `src/build/timeline.ts` and `src/walk/bvh-cache.ts`:

- The slots: red with them numbered from 0, and with slots given only to the meshes with a declared piece, each in "numbers the objects as declared, … and gives every mesh of a folding material its slots"; the second also lets a door of a folding material through.
- The build again byte for byte, slots included: red with slots that differ from build to build, "gallery#0: fold slot bytes differ at …".
- The stand-in: red with its source's uuid not kept, in "gives a stand-in its source's buffers, groups, draw range, bounds, user data, name and uuid, and the BVH cache its source's BVH", and with the BVH cache taking the stand-in for its source, "expected MeshBVH{ _roots: [  ], …(3) } to be MeshBVH{ _roots: [  ], …(3) }".
- The declaration copied: red with the builder's own object kept, "expected { kind: 'vessel', seed: 6, …(3) } to deeply equal { kind: 'vessel', seed: 4, …(3) }".
- The fold after the material's own changes: red with it before them, a material whose own changes take a place away no longer refused, "expected [Function] to throw an error"; with the program key without the material's own, "expected 'detail-fold' to be 'own|detail-fold'", two materials' keys then equal; and with a shader that lacks a place not refused.
- Each refusal, red with it switched off, in its own test: a door's piece, the timeline's refusal of a door drawn with a folding material answering instead ("but got 'Step "bad": door "north" is drawn wit…'"); landscape; a reach past the sight distance; a matrix with no place, for a shear, a mirror and a lost axis ("but got 'Timeline: object 0 of step "bad" lost…'"); and a door drawn with a folding material, "expected [Function] to throw an error".
- The place: red with three.js's `extractBasis` reading it, which gives a lost axis the identity's, "expected [ null, null, Matrix4{ …(1) } ] to deeply equal [ null, null, null ]", and with a mirror given a place.

`src/viewer/detail-near.test.ts`, faults in `src/viewer/detail-near.ts`:

- The distance to the box, zero inside it: red with it measured to the box's middle, "expected 3.5 to be 3".
- The hold: red with none, "expected [] to deeply equal [ 1 ]", and at the random rounds, "round 4: object 9 would fit".
- The keep: red with none, "expected [ 1, 2, +0, 3 ] to deeply equal [ +0, 1, 2, 3 ]"; ties by index: red with them reversed.
- The budget's run: red with an object that does not fit skipped instead of ending the run, "expected [ +0, 1, 3 ] to deeply equal [ +0, 1 ]", and with the calls not counted.
- The cut: red with an object whose top meets the cut left out, "expected [ +0 ] to deeply equal [ +0, 2 ]", and with one the cut passes through drawn in detail and clipped, as the plan first had it, "expected [ +0, 1, 2 ] to deeply equal [ +0, 2 ]", and at the random rounds.
- Ahead: red with a drawn object built ahead, "round 1: ahead 0: expected false to be true", and with twice the lead, "expected [ 1, +0, 2 ] to deeply equal [ 1, +0 ]".

`src/viewer/detail-builds.test.ts`, faults in `src/viewer/detail-builds.ts`, `src/viewer/detail-worker.ts` and `src/build/forms.ts`:

- No worker before the first ask: red with one started with the pool, "expected [ 1, +0 ] to deeply equal [ +0, +0 ]".
- Two workers, one job each: red with every job sent to the first, "expected [ 1, 1 ] to deeply equal [ 2, 2 ]", and with a third worker, "expected [ 3, 3 ]".
- The latest list: red with the new list added to the old, "expected [ [ 1 ], [ 3 ] ] to deeply equal [ [ 1 ], [ 4 ] ]", and with a key being built sent again.
- A broken worker: red with the forms waiting left unanswered, and with those being built left unanswered, "expected [ [ …(2) ] ] to deeply equal [ [ …(2) ], [ …(2) ], [ …(2) ] ]".
- The form's buffers handed over: red with the worker copying them, "expected [ 3, '7d7b3a8e', +0 ] to deeply equal [ 3, '7d7b3a8e', 5 ]".
- A form busy until it is taken (2026-12-19): red with `busy` counting the workers' jobs alone, "one form come and two building: expected 2 to be 3". In that gap, between a worker's answer and the layer's next frame, `tests/e2e/detail.spec.ts` read 22973's mid form, built ahead, as neither building nor kept ("expected [ true, 3 ] to deeply equal [ true, 4 ]"), once in the verify of 8270e09.
- No package in the worker: red with `import 'three'` in the worker, and in `src/build/forms.ts`, which it loads, "expected [ Array(1) ] to deeply equal []".

`src/viewer/detail-layer.test.ts`, faults in `src/viewer/detail-layer.ts` and `src/viewer/detail-material.ts`:

- Two forms a frame, all at once when still: red with every form in at once, "expected [ +0, 1, 4 ] to deeply equal [ +0, 1 ]", and with two a frame when still.
- The state marking the objects drawn and no other: red with a byte left at 255 when its object leaves, and with a wanted object marked before its form is drawn, which would fold its cheap form with nothing in its place, "the fold's state against the meshes drawn: expected [ +0, 1, 4 ] to deeply equal []".
- The timeline as built: red with the cheap instance moved away by its matrix, "room#1: instance matrix bytes differ …".
- Settled: red with it taken while the near set is out of date, "expected true to be false", and with a failed form not taken, "expected [ [], false, 3 ] to deeply equal [ [], true, 3 ]".
- The cut: red with it not given to the near set, and with a moved cut not having the layer choose again, "expected false to be true".
- Shadows: red with a form casting one, and with the sunward shift taken out of the material.
- The cache: red with a drawn form evicted, "expected [ [ +0 ], +0 ] to deeply equal [ [ +0 ], 1 ]"; with the most recently wanted evicted first, "the second form is kept: not built again: expected 4 to be 3"; with no eviction, "expected [ '3', '50202' ] to deeply equal [ '2', '33468' ]"; and with a form built for each object, not each record.
- The guards: red with an unregistered kind and an object over the budget not refused at load, and with a form over its declared triangles drawn, "expected [ [ +0 ], true, +0 ] to deeply equal [ [], true, 1 ]"; a failed form warned of at every answer, red by the pool that answers it twice; a failed form asked for again, "expected [ [ …(5) ], 1 ] to deeply equal [ …(2) ]".

`src/viewer/detail-walk.test.ts`, faults in `src/main.ts`, the layer and the test's own frame:

- The order of the page's own frame, read from `src/main.ts`: red with the layer's call before the sight filter's, after the card's check and before walk mode's frame, each "the calls in the order the page's frame writes them"; and with readiness not waiting for the layer, with its answer no longer drawing the frame and with its material not given the cut, each naming the call the page writes nowhere, "expected [ Array(1) ] to deeply equal []".
- The vessel drawn from the first frame within its reach: red with the test's own frame calling the layer before walk mode's.
- Not ready until the form is drawn: red with the layer settled at once.

`src/build/sequence.test.ts`, the model's count of objects with a detailed form: red with one stated, "expected [] to have a length of 1 but got +0", and with a step of the model, planted in the test, declaring one, "expected [ Array(1) ] to have a length of +0 but got 1".

### The detail layer's patterns (work unit 35, the armours): `src/build/forms.test.ts`, `src/viewer/detail-layer.test.ts` and `src/model/collection/armour/ornament.test.ts`

Planted as the detail layer's were, by a script (the armour studio's `tools/plant.mjs`) that replaces the fault's text where it occurs once, runs the named test file, undoes the fault and checks the file's bytes against its hash before, the whole run holding the gate lock. All 18 faults were red.

`src/build/forms.test.ts`, faults in `src/build/forms.ts`:

- A patterned kind's form without its pattern refused: red with the check taken out, "expected [Function] to throw an error"; a plain kind's form with one, the same; a pattern of the wrong length, the same; a value that is not finite, the same.
- A pattern that does not own its whole buffer copied apart: red with it passed as given, "expected 6576 to be 6544".
- The pattern read into the digest, the bytes and the buffers handed over: red with it left out of the arrays, "the pattern is read into the digest: expected 'b377fbde' not to be 'b377fbde'".
- The builder's declaration read: red with it taken as false, the banded vessel refused, three tests failing.

`src/viewer/detail-layer.test.ts`, faults in `src/viewer/detail-material.ts` and `src/viewer/detail-layer.ts`:

- A standard shader without a place to add to refused: red with the check never firing, "expected [Function] to throw an error".
- The patterned material drawn from both sides: red with its side left as the plain one's, "expected [ +0, +0 ] to deeply equal [ 2, +0 ]"; its program key its own: red with the plain key, "expected [ Array(2) ] to deeply equal [ 'met-detail-form-patterned', …(1) ]".
- The bands added after the colour: red with that place left out, "expected 'varying vec2 vDetailFinish;\nuniform …' to contain '#include <color_fragment>\n\nfloat et…'"; the tile given to the shader: red with the uniform left out, "Error: The patterned material has no tile."
- The tile and patterned material made only over a patterned kind: red with them always made, "no patterned kind: no patterned material and no tile: expected MeshStandardMaterial{ …(84) } to be null", and with them never made, "Error: The layer over a banded vessel made no patterned material."
- A patterned form's geometry with its pattern: red with the attribute left out, "TypeError: Cannot read properties of undefined (reading 'itemSize')"; drawn with the patterned material: red with the plain one, "expected MeshStandardMaterial{ …(84) } to be MeshStandardMaterial{ …(84) }".
- A form with a pattern and no patterned material not drawn: red with the check taken out, "expected [ +0, 1 ] to deeply equal [ +0 ]".

`src/model/collection/armour/ornament.test.ts`, a fault in `src/model/collection/armour/ornament.ts`:

- The tile's bytes held by their SHA-256: red with the bitten ground's value 0.35 for 0.34, "expected '4465434bf60dd0c7375b16ebfc4649f8c5e04…' to be '7578214758cbbe952b3b3245c55549b4d4d05…'".

### The armour kit (work unit 35, the armours): `src/model/collection/armour/vec.test.ts`, `mesh.test.ts`, `kit.test.ts` and `ornament.test.ts`

Planted as the patterns' were, by the armour studio's `tools/plant.mjs` holding the gate lock, which now also takes the title of the test that must fail, so a fault counts as red only when that test is the one it turns. All 22 faults were red. Two checks first stayed green, and were mended before this record: the limbs' rings, which counted the triangles a level cut crossed (a cannon of seven flat sides still gave 14) and read the cloth sleeve under the upper cannon, and the mesh builder's fallback normal, which no case reached.

`vec.test.ts`, faults in `vec.ts` (each against three.js, exactly):

- `lerp` worked as `x(1 − a) + v·a`: red, "case 0: lerp: expected [ -5.431915344361775, …(2) ] to deeply equal [ -5.431915344361775, …(2) ]" (the last bits differ).
- The normal matrix not transposed: red, "case 0: normal matrix"; the determinant's sign turned: red, "case 0: determinant: expected [ 2.797403592845291 ] to deeply equal [ -7.6169192332386535 ]".
- A box that keeps its first depth: red, "point 3"; a colour read with gamma 2.2: red, "#29b894: expected [ 0.030457082834284863, …(2) ] to deeply equal [ 0.02217388478862708, …(2) ]".

`mesh.test.ts`, faults in `mesh.ts` (each against src/model/lib/builder.ts and organic.ts):

- A grid's quads split along the other diagonal: red, "case 0"; a mirroring move that keeps its winding: red, "case 1".
- A point whose faces have no area given +Y rather than the nearest quad's normal: red, "case 5" (an open sheet pinched to a point).
- A tube's rings set afresh at each point, so they twist: red, "case 0"; an appended builder's triangles not moved on: red, "case 0: the triangles: expected [ +0, 1, 2, +0, 7, 1, … ] to deeply equal [ +0, 1, 2, 3, 10, 4, … ]".

`kit.test.ts`, faults in `form.ts`, `figure.ts`, `rig.ts`, `standing.ts`, `helmet.ts` and `loft.ts`:

- The form's colour rounded down: red, "Node’s bytes: expected '05f89010' to be '3775938e'"; a builder whose second build differs: red, "through the worker’s path: expected '2cbc4a46' to be '3775938e'".
- A kit whose first build alone differs (`standingArmour` moving one vertex by 1 µm on its first call), as a fresh worker's would: red, "the first build, the kit fresh: expected '10c2ca47' to be '3775938e'"; the same fault passed the test before it read the first build (review 1 of work unit 35, finding 3).
- The far form different on each build: red; the far form carrying a pattern: red, "the far form draws its bands in its colour: expected Float32Array[ … ] to be undefined".
- A part under another name ('fauld lames'): red, the parts list; the right knee 3 cm forward of the left's mirror: red, "the cuisses: … -0.024: expected 0.023791591025229597 to be less than or equal to 0.02".
- The figure 8% too tall: red, "the figure: expected [ …(13) ] to deeply equal []"; the helmet's skull 10% wider: red, "the helmet: expected [ '1.62 m: 0.1218 against 0.1130' ] to deeply equal []".
- A plate of 14 columns drawn with 7 and not refined, still called smooth: red, "left upper cannon: 14 joints, 52.9°, 51.1°, 50.1°, 52.3°, 52.3°, 50.1°, 51.1° over 30°".
- Plates refined only past 60°: red, the gauntlets at 38 turns over 25° where 7 are declared; no plate surface marked smooth: red, "neighbouring triangles of plate surfaces: expected 1319 to be greater than 27183".

`ornament.test.ts`, a fault in `roles.ts`:

- The far vine band's tone 0.6 where the tile's mean is 0.632: red, "expected { …(3) } to deeply equal { …(3) }".

### The first armour in the model (work unit 35, 22973): `src/model/collection/armour/proxy.test.ts`, the picker's and the cap pass's undrawn materials, the layer's materials under the cut, its drawn cost and `tests/e2e/detail.spec.ts`

Planted by the armour studio's `tools/plant.mjs` as the kit's were, each fault counted red only when the test it names fails. All 8 unit faults were red, and the browser test's one.

- `src/viewer/pick.ts` meeting a material three.js does not draw: red in `src/viewer/pick.test.ts`, "the zoom heads for the first surface drawn: expected 2.999999951571226 to be close to 4".
- `src/viewer/section-cut.ts` capping such a material: red in `src/viewer/section-cut.test.ts`, "expected true to be false".
- The armour's proxy left out of its pieces (`src/model/collection/place.ts`): red in `proxy.test.ts`, all 16 walks passing into the plan box and the walk reading no proxy, 2 tests failing; the proxy half as wide: red, its plan box not the far form's; the far form solid for the walk: red, "expected [ MeshStandardMaterial{ …(84) }, …(5) ] to not include MeshStandardMaterial{ …(84) }".
- The page giving the cut the layer's plain material alone (`src/main.ts`): red in `src/viewer/detail-walk.test.ts`; the layer naming only that material (`src/viewer/detail-layer.ts` `materials`): red in `src/viewer/detail-layer.test.ts`.
- The armour's reach 4 m for 8 (`src/model/collection/armour/far.ts`): red in `src/model/sight.test.ts`, "expected [] to deeply equal [ Array(1) ]", gallery 375 no longer drawing it.
- `tests/e2e/detail.spec.ts`, with the armour declaring 50,000 triangles for its form's 54,366: red, the layer refusing the form, `drawn` 0 and `failed` 1 for 1 and 0.

### The horse body (work unit 35, the sculpture kit): `src/model/collection/sculpture/horse/horse.test.ts` and `src/model/collection/sculpture/vec.test.ts`

The class readings of Approach 2 for a horse (four legs, a barrel, a neck and a head, and front and side outlines that differ), run by a throwaway test on six meshes in the Freyberg armour's pose (the 22874 pose), each read by the test's own readings; every one red, the readings that failed named:

- The parade's generic rider it replaces (`src/model/mmw/armor-figures.ts` `mountedArmour`, its horse, caparison and armour merged): red on the legs ("the legs' cut at 23% meets 0.64..0.76 by 0.16..0.28; …; -1.07..1.07 by -0.46..0.46; …", the caparison's skirt round them), the neck (its cut meets the rider's body behind the barrel's middle) and the outlines ("differ at 12 of 19 levels, not four in five").
- The left legs' triangles below 30% of the height taken out: red at all three leg cuts, each meeting two legs.
- The legs squashed onto the vertical through the plan's origin below 30%: red at all three leg cuts, each meeting one cluster.
- A solid of revolution's outlines, every vertex's z set to its x: red on the barrel ("-0.95..0.81 by -0.95..0.81"), the legs and the outlines ("differ at 0 of 19 levels").
- The neck's triangles over 55% of the height and behind x 0.85 taken out: red, "the cut over the back at two thirds meets nothing".
- The head lowered 1 m: red on the head ("the cut across 10 cm behind the foremost point meets -0.28..-0.03 by 0.64..1.05, not one head over 60% of the height"), the barrel and the outlines.

`vec.test.ts`, `linearOfHex`'s exponent 2.4 made 2.2: red, "#0b0b0b: expected [ 0.00538120059038303, …(2) ] to deeply equal [ 0.0033465357620980074, …(2) ]"; green again with it back.

### A record that gives no gallery (work unit 35, 22874): `scripts/met-catalogue-fit-out.test.ts` and `scripts/met-catalogue.test.ts`

The catalogue script's gallery and element rules (docs/research/collection.md, Galleries and Measurements), on 22874's committed record (`scripts/fixtures/met-api/object-22874.json`). Each mutation was made, run and undone by the studio's `tmp/armour-dev/red-rule.py` (2026-12-17), and counted red only when a named test failed:

- A record that gives no gallery taken with no override (`checkGallery` returning on `""`): red in the 22874 test, "expected [Function] to throw an error".
- An override that is not one of its space's galleries taken for such a record (`pickedGallery` not reading the space's): red in the same test, the same message.
- Any override taken for a record whose own gallery is neither its space's nor its pick's: red in the 22874 test and in `met-catalogue.test.ts`'s "rejects a record whose gallery is not its space’s, unless the pick overrides it to that gallery".
- The entry keeping the record's empty gallery for its pick's (`metadataOf`): red, "expected [ '', 'pick', …(3) ] to deeply equal [ '371', 'pick', …(3) ]".
- The entry naming an element whose axes its pick all replaces (`sizeOf` without its rule for `"none"`): red in the 22874 test, its element one of the record's parts.
- The kept run not comparing a gallery its pick gave with the pick (`staleBy`): red in "keeps no placeholder its pick would no longer give", "a gallery a pick gave, dropped since: expected +0 to be 1", the stale placeholder kept and written.
- The kept run not checking a gallery its pick gave against its space's galleries (`staleBy` without its clause for it; review 2 of work unit 35, F2, made and undone by hand): red in the same test, "a gallery a pick gave, its space’s galleries changed since: expected +0 to be 1", the entry kept that a whole run refuses.

### The second armour in the model (work unit 35, 22874): `src/model/collection/armour/proxy.test.ts` and its card

Each fault made by hand and undone, counted red only when the test it names fails.

- The armour's proxy left out of the parade's step (`src/model/mmw/armor-court.ts` `buildParade`): red in `proxy.test.ts` for armour 22874, all 16 walks reaching its plan box ("bearing 0 (0.0°) from (69.39, -79.11): the body's axis came 0.000 m from the plan box", and 15 more) and the parade's walk reading no proxy, 2 tests failing; 22973's 2 still green.

Its card, as a fit-out piece (`src/model/collection/fit-out.test.ts`, `fit-out-labels.test.ts`, `catalogue.test.ts` and `src/model/reach.test.ts`), each fault made, run and undone by the studio's `tmp/armour-dev/red-card.py`:

- The armour added through the plain kit, untagged: red in `fit-out.test.ts` ("tags in each part’s step the pieces that are the object’s" and "gives every artwork tag of the whole sequence a catalogue entry"), in `fit-out-labels.test.ts` (the look target and the click's answer) and in `reach.test.ts`, "Step "armor-court-parade" tags no piece as artwork 22874 (the armour for man and horse 22874)."
- Its entry's mark taken off, its gallery still 371: green at first, a gap; closed by `catalogue.test.ts`'s rule that a pick giving one of its space's own galleries has its entry marked, then red, "its pick gives the gallery 371 of its space's 371, and its entry is not marked as the pick's".
- Its entry with the record's empty gallery, unmarked: red in `catalogue.test.ts` ("names a gallery of its space, or the one its pick overrides to": "22874: expected false to be true") and in `fit-out-labels.test.ts`'s cards, "Gallery " for "Gallery 371".
- Its view's feet raised to the platform's top, beside the platform: red in `fit-out-labels.test.ts`, the walker set down there falling to the paving.

### The detail layer's programs, linked before a form is drawn (work unit 35): `tests/e2e/detail.spec.ts`, `src/viewer/detail-layer.test.ts` and `src/viewer/detail-walk.test.ts`

The browser's cold walk up to 22874 counts the page's `linkProgram` calls by a wrapper the test puts in before the page loads. Before the fix it held that the first near draw links its program, and that frame took 183.4 ms and 166.7 ms in two cold runs against a median of 8.3 ms. With the fix it asserts that the frame links none.

- `src/main.ts` without the layer's `compile` (the page as before the fix): red in `detail.spec.ts`, "the frames of the walk that link a program: not frame 159, the first to draw 22874", received `[159]` (and `[168]` in a run against the first, build-time version); and red in `detail-walk.test.ts`, the page's boot writing the layer's call nowhere.

Each fault in `src/viewer/detail-layer.ts` made, run and undone by the studio's `tmp/armour-dev/red-programs.py`, each red in `detail-layer.test.ts`:

- Forms let in before the programs are linked: "expected true to be false", a frame drawing them.
- The programs linked as the layer is made, before any form is asked for: the compile asked once from 100 m off, `[1, [], true]` for `[0, [], true]`.
- The programs linked again at every frame with a form: asked twice, `[false, [], false, 2]`.
- The stand-in drawn with the layer's own material, not a new one made as it is: "expected MeshStandardMaterial{…} not to be MeshStandardMaterial{…}".
- The patterned stand-in's geometry without the pattern: "detail-form-patterned: expected [ 'color 3 true Uint8Array', …(3) ] to deeply equal [ 'color 3 true Uint8Array', …(4) ]".
- The stand-ins' materials not ended with the layer: "expected [] to have a length of 4 but got +0".
- No handling of a compile that fails: no warning, `[]` for the one expected, and the forms never let in.
- No handling of a compile that throws at once, the call outside the `try` (review 2 of work unit 35, F1; made and undone by hand): "throws at once: expected [Function] to not throw an error but 'Error: the context was lost' was thrown", the throw leaving the frame, which on the page is `src/main.ts`'s frame loop.

### The detailed forms' bytes in Chrome (work unit 35, review 2, F0): `tests/e2e/detail.spec.ts`, with `src/model/collection/armour/digests-testing.ts`

Review 2 found the armours' digests to be Node's alone: built in headless Chrome, 22874 was `1cf40360` against Node's `f1cde594`, and 22973 `97407664` against `575b834c`, the same counts, with 96 and 39 cells split along the other diagonal and the normals beside them, since Chrome's V8 rounds `Math.sin` and its kin otherwise than Node's in the last place. With the cells' diagonals and the wraps' tests made on float32 positions, the browser check found 22973 equal and 22874 still apart, `718ca210` against `ac110bf9`: 38 normal components of the girth, the peytral and the crupper, 4e-17 to 5e-15 from 0 in one engine and 0 or another such value in the other, which a float32 keeps near 0. With a normal's components stored to 2^-24, both are equal: `77fbaf73` and `fb525e0f` on the page's thread and in the worker.

Each rounding undone by the studio's `tmp/armour-dev/red-f0.sh` (2026-12-17), Node's digests and far forms' SHA-256 pinned for that state so that every Node test of the two armours passes, 6 of 6, then the browser check run and the files put back:

- The armour kit's cell diagonal chosen on float64 corners (`sculpt.ts` without `stored.ts`'s `storedDistanceSq`): red, Chrome `7adcec61` and `fe34bce1` against Node's `c8860c04` and `b1ac8dba`, both armours.
- The sculpture kit's working positions kept in float64 (`out.ts` `Out.vertex` without `Math.fround`), so a wrap's dropped triangles and diagonals are tested on them: red, 22874 `85e1ee2d` against `4318f8b1`; 22973, which no wrap builds, equal.
- The normals stored as a float32 rounds them, not to 2^-24 (`Sculpt.finish` without `storedNormal`): red, 22874 `718ca210` against `ac110bf9`; 22973 equal.
- A component that rounds to 0 from below stored as −0 (`storedNormal` returning `q`): red, 22874 `b26c7d8f` against `e89b5f0f`, where one engine's −4e-17 is the other's +4e-17; 22973 equal.

### The dev server's own Vite cache: `scripts/met-port.test.ts` and `tests/e2e/network.spec.ts`

The defect (2026-12-17, never on main): two `npm run verify` runs of one tree failed at the same three `parts.html` tests, about five minutes in, with `504 (Outdated Optimize Dep)` for `three_examples_jsm_controls_OrbitControls__js.js`. A studio's capture tool, started in the checkout with a Vite config of its own (`configFile: false`) and no `cacheDir`, used Vite's default `node_modules/.vite`, the folder the e2e dev server used too, and replaced it whole with its own two dependencies; the parts page's, which the e2e server had not yet served, were gone when a test first asked. Since then `vite.config.ts` gives the server on each port a cache of its own (`metCacheDir`, `node_modules/.vite-met/<port>`).

- The fault on the real dev server, by a script outside the tree (the repo's server started with the repo's config, `index.html` and its modules asked for, a second Vite server with other dependencies started in the checkout and closed, then `parts.html` and its modules asked for). Before the change, both servers named `node_modules/.vite` as their cache, the second rewrote it, and two of the parts page's answers were `504`: `three_examples_jsm_controls_OrbitControls__js.js` and `three_examples_jsm_environments_RoomEnvironment__js.js`. After it, the repo's server named `node_modules/.vite-met/5346` and every answer was 200.
- `scripts/met-port.test.ts`, the folder as Vite resolves the repo's config: red with the `cacheDir` line taken out of `vite.config.ts`, for both ports tried (the resolved folder is `node_modules\.vite`); red for port 5399 alone with one fixed folder for every port (`metCacheDir(import.meta.dirname, 5310)`).
- `scripts/met-port.test.ts`, the helper: red with the port's folder put inside Vite's shared one (`node_modules/.vite/<port>`), and with one folder returned for every port, "expected 1 to be 5".
- `tests/e2e/network.spec.ts`, the running server: red at all three pages with the `cacheDir` line taken out, "optimized dependencies from another folder than /node_modules/.vite-met/5346/deps/", the list naming `/node_modules/.vite/deps/three.js` and the rest; green again with the line back, the file checked by hash.

### The mid forms (work unit 35, Landing 1, design A): `src/viewer/detail-near.test.ts`, `src/model/sight.test.ts`, `src/viewer/detail-tiers.test.ts`, `src/build/detail.test.ts` and `tests/e2e/detail.spec.ts`

Each fault planted by the armour studio's `tools/plant.mjs`, or `tools/plant-e2e.mjs` for the spec (run with `--grep` and the title of the test that must fail), through the gate lock (2026-12-18): the text replaced where it occurs once, the named test run, the file put back and its bytes checked against their hash. 33 of 33 red, each in the test named for it.

`src/viewer/detail-near.test.ts`, faults in `src/viewer/detail-near.ts`:

- A near step that does not fit ends the run: red in "stops every later near step", "expected [ [ +0, 'near' ], [ 1, 'mid' ] ] to deeply equal [ [ +0, 'near' ], [ 1, 'mid' ], …(3) ]".
- Near steps go on after one that does not fit: red in "stops every later near step", "expected [ [ +0, 'near' ], [ 1, 'mid' ], …(2) ] to deeply equal [ [ +0, 'near' ], [ 1, 'mid' ], …(3) ]".
- A first step that does not fit is passed over, not the end: red in "longest run", "expected [ +0, 1, 3 ] to deeply equal [ +0, 1 ]".
- The calls not counted: red in "longest run", "expected [ +0, 1, 2, 3, 4, 5, 6, 7, 8, 9, …(2) ] to deeply equal [ +0, 1, 2, 3, 4, 5, 6, 7 ]".
- A near step past the budget: red in "stops every later near step", "expected [ [ +0, 'near' ], [ 1, 'near' ] ] to deeply equal [ [ +0, 'near' ], [ 1, 'mid' ], …(3) ]".
- No hold of the detailed form: red in "each held while drawn so", "expected [ [ +0, 'mid' ] ] to deeply equal [ [ +0, 'near' ] ]".
- A mid form drawn holds the detailed reach: red in "each held while drawn so", "expected [ [ +0, 'near' ] ] to deeply equal [ [ +0, 'mid' ] ]".
- Near by the detailed form's reach: red in "draws an object with a mid form in it within its reach", "expected [ [], +0, +0 ] to deeply equal [ [ [ +0, 'mid' ] ], 400, 1 ]".
- Ahead leaves out every form of a wanted object: red in "builds ahead each form", "expected [ [ 1, 'mid' ] ] to deeply equal [ [ +0, 'near' ], [ 1, 'mid' ] ]".
- Ahead by the outer reach: red in "builds ahead each form", "expected [ [ +0, 'near' ], [ 1, 'mid' ], …(1) ] to deeply equal [ [ +0, 'near' ], [ 1, 'mid' ] ]".

`src/model/sight.test.ts`, the court grid over the finished model, faults in `src/viewer/detail-near.ts`:

- The near step within half the reach: red in "draw in their forms by the tier rule", "expected [ …(5) ] to deeply equal []".
- Near within 0.6 of the outer reach: red in "draw in their forms by the tier rule", "expected [ …(5) ] to deeply equal []".
- Near by the detailed form's reach: red in "draw in their forms by the tier rule", "expected [ …(5) ] to deeply equal []".

`src/viewer/detail-tiers.test.ts`, faults in `src/viewer/detail-layer.ts`:

- No mid form while the detailed one builds: red in "while its detailed form is built", "expected [ [], false ] to deeply equal [ [ '1:mid' ], false ]".
- A swap with a frame of the cheap form: red in "never showing its cheap form", "expected false to be true // Object.is equality".
- No step down: red in "takes an object down to its mid form", "expected [ '0:mid', '1:mid' ] to deeply equal [ '0:mid', '1:mid', '2:mid' ]".
- The step down left to the entering loop: red in "takes an object down to its mid form", "expected [ '0:mid', '1:mid', '2' ] to deeply equal [ '0:mid', '1:mid', '2:mid' ]".
- Settled by any form: red in "while its detailed form is built", "expected [ [ '0:mid' ], true, 1 ] to deeply equal [ [ '0:mid' ], false, 1 ]".
- The mid form kept under the detailed form's key: red in "keeps the mid and detailed forms apart", "expected [ [], +0 ] to deeply equal [ [ '0', '1' ], 2 ]".
- A mid form of an unregistered kind let in: red in "refuses a mid form of a kind", "expected [Function] to throw an error".
- The mid form declared with the detailed form's triangles: red in "more triangles than declared", "expected [ [ '0:mid' ], true, +0 ] to deeply equal [ [], true, 1 ]".
- The facts count detailed forms as mid: red in "while its detailed form is built", "expected [ [ '0:mid' ], false, +0 ] to deeply equal [ [ '0:mid' ], false, 1 ]".

`src/build/detail.test.ts`, faults in `src/build/detail.ts`:

- A mid form of no shape: red in "refuses a mid form of no shape", "expected [Function] to throw error matching /piece 0 has a mid form that is a numb…/ but got 'Step "bad": piece 0 has a mid form, w…'".
- A mid form's record unchecked: red in "refuses a mid form with no kind", "expected [Function] to throw an error".
- A mid form as fine as the detailed one: red in "refuses a mid form as fine", "expected [Function] to throw an error".
- A mid form of part of a triangle: red in "refuses a mid form of part of a triangle", "expected [Function] to throw an error".
- A mid form reaching no farther: red in "refuses a mid form reaching no farther", "expected [Function] to throw an error".
- The sight by the detailed form's reach: red in "refuses a mid form past its sight", "expected [Function] to throw an error".
- The mid form not copied: red in "keeps its own copy of each declaration", "TypeError: Cannot assign to read only property '0' of object '[object Array]'".

`tests/e2e/detail.spec.ts`, faults in `src/viewer/detail-layer.ts`, `src/model/collection/armour/digests-testing.ts` and `src/model/collection/armour/far.ts`:

- A swap with a frame of the cheap form: red, "the frames from the first that draw 22874 in neither form".
- The programs linked at the second form: red, "the frames of the walk that link a program".
- 22874's mid form pinned to other bytes: red, "built on the page’s thread".
- The mid reach short of the court's preset: green at 10 m, since the preset's eye is 9.8 m from 22874's box (the map's z of -76.3 is the world's -79.4), and red at 9.5 m, the preset drawing no mid form against its pinned facts.

### Review 3 of the mid forms (work unit 35, Landing 1): `src/viewer/detail-near.test.ts`, `src/viewer/detail-tiers.test.ts`, `src/model/sight.test.ts` and `src/model/collection/armour/mounted.test.ts`

Each fault planted by the armour studio's `tools/plant.mjs` (2026-12-18), as for the mid forms above: the text replaced where it occurs once, the named test run, the file put back and its bytes checked against their hash.

F4, an object whose cheap form the cut leaves open, near under the cut through it. Before the fix, the court's grid under the Main floor's cut was red on the rule that read the box alone: "(57.15, 5.74, -85.50): 22874 mid, 29786 triangles in 1 call, and with the Main floor chosen , 0 triangles in 0 calls". After it, 9 of 9 faults red:

- The open flag ignored, the cut read by the box alone (`src/viewer/detail-near.ts`): red in `detail-near.test.ts`'s "one the cut leaves open", "expected [] to deeply equal [ [ +0, 'near' ], [ 2, 'mid' ] ]"; in `detail-tiers.test.ts`'s "unless the cut leaves its cheap form open", "expected [ false, [], true ] to deeply equal [ false, [ '0', '1:mid' ], true ]"; and in `sight.test.ts`'s "the same with the Main floor chosen", "expected [ …(5) ] to deeply equal []".
- The openness not read off the cheap form's mesh (`src/viewer/detail-layer.ts` `nearObjectOf`): red in "unless the cut leaves its cheap form open" and in "the same with the Main floor chosen", as above.
- An open object kept once its bottom meets the cut (`src/viewer/detail-near.ts`): red in "one the cut leaves open", "expected [ [ +0, 'near' ], [ 1, 'near' ], …(1) ] to deeply equal [ [ +0, 'near' ], [ 2, 'mid' ] ]", and in "unless the cut leaves its cheap form open", "expected false to be true // Object.is equality".
- Every cheap form taken as open (`src/viewer/section-cut.ts` `opensUnderCut`): red in "unless the cut leaves its cheap form open" and in `detail-layer.test.ts`'s "takes out under the cut", "expected false to be true // Object.is equality".

F0, the tier rule's guarantees in rank order and the court's precondition, 5 of 5 faults red:

- An object with no mid form skipped past the stop (`src/viewer/detail-near.ts`): red in `detail-near.test.ts`'s "keeps its guarantees in rank order", "expected [ …(2) ] to deeply equal [ [ [ +0, 'near' ], …(2) ], 9500 ]".
- Ranked by the detailed form's reach: red there, the no-mid case's order changed (and 5 more tests).
- No keep: red there, "expected [ [ 1, 'near' ], [ +0, 'mid' ] ] to deeply equal [ [ +0, 'near' ], [ 1, 'mid' ] ]".
- 22874's mid form reaching 11 m (`src/model/collection/armour/far.ts`): red in `sight.test.ts`'s "draw in their forms by the tier rule", by name before any place is read: "the court’s objects with no mid form or reaches unlike 22874’s: expected [ '22973: 3 m, mid 12' ] to deeply equal []".
- 22973 with no mid form: red there, "expected [ '22973: 3 m, mid none' ] to deeply equal []".

F1, a near step on the budget's edge, 2 of 2 faults red in `detail-near.test.ts`'s "ends exactly on the budget" (`src/viewer/detail-near.ts`):

- A near step that ends exactly on the budget refused (`>` made `>=`): "expected [ [ [ +0, 'mid' ] ], 2000 ] to deeply equal [ [ [ +0, 'near' ] ], 10000 ]".
- A near step a triangle over the budget taken: "expected [ [ [ +0, 'near' ] ], 10001 ] to deeply equal [ …(2) ]".

F2, the kept forms' users across their tiers, 4 of 4 faults red in `detail-tiers.test.ts`'s "counts the objects drawn in each kept form" (`src/viewer/detail-layer.ts`), each geometry's disposal caught by a stand-in for three.js's `dispose` that notes whether a mesh of the layer draws it then:

- A leaving object takes its user off its detailed form's key whatever form it drew (the review's L1): the detailed form disposed while drawn, "detail:0, drawn", and the first vessel's mid form never freed, "1:mid: kept 3, over the cache".
- Eviction drops forms objects are drawn in: "detail:0, drawn" and "detail:1, drawn" with a cache of a byte, "0 1: kept 0".
- A leaving object takes no user off its form: nothing ever freed, "0: kept 3, over the cache" and "none: kept 2, over the cache".
- An entering object adds no user to its form: "detail:1:mid, drawn", "detail:0, drawn" and "detail:1, drawn" disposed.

F3, an object whose detailed form failed, 4 of 4 faults red in `detail-tiers.test.ts`'s "whose detailed form failed in its mid form" (`src/viewer/detail-layer.ts`):

- No mid form in place of a failed detailed form, the object left at its cheap form: "expected false to be true // Object.is equality", the frame after the forms came changing nothing.
- The warning saying the objects keep their cheap forms: "expected [ Array(1) ] to deeply equal [ Array(1) ]", its text.
- Settled only by the form drawn: "expected [ false, [ '0:mid' ], false ] to deeply equal [ false, [ '0:mid' ], true ]".
- A failed form asked for again: "expected [ 1, 5 ] to deeply equal [ 1, 1 ]", the worker given it five times.

F5, the lance's clearance in each form by every point of the other parts' triangles (`src/model/collection/armour/shaft-testing.ts`, read today as 9.7 mm detailed, 19.9 mm mid and 17.9 mm far, each from the right sabaton), 3 of 3 faults red in `mounted.test.ts`'s "holds its lance clear":

- The reading's faces dropped, the axis through a triangle unseen: "expected [ 0.281386, 0.002 ] to deeply equal [ -0.01, 0.002 ]", the plate across the test's shaft.
- The reading's edges dropped, each piece read by its corners: "expected [ -0.01, 0.49 ] to deeply equal [ -0.01, 0.002 ]", the rail's edge 2 mm off the shaft.
- The mid and far lance's butt swollen to 45 mm by the right sabaton (`src/model/collection/armour/mounted.ts`), the detailed form as it was: "mid: -9.1 mm from the right sabaton" and "far: -11.1 mm from the right sabaton". The vertex reading it replaces read the detailed form alone and stayed green.

### The etched bands' fade (work unit 35, after Landing 1): `tests/e2e/detail.spec.ts`, `src/viewer/detail-layer.test.ts` and `src/model/collection/armour/ornament.test.ts`

At 6 m in the page 22973's bands read as dark specks: the ornament tile's mipmaps, a texel or two to a pixel, kept its strokes and ground at a pixel's scale. The patterned material now fades a band to its ornament's means as a pixel comes to span its strokes (`src/viewer/detail-pattern.ts` `BAND_FADE`, `src/model/collection/armour/roles.ts` `BAND_MEAN`).

**Proved red (2026-12-18)**, each fault planted on the finished work and undone, its bytes checked. In `tests/e2e/detail.spec.ts`'s "draws 22973's etched bands in their mean tone", 3 of 3 red, each run through the gate lock; the readings are the share of speckled pixels at 2 m, at 2.9 m on the small canvas and at 4.5 m:

- No fade, the material as it was before (`blur` held at 0): 0.127, 0.046 and 0.072, red at "at 2.9 m on the small canvas the detailed form's bands are their mean tone". The test was red so on the material before the fade.
- A fade that starts late, from 0.36 to 0.72 of a band: 0.127, 0.044 and 0.071, red at the same.
- A fade that is always whole, from 0 to 0.01: 0, 0 and 0, red at "at 2 m the ornament is drawn".

In `npm test`, 5 of 5 red:

- A wrong mean, the vine's tone 0.612 for 0.632 (`BAND_MEAN`): `ornament.test.ts`, "expected [ { tone: 0.612, …(2) }, …(3) ] to deeply equal [ { tone: 0.632, …(2) }, …(3) ]".
- The band's tone faded to its bitten share, its gilt figure faded to its tone, its bitten ground never faded, and the fade read from the screen's x alone: each red in `detail-layer.test.ts`'s "adds the pattern's look", the fragment shader not containing the line the fade's constants make.

### The etched bands' fade under polished steel's mirror, read against a supersampled reference (work unit 35, 6(b)): `tests/e2e/detail.spec.ts`

Under the steel environment (`src/viewer/steel-environment.ts`) the share of speckled pixels at 2.9 m on the small canvas rose from 0.006 to 0.041, over the check's bound of 0.03. The page drawn again four times as wide and tall and box-filtered down, with the bands held at their mean tone in both, read 0.035, and the frame 0.038: two thirds of the frame's speckles were edges a box filter keeps, the faded bands against the plain strips between them, which mirror the court's dark floor and walls, and the medial ridge's crest; 0.013 of the pixels were speckled in the frame alone. Filament's specular anti-aliasing (variance 0.15, threshold 0.2) read 0.053 in place of three.js's own raise of the roughness by the normal's change, and 0.041 on top of it, and was not taken. Past 2 m the check now bounds the share speckled in the frame and not in its reference, at most 0.03.

**Proved red (2026-12-18)**, each fault planted in `src/viewer/detail-pattern.ts` on the finished work and undone, its bytes checked, the test run alone through the gate lock; 3 of 3 red:

- No fade, `BAND_FADE` from 9 to 18 of a band, which leaves the line the reference's page is served held: 0.128 at 2 m, and 0.071 at 2.9 m and 0.104 at 4.5 m speckled in the frame alone (the frame's own share 0.093 and 0.111); red at "at 2.9 m on the small canvas the detailed form's bands are their mean tone: pixels speckled in the frame and not in its reference", received 0.0714.
- The fade's line written otherwise, `float blur =  smoothstep(`, which draws the same: red at "the patterned material's module, served to the reference's page, holding its fade's line once", received `[0]` for `[1]`.
- A fade that is always whole, from 0 to 0.01 of a band: 0.005 at 2 m, red at "at 2 m the ornament is drawn".

On the finished work: 0.116 at 2 m, and 0.016 and 0.009 speckled in the frame alone (the frame's own share 0.041 and 0.016, the reference's 0.035 and 0.010).

**The frame's own share bounded past 2 m, and the reference on the frame's path (review 4, M2 and m3), proved red (2026-12-18)**, each fault planted and undone, its bytes checked, the test run alone through the gate lock; 2 of 2 red:

- The bands' mean tone a fifth darker against the plate (`src/model/collection/armour/roles.ts` `BAND_MEAN`), the speckle that started the check, which the reference shares: 0.027 at 2.9 m and 0.021 at 4.5 m speckled in the frame alone, under the old bound, and the frame's own share 0.110 and 0.045 (the reference's 0.099 and 0.034); red at "at 2.9 m on the small canvas: the frame's own share of speckled pixels", received 0.1103 against at most 0.06. A third darker read 0.138 and 0.071 and was red at 4.5 m speckled in the frame alone, 0.031; the court's openings and vault at 1.2, its walls at 0.06, passed, at 0.041 and 0.023.
- The reference at 4.5 m four times as wide and tall again: red at "the reference's canvas, 4 times the frame's, within contact shading's limit", received 14,745,600 against at most 8,294,400.

On the finished work with review 4's fixes: 0.111 at 2 m, and 0.015 and 0.009 speckled in the frame alone (the frame's own share 0.048 and 0.015, the reference's 0.043 and 0.008).

### The armours' steel near its supersampled self on the darker steel (work unit 35, after the court-colour pass): `tests/e2e/detail-aa.spec.ts` and `src/viewer/specular-aa.test.ts`

The court-colour pass darkened the steel, #c2c5c8 to #7f7b79, and the mirrored lights fell below white, where their sparkle shows: in `npm run verify` on `d02cc77`, `detail-aa.spec.ts` read 35739's peytral 0.91% speckled at 2 and 6 m against its 4x supersampled self, over the 0.6% bound, and 0.42% at 1 m in the studio's runs. Switching each term off in turn, the reflection of the court speckled (0.07%, 0.19% and 0.14% without it), not the direct light, the gain, the shoulder or the relief. The patterned material now widens its roughness by Tokuyoshi and Kaplanyan's kernel on the shading normal in place of three.js's widening, and reads its normal at the pixel's covered part (`src/viewer/specular-aa.ts`): the peytral 0.19%, 0.39% and 0.00%, the crupper 0.07%, 0.17% and 0.34%.

**Proved red (2026-12-19)**:

- `detail-aa.spec.ts`: red on the steel without the fix, the peytral 0.91% speckled at 2 and 6 m (`d02cc77`, and again on the studio's copy of `eb31a9c`).
- `src/viewer/specular-aa.test.ts`: the call removed from `src/viewer/detail-material.ts` and restored, its bytes checked: 1 of its 3 tests red, "expected 'varying vec2 vDetailFinish;\nuniform …' to contain 'vec3 normalDx = dFdx( normal ), norma…'".

### The ornament at 2 m judged by the plate's brightness (work unit 35, after the court-colour pass): `tests/e2e/detail.spec.ts`

The court-colour pass darkened the steel, #c2c5c8 to #7f7b79, and the absolute threshold of 0.06 tied "at 2 m the ornament is drawn" to the plate's brightness: the same ornament read 0.100 on the old steel and 0.068 on the new, under its floor of 0.08, where photograph #91 at the new steel's exposure reads 0.041. At 2 m a speckle is now judged by its window's brightness, the threshold 0.06 times the window's mean over the old steel's 0.545 (`OLD_STEEL_MEAN`); the faded readings keep the absolute threshold. Read relative, those failed on the finished work, 0.055 and 0.034 speckled in the frame alone and the frame's own share 0.129 and 0.072, and as much with the fade always whole, 0.048 and 0.022, 0.121 and 0.062: they counted the court's reflections in the darker steel, not the ornament.

**Proved red (2026-12-19)**, the fault planted in `src/model/collection/armour/roles.ts` on the finished work and undone, its bytes checked, the test run alone through the gate lock:

- A fade that is always whole, the running kinds' `BAND_FADES` from 0 to 0.01 of a band: 0.011 at 2 m judged by its brightness, red at "at 2 m the ornament is drawn", received 0.0106; under the absolute threshold the same fault reads 0.005. The faded readings, by the bytes in both: 0.009 and 0.004 speckled in the frame alone, the frame's own share 0.016 and 0.014.

On the finished work: 0.183 at 2 m judged by its brightness (0.066 by the bytes), and 0.010 and 0.008 speckled in the frame alone (the frame's own share 0.017 and 0.015, the reference's 0.012 and 0.011).

### The court's back rank in polished steel (work unit 35, after the court-colour pass): `tests/e2e/court-tones.spec.ts`, `src/viewer/steel-environment.test.ts` and `tests/e2e/detail.spec.ts`

The court-colour pass gave the back rank's placeholder armours the placed armours' colour in the wing's plain metal, which mirrors the room and not the court. From the court's south end boxes on its riders' torsos read 0.093 and 0.105 of the wall's light, under the boxes on the placed armours' plates, 0.257 to 0.762, near black, and `court-tones.spec.ts` held its old box, on the lower torso, at 0.039. The back rank's steel is now polished steel, lit as the placed armours' far forms are (`src/model/mmw/materials.ts` `backRankSteel`), at their finish and #a09b99. By a mask render over each figure's steel, it read 0.15 unmirrored, 0.38 mirrored at #7f7b79 at the placed armours' finish, under their 0.42 to 0.55 by the same mask, and 0.52 at #a09b99. The boxes on its torsos read 0.512 and 0.499, within those on the placed armours' plates.

**Proved red (2026-12-19)**, the back rank's steel as it was planted in `src/model/mmw/materials.ts` (the wing's plain metal, #7f7b79 at roughness 0.28 and metalness 1, unmirrored) and undone, its bytes checked, through the gate lock:

- `court-tones.spec.ts`: red, the torsos 0.093 and 0.105 against their 0.512 and 0.499 within 15%, and under the placed armours' darkest plate, 0.257.
- `steel-environment.test.ts`: 2 of its 5 tests red, "the back rank: expected [ 'mmwSteel', false, false, 1 ] to deeply equal [ 'mmwSteel', true, true, 1 ]", and its linked shader not reading the room's irradiance and the court's radiance as the placed armours' do.

### The armours' steel environment (work unit 35, 6(b)): `src/viewer/steel-environment.test.ts`

**Proved red (2026-12-18)**, each fault planted on the finished work and undone, its bytes checked; 3 of 3 red in "is every armour the model places, in its far, mid and detailed forms, each mirroring the one environment at one strength, and nothing else of the model or the layer", each "the armour 22874: expected […] to deeply equal […]":

- The far forms' material not flagged as polished steel (`src/model/collection/armour/far.ts`).
- The patterned detail material not flagged (`src/viewer/detail-material.ts`).
- The far forms mirroring the environment at 0.35, the room's strength (`src/viewer/steel-environment.ts`).
- The plain detail material, which draws no armour, flagged as polished steel again (review 4, m1; `src/viewer/detail-material.ts`): red in the same, "the layer's polished steel is what draws the armours' forms alone: expected [ MeshStandardMaterial{ … }, …(1) ] to deeply equal [ MeshStandardMaterial{ … } ]".

**The page giving the armours the court and the room (review 4, M3): `tests/e2e/detail.spec.ts`, proved red (2026-12-18)**, each drop planted and undone, its bytes checked, the test passing as the tree is (12.1 s); 2 of 2 red in "draws 22973 in detail from 2 m before it and 22874 in its mid form, built in the worker, with 22973's card", each `window.__met.steel` reading `court: 0` and `room: 0` where 2 and 2 were expected, `reflections` still true:

- `Viewer.attach` without `mirrorSteel` (`src/viewer/viewer.ts`).
- `createEnvironment` returning `steel: null` with the room still mirrored (`src/viewer/environment.ts`).

**The steel's room read against the scene's own (review 4's repair check, its first note), proved red (2026-12-18)**: `createEnvironment` giving the steel the room at strength 1 where the scene's is 0.35 (`src/viewer/environment.ts`), planted and undone, its bytes checked, red in the same test, `window.__met.steel` reading `court: 2` and `room: 0` where 2 and 2 were expected. Before, the reading compared the steel's room with the light the page built for it, so no such fault could fail it; `src/viewer/steel-environment.test.ts` holds the rule on its own, a room or a strength the scene does not have counting as none.

**The room's light kept (review 4, M1), proved red (2026-12-18)**, each fault planted and undone, its bytes checked; 5 of 5 red:

- The far forms' material taking its diffuse light from the court (`src/model/collection/armour/far.ts` without `roomIrradiance`): red in "lights every armour the model places, in each of its forms, by the room at the room's strength, …", "the armour 22874's material "collection-armour": expected { irradiance: [ +0, 1 ], … } to deeply equal { irradiance: [ 1, +0 ], … }".
- The detail forms' material taking it from the court (`src/viewer/detail-material.ts` without `roomIrradiance`): red in the same, for "detail-form" when proved before m1; proved again after it, red for "detail-form-patterned", the one detail material that is polished steel now.
- The room's sampler given the court (`src/viewer/steel-environment.ts`): red in the same and in "mirrors the court at one strength in place of the scene's environment and is lit by the room at the room's; …".
- Every finish's reflection the court's, metal or not (`src/build/steel.ts` without the radiance's replacement): red in "lights every armour …", radiance `[ 0, 1 ]`.
- The horse's coat at a metalness of 0.45, between the bounds (`src/model/collection/sculpture/horse/horse.ts`): red in "mirrors the court by what is metal alone: …", "the armour 22874's far form's metalness: expected [ true, true, [ 0.45098039215686275 ] ] to deeply equal [ true, true, [] ]".

On the finished work, the horse of 22874 from its card's view on the court's floor (`spawn=67,4.14,-82.8,68.7,5.67,-80.5`, 1600 × 900), against 4f91054, before the steel environment: its coat's 49,854 pixels brown in both the same, mean luminance 0.1158 in both, 95% of them unchanged and none by more than 0.077, at its edges against the plate; its legs' 16,421 dark pixels, mean 0.1147 in both. Only the plate changed.

### The third armour in the model (work unit 35, 35739): `tests/e2e/detail.spec.ts`, `src/model/collection/armour/lochner.test.ts` and `src/model/mmw/mmw.test.ts`

Faults the port met (2026-12-19), each red in the test it names before its fix, and one made by hand and undone:

- Chrome's bytes of the detailed form: `detail.spec.ts`'s last test, with 35739 placed, red for its detailed form, Chrome's `71a83bc6` against Node's `03516f4a`, its mid form and the other armours' forms equal. Built in both and compared array by array (the port's `tmp/port-35739/chrome-diff.mjs`), the two differed in six pattern coordinates alone, along a band on the medial line, 2.8e-15 in Node and 0 in Chrome. With `stored.ts` `storedPattern` both build one form, `614118b5` once the lance's grip below moved; 22973's and 22874's bytes unchanged.
- The lance through the peytral: `lochner.test.ts`, "holds its lance clear of every part but the fist round it, in each of its forms, by every point of their triangles", red at the riding pose's grip, "near: 0.0 mm from the peytral" and the same for the mid and far forms: 35739's peytral flares to 0.51 m off the horse's axis at its right wing, where 22874's reaches 0.34 m. With 35739's own grip 3 cm back, 9.1, 16.7 and 16.5 mm clear.
- The McKim, Mead & White wing's caps: `mmw.test.ts`, "stay within 500,000 triangles, 162 instanced meshes and 1 step light", red with 35739's far form at 7,221 triangles, "expected 501897 to be less than or equal to 500000", over 163 meshes with the back rank's two generic riders in two caparison colours. With the far bands at their mean tone (3,909 triangles) and one colour for both, 498,585 triangles and 162 meshes.
- The court preset's reach, made by hand and undone (`tmp/port-35739/plant-preset.py`, the file's SHA-256 the same after): 22874 moved 0.3 m east, away from the preset's camera, red in "draws the front rank in their mid forms from the court's preset, each within its mid form's reach by the distance it reads, …", "22874's far form 12.04 m from the preset's camera, within its mid form's reach of 12 m", where it stands 11.75 m off.

### The detail layer's drawing against its supersampled self (work unit 35, 35739): `tests/e2e/detail-aa.spec.ts`

The fourth studio checkpoint drew each edge of the scales, the etched field, the mail and the flutes box-filtered by its own width on screen, and the scales' relief from its own filtered slope (`src/viewer/detail-pattern.ts`). Proved red (2026-12-19) by the port's `tmp/port-35739/plant-aa.py`, which plants the third checkpoint's drawing in that file and puts it back, its SHA-256 the same before and after: the scales' edges smoothed by the band's span on screen whatever their own width, their relief's normal from screen derivatives of its height, the field fading to its mean as a pixel spans 0.012 to 0.04 of a band and the scales 0.15 to 0.4 (1 to 2.5 and 0.8 to 1.6 as the tree is), the mail's links by a fixed smoothstep, and the flutes' hollows a cosine faded by its span, not box-filtered. Under the studio's stepped bounds, 2.5% at 1 m and 1% at 2 and 6 m, 4 of 6 red, each first on the speckle's 0.6%; speckled and stepped, planted against the tree as it is:

- The crupper 1 m off: 3.15% and 5.18%, red; 0.22% and 0.48%.
- The crupper 2 m off: 5.82% and 7.78%, red; 0.15% and 0.01%.
- The crupper 6 m off, in its mid form: 1.69% and 3.92%, red; 0.10% and 0.00%.
- The peytral 1 m off: 0.37% and 1.15%, green under the studio's 2.5% at 1 m, red under 1%; 0.14% and 0.30%.
- The peytral 2 m off: 0.93% and 3.61%, red; 0.09% and 0.17%.
- The peytral 6 m off, in its mid form: 0.42% and 0.56%, green, the field at its mean in both drawings; 0.35% and 0.56%.

The stepped bound is now 1% at every distance (the coordinator, the third follow-up to 35739). Proved red again (2026-12-19, `tmp/port-35739/boot/aa-e2e.sh`, through the gate lock, the shader file's SHA-256 the same before and after): the same twelve readings, planted and as the tree is, and 5 of 6 red, the peytral 1 m off now on its stepped share, 1.15%; the peytral 6 m off, in its mid form, stays green, its field at its mean in both drawings. As the tree is, all six pass, at most 0.35% speckled and 0.56% stepped.

### The pattern's tile drawn in the form worker (work unit 35, the first follow-up to 35739): `src/viewer/detail-layer.test.ts` and `src/viewer/detail-builds.test.ts`

The page drew the ornament tile on its own thread as the detail layer was made, about 150 ms of its boot in Chrome; the form worker draws it now, asked for as the page starts. Each fault planted and undone by the port's `tmp/port-35739/boot/red-boot.py` (2026-12-19):

- A form with a pattern let in before the tile is here (`src/viewer/detail-layer.ts` `ready` returning any kept form): red in "asks for its tile as it is made, and lets no form with a pattern in, nor counts itself settled, until the worker's bytes are here".
- The tile drawn on the page's thread, as before (`src/viewer/detail-pattern.ts` `patternTile` drawing `ornamentTile`): `detail-layer.test.ts` mocks the ornament's module to throw "The ornament tile was drawn on the page's thread.", red in six of its tests, every one that makes a layer over a patterned kind.
- The pool sending the tile after the forms asked with it (`src/viewer/detail-builds.ts` `dispatch`): red in "sends the tile ahead of every form, once, on a worker of its own when it has room, and hands its bytes back once, counting it no form".

### A near form asked for by its lead in seconds (work unit 35, the second follow-up to 35739): `src/viewer/detail-near.test.ts` and `tests/e2e/detail.spec.ts`

Asked for at 1.4 times its 3 m reach, 4.2 m, 35739's detailed form came 2.3 m off in detail.spec's walk, about 0.95 s from its ask to its first frame. A form's lead is now also its reach and 1.5 s of walking (`src/viewer/detail-near.ts` `leadOf`). Each fault planted and undone (2026-12-19):

- `NEAR.leadSeconds` 0, the lead 1.4 times the reach alone, as before: red in "asks for each placed armour’s forms early enough that, built within leadSeconds, each is drawn from its reach on at a walk", the first armour, 22874, built in 0.95 s, drawn in its mid form from 2.98 m in for 21 frames ("expected [ true, [ '2.98 m: mid', …(20) ] ] to deeply equal [ true, [] ]").
- The same plant under `MET_BUDGETS=1`, through the gate lock (`tmp/port-35739/boot/near-e2e.sh`): red in detail.spec's walk up to the front rank, "35739 first drawn in detail 2.38 m off, by its reach of 3 m", where the tree as it is reads 2.98 m and passes (`DETAILED_BY`, 2.9 m).

### The court's colours (work unit 35, the court-colour pass): `tests/e2e/court-tones.spec.ts`, and the placed armours' shape digests (`src/model/collection/armour/digests-testing.ts`)

The pass set the court's colours from its photographs, each change a commit of its own, and holds them as the render's relative tones from fixed cameras: each value is the pass's reading in Chrome, within 15%, and 35739's far form over its mid form within 10%. The placed armours' forms hold their shape apart from their colour, so that each colour commit re-pins the forms' digests and shows their shapes unchanged. Each fault planted and undone (2026-12-19):

- The pass's colour files as they stood at `6835046`, before it (`roles.ts`, `tack.ts`, `bard.ts`, `shaffron.ts`, `mounted.ts`, `riders.ts` and `haute.ts` in `src/model/collection/armour/`, `src/model/collection/sculpture/horse/horse.ts` and `src/model/mmw/materials.ts`), through the gate lock (`tmp/court-colour/run-red.sh`, which restores them from HEAD): red, both tests, all 13 tones out of their bands. 35739's breastplate and its peytral's two sides read 0.523, 0.960 and 0.734 of the wall (held at 0.125, 0.265 and 0.179), the haute-piece's face 0.041 of the breastplate (0.102), the coat's light, warmth and green 0.054, 1.300 and 1.098 (0.072, 2.21 and 1.31), the reins' 0.009, 1.066 and 0.993 (0.077, 2.09 and 1.56), the back rank's steel 0.151 (0.039), and the far form over the mid 1.318 for the peytral and 1.146 for the crupper (0.942 and 0.983). The tree as it is reads within 0.5% of each.
- `src/model/collection/armour/loft.ts` as at `6835046`, before the stripe fix, its forms' shape digests computed in a scratch tree (`tmp/court-colour/digests.mjs --shape`): the three far forms' shapes `3201a101`, `1f419631` and `61002d00`, where `FAR_SHAPES` holds `f889dc2f`, `fb507768` and `072278a2`, and the near and mid shapes as held, since that fix changed the far forms alone. In the tests the far form's SHA-256 is checked first and fails before its shape is read; the shape digests' work is the other way round, on the five colour commits after it, each re-pinned by a script that refuses a changed shape (`tmp/court-colour/repin.py`).

### The dev server's watcher: `scripts/met-port.test.ts`

The defect (2026-12-19): three browser-test runs that day stopped before any test, "Timed out waiting 60000ms from config.webServer", the last one the `npm run budgets` of 8270e09. The server's first answer for its page took 8 to 27 s in probes that day, and past 60 s while other work loaded the machine. A CPU profile of the server up to that answer put 9.2 s of its 11 s in Node's `FSWatcher`, that is, in Vite's watcher opening a handle on each folder under the checkout but those Vite leaves out by itself (.git, node_modules, test-results, its cache, the build's output). Among them were the ignored scratch and capture folders: tmp/ with 734 folders and 10,815 files, and .shots/. The watcher's setup holds the event loop, so the page's answer waits behind it. `vite.config.ts` now leaves each folder of .gitignore's met block unwatched (`unwatched`). With that, the same profile put 1.2 s in `FSWatcher`, the first answer took 2.8 s with Vite's pre-transform off, and 7.2 s with it on while the machine's CPU was at 100%.

- `scripts/met-port.test.ts`, the folders as Vite resolves the repo's config, read from .gitignore's met block: red with `watch` taken out of the config, "vite.config.ts gives its server no test of the paths it leaves unwatched"; red with `tmp` dropped from the folders, "the met block's folders watched: expected [ 'tmp/' ] to deeply equal []"; red with the test made a bare prefix, "the paths left unwatched that are not: expected [ 'tmpfile.ts', 'outputs/a.ts' ] to deeply equal []".

### The armours' steel seen from above (work unit 35, after the steel room pass): `tests/e2e/court-tones.spec.ts`

The gallery's near1 view found 22973 near black from above, where its plates mirror the floor, while court-tones' cameras at the floor's height, whose plates mirror the walls, passed (`docs/learning/defect-register.md`). Its third test reads the breastplate from that view as an orbit camera, against the wall, held at 0.158 within 15%.

**Proved red (2026-12-19)**, each planted in the working tree and undone, its bytes checked, through the gate lock (`tmp/steel-room/plant.py`):

- The old steel room, floor 0.04, horizon 0.16, walls 0.12, openings 0.36 and vault 0.5 (`STEEL_ENVIRONMENT`): red, 0.059.
- The court-colour pass's steel, #7f7b79 at metalness 0.86 (`roles.ts` `steel`): red, 0.054.
- The floor alone at 0.04: red, 0.092, while court-tones' floor-level steel readings stayed within 15%: 35739's breastplate 0.358 against 0.37, its peytral 0.639 and 0.409 against 0.645 and 0.425, the back rank 0.562 and 0.559 against 0.647 and 0.65, the hand-over 0.954 and 0.947. Only the haute-piece, whose face looks down, went red with it, 0.048 against 0.514.
