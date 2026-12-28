# Review 12: implementation

## Target

The Met on main from `75606183fa71a9a87d77a2806ca5aa224739a487` through `463c7854e04bb42fcdf4ea365851392604024f6c`. Indoor stone, metal and glass, Great Hall details, planting, Dendur granite and the Bolton window. Check for changes in surface appearance, picking, cuts, construction cost and motion.

## Reviewers and coverage

Three local readers checked the committed code in separate ranges. Two others inspected the paired window captures and the browser traces. These inspections were independent of the blind comparison. [Review 5](5_implementation.md) explains the limit on external review.

## Reports

### Indoor limestone, door glass and bronze (doors73)

**Approved. No material findings.** I reviewed `dcfcb023b1ad621dbcda13b60db8f65432634b77` against `75606183fa71a9a87d77a2806ca5aa224739a487`.

- The indoor course, seam, grain and polish match the original calculations for unmarked stone behind the weather line. The new test checks actual batch bounds and UVs for all three materials (`src/model/finish-weather.ts:181–192`, `src/viewer/opening.test.ts:92–118`).
- The shared programs retain per-material choices. Door stand-ins keep their material and local coordinates (`src/model/finishes.test.ts:23–47`, `src/viewer/doors.ts:162–165`). Three.js 0.186.1 refreshes uniforms on a material change even when the program stays bound (`node_modules/three/src/renderers/WebGLRenderer.js:2572–2576,2791`).
- Warm-up still tracks material and instance colour independently, accounts for cached programs and attaches the cut plane before compilation (`src/viewer/arrivals.ts:20`, `src/viewer/early-links.ts:68–76,111–120`, `src/viewer/section-cut.ts:101–107,119–123`).

Read-only inspection and `git diff --check` only. I did not run tests, compile shaders, measure timing or inspect rendered frames. Uncommitted changes were excluded.

Signed off by Codex, independent local reviewer.

### Landscape and granite (park74)

No blocking findings in `dcfcb023b1ad621dbcda13b60db8f65432634b77` → `c3a300b86d42d489490cc4b1015053f245b9e0e2`. The landscape selectors preserve the prior formulas. The split granite’s independent zero `floorShine` keeps the room reflection off while retaining the temple and gate.

**Low-risk coverage gap.** `src/model/finishes.test.ts:94–126` and `src/model/roche-north/relief.test.ts:50–70` check shader source and custom keys. Three.js also keys on clipping and instance colors. `src/model/roche-south/wallace-garden.ts:23–26` intentionally clips roof-garden bark, so a separate compiled variant is expected. For runtime validation, count links per compatible configuration using `tests/e2e/links.spec.ts`.

`git diff --check` passed. Source review only. GPU compilation, visual parity and timing remain unverified.

### Window geometry (window75)

**Pass.** No material findings in `463c7854e04bb42fcdf4ea365851392604024f6c` against `c3a300b86d42d489490cc4b1015053f245b9e0e2`. The split preserves triangle coverage, artwork tags, collision surfaces, and the complete cut geometry. Offline tracing receives the same opaque triangles and reflectance in a different order.

The supplied logs show 44 passing tests, all three picks returning `7874`, and cut differences of at most one color level. I ran no gates, browser, or bake. The two additional meshes still need verification against the 100-exhibit and 108-combined limits.

### Window views (panels74)

Pass. I inspected all 14 captures at 1600 × 900. Both builds show all three lancets, each click opens *Jubal and Miriam* (7874), and the 16.6 m cut cleanly caps the glass and four posts. No visible regression or warnings.

The camera and scene pixels return exactly. Escape leaves focus on View, and the disabled slider retains 16.6 m. The script uses a mouse toggle to disable the cut and allows a fallback click to dismiss labels, so it doesn’t establish keyboard-only restoration.

### Movement stalls (pause73)

Five of 2,847 frame intervals exceeded 125 ms. Both builds stalled. The five gaps lasted 495, 393, 496, 429 and 148 ms, with just 15–25 ms of renderer CPU in each app callback. Revisits within 0.5 m of every affected camera position took 14–21 ms per frame.

The renderer was mostly off CPU. GPU VSync continued every 8.28–8.42 ms, and no sustained GPU-main task, instrumented WebGL call or traced GC overlapped these stalls. In the 429 ms case, 252 ms elapsed after the callback, followed by another 92 ms renderer task with 0.032 ms CPU. Approximate six-second load samples ranged from 60–97% CPU and 10–30 GB free. No consistent heap change emerged.

The trace cannot distinguish CPU scheduling delays, memory faults or blocking waits, including GPU waits. **Next check** is one Windows ETW capture with context switches, ready-thread events, hard faults and GPU activity aligned to the renderer thread and frame markers. No changes made.

## Findings and disposition

- F12a (doors73) accepted. Check the default page with the browser gate. A visible first frame still leaves work to do in the other rooms.
- F12b (park74) accepted. Count compatible uses together. Roof planting still uses separate clipping. Keep the distinct settings on materials that share a program.
- F12c (window75) accepted. The two extra meshes take the glass to three sections. Keep the existing mesh ceilings and run the lighting calculation again.
- F12d (panels74) accepted. The three clicks identify the same work. The cut comparison tests the camera and geometry. Keyboard focus after Escape remains a separate concern.
- F12e (pause73) open. Capture the duration of each part of a frame within the museum. Leave system-wide tracing off. The machine was busy and the cause remains uncertain.

## Verification

The five focused runs passed 28, 31, 19, 7 and 44 tests respectively. Type checking and lint passed. The landscape and Dendur tests ran before the window split. From 24 baseline frames we compared 15 with the first two changes and all 24 with the first four changes together. With the visitors held out the differences were at most one step in a channel. Another seven pairs cover the Bolton window, its three labels and the cut.

## Round outcome

The code reviews found no blocking defect. The comparisons support keeping the changes. The browser timings under load do not establish the quiet-machine result.
