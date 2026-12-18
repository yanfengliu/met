# Review 2: implementation

## Target

- Reviewed revision: `999c4f2a48aa456a4a067835253fed3a4d6c5c15` (met); repairs checked at `6338f0f59ee87f799eb72c85fcccce7b7c209b8a`
- Scope: diff against `a16a040`: the armour for man and horse 22874 as the parade's first rider, the sculpture kit's engine, the detail layer's program linking and the catalogue's gallery from a pick, `165092b`..`999c4f2` (11 commits); the repairs `44c5888`..`6338f0f` (5 commits)
- Question: does the landing do what work unit 35's plan and the spec's Detail layer and Detailed forms say, without side effects or regressions, and are its gates real?

## Reviewers and coverage

- Tree mutation audit: PASS (the runner's git status and git diff HEAD unchanged; the reviewer agent reported the tree unchanged after both passes)
- **claude** (ABSTAIN): `opus[1m]` at max effort through the review runner; the standalone CLI ended with an API error and no model ran. Its login has expired since review 0.
- **codex** (ABSTAIN): the runner tried `gpt-6.3-astra`, which Codex refuses for this ChatGPT account (`model_not_in_accessible_catalog`), and stopped there; by hand, `gpt-6.2-astra` was refused the same way and `gpt-6.1-terra` had reached its usage limit (until 2026-12-21).
- **reviewer agent** (REPORT): with both lanes down, the coordinator ran one fresh Claude Opus 5.5 agent with no part in the work, given the code and the question. Read-only in the tree; it ran 18 unit test files, a Math probe and the repo's own form builders in Node and in headless Chrome (page thread and worker), and a linking harness of the real viewer and layer in headless Chrome; no e2e.
- **repair check** (REPORT): the same agent, bounded to whether each repair resolves its finding without side effects; 11 unit test files and its Chrome harness again.

## Reports

### Reviewer agent (verbatim)

### Review of record: work unit 35, the armour for man and horse 22874 (a16a040..999c4f2, 11 commits)

**Verdict: approve with findings.** Nothing blocks shipping. The change does what the brief describes, and its gates are real for what they run on. One finding is material: the "same bytes in Chrome and in Node" claim is false, and no gate holds the bytes the page actually builds. Three findings are minor.

#### F0 (material): the pinned digests are Node's bytes only. Chrome builds other bytes, and no gate sees the difference.
- **Where:**
  - The claims: `src/model/collection/armour/mounted.test.ts:10` ("The digests are of the bytes V8 builds (Node's and the page's)") and its `NEAR_DIGEST 'f1cde594'`; `src/model/collection/armour/kit.test.ts:2-4,31`; `src/build/forms.test.ts:3,37`; `docs/design/spec.md:89` ("one engine's bytes, V8's, in Chrome and in Node"); AGENTS.md's detail-layer line.
  - The choices that depend on rounding are made on float64 working positions (`sculpture/out.ts:47` `pos: number[]`), which are rounded to Float32 only at the end (`out.ts:255`, `armour/mesh.ts:184`): the shorter diagonal at `armour/sculpt.ts:134` and `sculpture/wrap.ts:462`, and `tri` dropping triangles at `wrap.ts:418-440` (`apart > 1e-7`, `l < 1e-14`, `|f·D| < 0.16`, `edgeOn < 0.28`).
  - The declared 109,942 in `armour/far.ts` PLACED_ARMOURS is exactly Node's count. `src/viewer/detail-layer.ts:231-232` (outside the hunks) refuses any form with more triangles than its object declares.
- **Measured:**
  - Chrome 159.0.8154.59's V8 differs from Node v24.18.1's (V8 13.6.233.17-node.50) by 1 ulp on 3-10% of inputs to `Math.sin`, `cos`, `exp`, `atan2` and `acos`. `pow`, `hypot` and `sqrt` agree.
  - I bundled the repo's own form builders and ran them in headless Chrome, on the page's thread and in a Worker. Both give the same bytes, stable from build to build, but not Node's: 22874 is `1cf40360` against Node's `f1cde594`, and 22973 is `97407664` against `575b834c`.
  - The triangle counts match (109,942 and 55,358). Positions, colours, finish and pattern are byte-identical.
  - The index differs in 96 of 109,942 triangles (22874) and 39 of 55,358 (22973): quads split along the other diagonal. The normals next to them differ too: 408 of 235,200 components, by up to 0.57 (22874), and 159 of 126,063, by up to 0.43 (22973).
  - This class predates the landing. At a16a040, 22973 built `3775938e` in Node (the digest pinned then) and `9f1bbeb2` in Chrome.
- **Failure:**
  - `mounted.test.ts`, `kit.test.ts` and `forms.test.ts` run all three paths in Node's V8, so they cannot catch this, and they do not. The records say the opposite.
  - Nothing a viewer sees fails today, and `detail.spec` holds the counts in Chrome.
  - The new sculpture kit is the first whose triangle count depends on float64 threshold tests and on which diagonal is chosen. The declared count has no headroom. A browser whose rounding tips one of those tests upward would have 22874's form refused: one warning, the far form kept, and no gate would see it.
- **Fix:**
  - Correct the five records above: the digests are Node's, and Chrome's V8 builds the same counts with other index and normal bytes.
  - Then either make the decisions on what is stored and pin the page's bytes, or give the declared count a margin:
    - To pin the bytes, compare the diagonals and run `tri`'s tests on `Math.fround`-ed positions, which are identical in both engines here. Then have `detail.spec` check the worker's form digest against the pinned one.

#### F1 (minor): a compile that throws synchronously is not handled.
- **Where:**
  - `src/viewer/detail-layer.ts:181-191` sets `this.compile = null`, then runs `void compile(() => this.standIn()).then(...)`.
  - three.js 0.186.1's `compileAsync` runs `compile()` synchronously (`node_modules/three/src/renderers/WebGLRenderer.js`). So a throw there, such as `detail-material.ts:57`'s `onBeforeCompile` assertion, escapes `detail.frame` at `src/main.ts:362`.
- **Failure:**
  - `requestAnimationFrame(frame)` at `src/main.ts:379` (outside the hunks) is never reached. The page stops drawing, is never ready, and `linked` stays false.
  - `spec.md:201` says a failed compile "is warned of once and lets the forms in". `detail-layer.test.ts` tests only a rejected promise.
  - For that particular assertion the effect is the same as before the landing, because the first real draw would throw it too.
- **Fix:** start the call as `Promise.resolve().then(() => compile(...))`, or wrap it in try/catch that warns and links. Add a unit case where `compile` throws.

#### F2 (minor): a kept run keeps a pick-marked placeholder whose space no longer shows its gallery.
- **Where:**
  - `scripts/met-catalogue-run.ts:268-270`: for an entry marked `galleryFrom: 'pick'`, line 268 accepts `pick.gallery?.value === entry.gallery`, and line 270 compares only with the pick.
  - A whole run refuses such an entry (`scripts/met-catalogue-rules.ts:211-220`, where `pickedGallery` requires one of the space's galleries).
- **Failure:** after a space's galleries change, `--fit-out` keeps an entry that a whole run would refuse. No placeholder is marked today (22874 is a fit-out record, rebuilt on every run), so nothing committed is affected.
- **Fix:** for a marked entry, also require `space.galleries.includes(entry.gallery)`. Add the case "a gallery a pick gave, its space's galleries changed since" to the table in `scripts/met-catalogue-fit-out.test.ts:276-286`.

#### F3 (minor): two spec sentences still count one detailed object.
- **Where:** `docs/design/spec.md:89` and `:194` still say "One object of the model has a detailed form … the standing armour 22973", unchanged since a16a040. `spec.md:317` and `sequence.test.ts` say two.
- **Fix:** name both armours in those two sentences.

#### Checked and found sound
- **Linking the programs:**
  - I bundled the real `Viewer`, `DetailLayer` and the `detail-testing.ts` fixture (one plain and one patterned form) and ran them in headless Chrome 159 with `linkProgram` wrapped. The layer asked for its compile at the first form's arrival and linked 4 programs (2 materials × the canvas and the room). Forms entered only after linking.
  - The first frame that drew them linked 0 programs in all four states I tried:
    - the contact pass at 1280×720;
    - cut on, drawn straight to the canvas with fog and ACES tone mapping;
    - a 4000×2200 drawing buffer, which also draws straight to the canvas;
    - the cut switched on after linking, where only the scene's own materials relinked, in the switch frame.
  - Reading three.js 0.186.1 confirms why the program keys match:
    - `prepareMaterial` sets the clipping state at compile time, and the cut is always one plane (OFF = 1e6).
    - The room's render target gives the same tone mapping and output colour space as the room pass, and the room compile clears fog as the room render does.
    - The lights are the scene's, and no light is ever masked (`floor-view.ts:86-117` masks meshes only).
    - The stand-ins copy the forms' attribute item sizes, side, cache key and shadow flags. Forms cast no shadow, and `receiveShadow` is only a uniform.
  - A rejected compile is warned of and lets the forms in, and that path is tested. `compileAsync` never rejects and resolves once every program reports complete, so a slow compile delays the forms and readiness but cannot hold them forever.
  - The stand-in materials live with the layer and are disposed with it. The stand-in geometries are never uploaded.
  - `detail.spec`'s assertion is sound: the wrapper is installed before the page's scripts, and the page's frame callback runs before the test's. It goes red without linking (gate-proofs, `[159]`).
- **Worker import graph:** my own walk from `detail-worker.ts` found 42 modules, including every sculpture and mounted module, with no package import (no three.js) and no dynamic import. `detail-builds.test.ts` passes.
- **Catalogue:**
  - Comparing a16a040's `catalogue.ts` with HEAD: 98 entries become 99, and the placeholders are byte-identical and in the same order.
  - 547802, 201926, 11998 and 133 changed only in `source`.
  - 22874 has gallery '371', `galleryFrom: 'pick'`, element 'none' and a size from its pick on all three axes. Its fixture's sha256 matches.
  - No committed entry changes under the new element rule, and the card reads "Gallery 371".
  - The refusals and the stale-pick cases are tested, and their red proofs are credible.
- **Parade, proxy and far form:**
  - Only rider 0 is replaced. Riders 1-4 keep their positions, turn and `cloths[i % 2]`.
  - 22874's proxy uses `armourProxyMaterial`, which is invisible, so it is neither picked nor capped. Its far form uses `armourFarMaterial`, a sheet, so it is not capped. Both are as for 22973.
  - `proxy.test.ts` walks 16 bearings for both armours, and `closure.test.ts` counts the one sheet.
  - The far forms' counts are equal in Chrome and Node (4,225 and 3,922).
- **No test was weakened:**
  - `kit.test.ts`'s crease counts only fell (other 55 to 25, tasset 5 to 3).
  - The MMW mesh cap went from 160 to 162 under the plan's caps rule; its triangle cap is unchanged.
  - `detail.spec`'s 22973 case was relaxed only for 22874's form ahead being kept or still building.
- **Outside the hunks, I read:** `src/viewer/section-cut.ts` (`attach`, `cappedBySection`), `detail-material.ts:57,65`, `detail-layer.ts:227-232`, `main.ts:362-379`, `environment.ts:131-152`, `detail-testing.ts:80-120`, `floor-view.ts:86-117`, `mmw/armor-court.ts:70-75` (the platform), and three.js `WebGLRenderer.js` (`compile`, `compileAsync`, `prepareMaterial`, `getProgram`) and `WebGLPrograms.js` (`getParameters`, `getProgramCacheKey`).
- I did not report the known limit of switching the cut after linking, as the brief asked.

#### What I ran
- **Git, read-only:** `git status` (clean); HEAD is `999c4f2a48aa456a4a067835253fed3a4d6c5c15`; `git diff`, `git blame` and `git merge-base --is-ancestor` over a16a040..HEAD; `git archive a16a040 src` unpacked into the scratch folder.
- **Unit tests, first `npx vitest run`:** `mounted.test.ts`, `kit.test.ts`, `src/build/forms.test.ts`, `detail-builds.test.ts`, `detail-layer.test.ts`, `horse.test.ts`, `sculpture/vec.test.ts`, `met-catalogue-fit-out.test.ts` and `catalogue.test.ts`. All 9 files and 64 tests passed.
- **Unit tests, second run:** `proxy.test.ts`, `fit-out.test.ts`, `fit-out-labels.test.ts`, `mmw.test.ts`, `detail-walk.test.ts`, `met-catalogue.test.ts`, `art-card.test.ts`, `repo-conventions.test.ts` and `sequence.test.ts`. All 9 files and 93 tests passed.
- **Node against Chrome:** a Math probe, run in Node and in `chrome.exe --headless=new --dump-dom`. The repo's form builders, bundled with the repo's rolldown, reproduce the pinned digests in Node, and gave the digests above in Chrome's page thread and in a Worker.
- **Linking harness:** the real `Viewer` and `DetailLayer` with `linkProgram` wrapped, in headless Chrome, in the four states above.
- **Catalogue diff:** a Node script comparing a16a040's entries with HEAD's.
- **Where the scratch is:** everything I wrote is under `C:\Users\38909\AppData\Local\Temp\claude\64183f54fd6a3c5f\9d453c8d-72ae-4c3c-bac2-bd8982200069\scratchpad\review-35-mounted-agent\`. I changed nothing in the repository.
- **Not run, as the brief asked:** `npm run verify`, `npm run budgets` and Playwright; I relied on the worker's runs on 522809a. I also did not rerun `reach.test.ts`, `sight.test.ts` or `closure.test.ts`.

### Repair check (verbatim)

### Repair check: review 2 of work unit 35, F0 to F3 (999c4f2..6338f0f)

**Verdict: all four findings are resolved, each with a test that holds it, and the repairs add no side effect that needs fixing. Ship.**

#### F0: resolved
- **Where:**
  - New `armour/stored.ts:11-25`.
  - `armour/sculpt.ts:136`: the diagonal is now chosen by `storedDistanceSq`. `sculpt.ts:413`: `storedNormal` is applied to every normal in `finish`, including the horse body's, which comes in through `mergeFinished` at `sculpt.ts:359-380`.
  - `sculpture/out.ts:117-119` and `:232-234`: positions and normals are float32 as they are added and as they are moved, so `quad` (`out.ts:143`) and wrap's `tri` and diagonal (`wrap.ts:411-464`) read stored values.
  - `armour/digests-testing.ts:10` holds the digests; `kit.test.ts:33` and `mounted.test.ts:27` read them.
  - `tests/e2e/detail.spec.ts:127-171`, the new browser test:
    - it builds both forms with the dev server's modules on the page's thread and in the real `detail-worker.ts` module worker;
    - it requires a pinned digest for each armour in `PLACED_ARMOURS` and every registry kind among the records;
    - a failed worker reply produces a non-matching string, so the test fails rather than passing on nothing.
  - The records are corrected at `spec.md:89` and `:317`, in the headers of `forms.test.ts`, `kit.test.ts` and `mounted.test.ts`, and in AGENTS.md. The red proofs in `gate-proofs.md` cover each rounding step.
- **What I ran:**
  - I rebundled the HEAD sources with the repo's rolldown.
  - Node v24.18.1 builds 22874 as `fb525e0f` (109,942 triangles) and 22973 as `77fbaf73` (55,358 triangles).
  - Headless Chrome 159.0.8154.59 gives the same digests both on the page's thread and in a Worker.
  - The far forms' counts are unchanged in both engines (4,225 and 3,922).

#### F1: resolved
- **Where:**
  - `src/viewer/detail-layer.ts:181-194`: the compile call is wrapped in a `try`, and a throw goes to the same `failed` path as a rejection (warn, then link).
  - The test at `detail-layer.test.ts:375-392` runs both cases, a compile that rejects and one that throws at once. It checks that the frame does not throw, that one warning is given, that the forms are let in and that the layer settles.
- **No renderer state is left behind:** a throw leaves none, because `viewer.ts:95-103` and `contact-shading.ts:168-178` restore the render target and the fog in `finally`.
- **The test would go red without the fix:** with the call outside the `try`, the throw escapes `layer.frame` and the `not.toThrow` check fails, as the red proof says.

#### F2: resolved
- **Where:**
  - `scripts/met-catalogue-run.ts:273`: a pick-marked entry whose gallery is not one of its space's is now stale.
  - The new table case is at `met-catalogue-fit-out.test.ts:292`, with `elsewhere` (`:276`), which was moved up and is otherwise unchanged.
- **Reading the case:**
  - Without the clause, the pick's override passes clause 1, and clause 2 sees that the pick still gives the gallery, so the case goes red.
  - The clause applies only when `galleryFrom === 'pick'`, and fit-out entries never reach `staleBy`, so nothing committed is affected.

#### F3: resolved
- `docs/design/spec.md:89` and `:194` now name both 22973 and 22874. The text "One object of the model has a detailed form" no longer appears anywhere.

#### Side effects
- **None that need fixing.**
- **Far forms changed:** both armours' far forms now build to new bytes, and their FAR_SHA256 values moved. Their triangle counts are unchanged, and the proxy, MMW caps and sequence tests pass on them.
- **Float32 rounding:** the sculpture kit now rounds to float32 after every move. The error is about 0.1 µm, and the horse readings still pass.
- **AGENTS.md:** 6338f0f also rewords the budgets sentence without changing its meaning; `repo-conventions.test.ts`, which checks AGENTS.md's size and line endings, passes.
- **Residual, not a finding:** `digests-testing.ts` says "every test that could tip" on Math's last place is made on float32 values. Three choices still compare float64 values: `mounted.ts:165` and `:228` (the nearest ring and centre) and `sculpt.ts:229` (`same`). None of them tips anything today, since Chrome matches Node, and the new browser test would catch one that does in the owner's Chrome.

#### What I ran
- **Unit tests:** `npx vitest run` on `detail-layer.test.ts`, `met-catalogue-fit-out.test.ts`, `kit.test.ts`, `mounted.test.ts`, `forms.test.ts`, `horse.test.ts`, `proxy.test.ts`, `detail-builds.test.ts`, `repo-conventions.test.ts`, `mmw.test.ts` and `sequence.test.ts`. All 11 files and 91 tests passed.
- **Chrome against Node:** the headless-Chrome builds of both forms, on the page's thread and in a Worker, gave the digests above.
- **Imports:** `digests-testing.ts` is imported only by tests and the e2e spec.
- **Repository:** `git status` is clean. All scratch is under `C:\Users\38909\AppData\Local\Temp\claude\64183f54fd6a3c5f\9d453c8d-72ae-4c3c-bac2-bd8982200069\scratchpad\review-35-mounted-agent\`.
- **Not run, as asked:** `npm run verify`, `npm run budgets` and Playwright. For those I relied on the worker's runs on acaec3d.

## Findings and disposition

- F0 (material), Chrome's bytes were not Node's and no gate held them: fixed in `acaec3d`. Every choice the digests showed tipping is made on stored float32 values (`armour/stored.ts`, the sculpture kit's `Out`), normals are stored to 2^-24 with -0 as 0, and `tests/e2e/detail.spec.ts` builds both forms in Chrome, on the page's thread and in its worker, to the pinned digests; four red proofs, each red in the browser only. The records now say what is true.
- F1 (minor), a compile that throws at once stopped the frame loop: fixed in `15d53e5`, with a unit case.
- F2 (minor), a kept run kept a pick-marked entry its space no longer shows: fixed in `066b6e5`, with a table case.
- F3 (minor), the spec counted one detailed object: fixed in `44c5888`.
- The repair check's residual (three float64 comparisons in `mounted.ts` and `sculpt.ts` that tip nothing today): left, since the browser check holds the bytes in Chrome.
- Known and not reported, by the brief: switching the section cut after the programs are linked links one program in the next frame that draws a near form (orbit view only).

## Verification

- `npm run verify` on `acaec3d`: 122 files and 947 unit tests, typecheck, lint, build and 131 e2e tests, all passing.
- `npm run budgets` on `acaec3d`: every budget held; ready 1,902 ms after navigation.
- `999c4f2` and `6338f0f` change AGENTS.md only; `src/repo-conventions.test.ts` passes on `6338f0f`.

## Round outcome

Approved with four findings, one material and three minor, all fixed and confirmed by the repair check; shipped with this record.
