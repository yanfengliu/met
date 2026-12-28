# Review 11: implementation

## Target

The Met repository on main. The sculpture stands at `1184af7e1d1c63b7491826514ca692556e691eb3` and the subsequent opening work through `c135c85abda3586add91078be279d27e8d12c9e1`. Both follow `6b842f008f38023b4368e93b1c000bfa8a8d2412` on main.

## Reviewers and coverage

Two fresh local readers checked the code and the available evidence independently. They did not perform the blind review. [Review 5](5_implementation.md) explains the limit on external review.

## Reports

### Sculpture stands (standaudit70)

**Low · Test coverage** — `src/model/collection/sculpture/installation.test.ts:190–210` checks two finish values across four stands. The ordinary granite stand could regress to plaster while the two carved stands still supply granite, and the test would pass. Assert that 247004 and 10912 differ, that 11951 and 12004 share a key, and that only 12004 sets `inscribed`.

**Low · Evidence provenance** — `tmp/delivery/stand68check.log:2–21,38–80` ties the failing test to the exact parent. The passing test and captures use named directories without recorded revision hashes. The twelve pairs show unchanged Greek and Nydia views, visible differences around Ruth and the memorials, and no page errors. I did not inspect reserved images.

**Approve.** No blocking implementation findings. `stand.ts:183–211` and `finishes.ts:232–250` keep source consistent per key and select finishes uniformly per draw. Nydia binds its existing shadow texture to the unused inscription sampler. Three refreshes uniforms on material changes (`WebGLRenderer.js:2572–2576,2791`). Both new branches are uniform, preserving derivative-based sampling. `finish-weather.ts:275–279` retains the exterior granite expression and weathering unchanged.

### Opening programs and test changes (audit71)

Approve `1184af7..c135c85` with three low-severity gaps. I found no runtime regression.

- **Low** — `src/model/collection/sculpture/installation.test.ts:205–215` checks relative finish values. Swapping plaster and granite for all four stands still passes. Compare each value with the corresponding palette material’s `finishKind`. The shader selects granite explicitly and defaults to plaster at `src/model/finishes.ts:237–246`.
- **Low** — `tests/e2e/links.spec.ts:38–46` silently accepts a missing `met:build-end` because comparisons against `NaN` return false. Assert both marks are finite and ordered before filtering.
- **Low** — `docs/design/spec.md:247` promises prelinking universally. Scope this to the normal opening with contact shading. `src/viewer/viewer.ts:128–130` disables early linking on fallback hardware, and `src/viewer/page-model.ts:46–51` skips model prelinking for solo chapters.

The stand-ins match installed Three.js `WebGLShadowMap.js:488–493` and `WebGLPrograms.js:503,519,575–579`. `heldOpen71.log` reports three late links reduced to zero with unchanged pixels at three sizes using `life=0`. The supplied logs do not establish the default live-page Playwright result. I ran no tests or captures.

## Findings and disposition

- F11a (standaudit70) accepted. At f05841a the ordinary supports differ, the memorials share a key and the text belongs only to the inscribed one.
- F11b (audit71) accepted. At 7560618 each support also has to match its named material.
- F11c (audit71) accepted. Check the presence and order of both marks before counting programs.
- F11d (audit71) accepted. The spec now limits the promise to the complete museum opening on the usual view with contact shading.
- F11e (standaudit70) accepted. The source comparison links the trial to the committed runtime. The pictures remain comparisons of the named builds. Require a fresh capture from the delivery commit.

## Verification

Before the stand fix, different shader sources shared one key. The test reproduced that fault before it passed, along with the other 20 checks in the file. The opening checks, type checking and lint passed. The final test and spec edits at 7560618 passed 33 focused tests, type checking and lint.

## Round outcome

Both readers approved. The full browser run and timings are still due.
