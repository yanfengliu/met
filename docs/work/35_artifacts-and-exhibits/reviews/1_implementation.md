# Review 1: implementation

## Target

- Reviewed revision: `8590d7931a2b60ab65dd96489364f15a3ddca483` (met)
- Scope: diff against `51efe94`: the first detailed armour, 22973, and the detail layer's patterns, `88c2f24`..`8590d79` (14 commits)
- Question: does the landing do what the plan's landing design for standing armours and the spec's Detail layer and Detailed forms say, without side effects or regressions, and are its gates real?

## Reviewers and coverage

- Tree mutation audit: PASS (the runner's git status and git diff HEAD unchanged; the reviewer agent reported HEAD and the tree unchanged)
- **claude** (ABSTAIN): `opus[1m]` at max effort through the review runner. The standalone CLI ended with an API error and no model ran (no usage recorded); its login has expired since review 0.
- **codex** (ABSTAIN): the runner tried `gpt-6.3-astra` (the CLI's configured default, which Codex refuses for this ChatGPT account), `gpt-6.2-sol`, `gpt-6.1-terra` (usage limit reached) and the CLI default, and none wrote a report.
- **reviewer agent** (REPORT): with both lanes down, the coordinator ran one fresh Claude Opus 5.5 agent that had no part in the work and was given the code and the question, not the coordinator's reading. Read-only; it read the whole code and test diff and the files it touches, the three.js sources it cites, ran 11 unit test files and two scratch scripts of its own outside the tree; it ran no e2e test, `verify` or `budgets`.

## Reports

The reviewer agent's report, as written (paths of its scratch scripts shortened):

> Verdict: approve with findings. Nothing I found blocks shipping `51efe94..8590d79`, all 14 commits. The change does what it claims, I found no regressions, and the gates I read would fail on the defects they name. All five findings are minor: three are wrong or missing statements in records and code comments, and two are small gaps in test coverage.
>
> **Findings (none blocking)**
>
> 1. `docs/work/35_artifacts-and-exhibits/plan.md:86`: the Outcome says "1,158 plate-surface edges still turn over 25°". I counted 1,203 in a fresh Node process, and the count for each part equals `CREASES` in `kit.test.ts:52-55`, which also sums to 1,203. So the ratchet is tight and only the Outcome's number is wrong.
> 2. `src/model/collection/armour/ornament.ts:8-9` and `ornament.test.ts:3` claim the tile uses only +, −, ×, ÷ and square roots, so its bytes are "the same on every machine". But `segment()` at `ornament.ts:196` uses `Math.hypot`, which the JavaScript standard does not require to be correctly rounded.
>    - Effect: the SHA-256 holds V8's bytes only. A browser without V8 could round a texel differently, which would not be visible.
>    - Fix: use `Math.sqrt(du*du + dv*dv)` and restate the SHA if the bytes change, or soften the claim.
> 3. Gate gap in `kit.test.ts:59` and `:161-168`. The module-level `near` is the process's first build, and its digest is never read; the digest is checked only on the second and third builds. A defect that changed only a fresh worker's first build would therefore pass.
>    - No such defect exists today. In fresh Node processes the first build gives `3775938e`, whether the near form is built first or after the far form.
>    - Cheap hardening: also digest the first build.
> 4. The claim "same bytes on any thread" is held only under Node (`kit.test.ts:158`: all three builds run in Node).
>    - The kit uses `Math.sin`, `Math.cos` (`loft.ts:88-89`), `Math.hypot` (`:111`), `Math.acos` (`:253`) and `**`, none of which must be correctly rounded. The page's thread and its workers share one V8, so in Chrome they agree, and nothing on the page compares bytes with Node's.
>    - The triangle count depends on `Math.ceil(x − 1e-9)` thresholds (`loft.ts:256`). The e2e shows 54,366 in Chrome.
>    - In a browser without V8 (for example Safari on the M5, if the owner uses it), a flipped threshold is very unlikely. If one happened, the layer would warn once and keep the far form.
> 5. `plan.md:48` (Approach 4a) says the armour's landing "sets the flag" for sight distance. It set none, deliberately: `SIGHT_MATERIALS` stays 0 with a reason in `src/model/sight.test.ts:37-41`, and the spec says no material carries one. The Outcome does not mention this decision.
>
> **The five areas you asked about**
>
> - **Determinism and threads:**
>   - `vec.ts` matches three.js r186 formula for formula, in the same order of operations (`multiplyMatrices`, `applyMatrix4`, `normalMatrix` as `getNormalMatrix`, `lerp`, `normalize`).
>   - `vec.test` is bit-exact: Vitest's `toEqual` compares numbers with `Object.is`, which I confirmed in its bundle.
>   - Every module-level scratch value in the kit is written before it is read (`mesh.ts` scratches, `loft.ts` `sx`/`sz`/`nx`/`nz`, `sculpt.ts` `a3`/`b3`/`c3`), and the module-level constant vectors are never changed in place. There is no history dependence.
>   - Worker imports: the worker's chain from `form-kinds.ts` through `armour/form.ts` uses only local modules and type-only imports. The one re-export (`sculpt.ts:17`, of `roles.ts`) is a module already imported directly. No three.js.
> - **The pattern:**
>   - `buildForm` refuses: a pattern the builder did not declare, a declared one that is missing, a pattern that is not a `Float32Array` of four floats per vertex, and values that are not finite.
>   - `transferables` uses `arraysOf`, which includes the pattern (`forms.ts:232-234`), and `owned()` keeps every buffer distinct, so the transfer cannot be refused for a duplicate buffer.
>   - The two materials get separate programs: different `customProgramCacheKey` values, and a different `side`.
>   - The plain material's shader text is unchanged from before.
>   - The tile is made in the layer's constructor only over a patterned kind, and disposed in `dispose()`.
>   - `cut.attach(detail.materials)` gives both materials the clipping plane (`section-cut.ts:77-83`).
> - **The proxy and the far form:**
>   - three.js skips a material with `visible: false` in both the colour pass and the shadow pass (`WebGLRenderer.js:1904/1956`, `WebGLShadowMap.js:542/556`, three 0.186.1).
>   - The cap pass draws its own meshes with the cap material (`cap-pass.ts:41`, list built in `main.ts:80-85`), so the `cappedBySection` filter is needed, and it is present.
>   - The sight filter does not touch either armour material.
>   - The proxy is the only `visible: false` material in `src/`, so the picker change affects nothing else.
>   - The walk's collision filters by `isSolid` alone (`collision.ts:41-43`): the proxy is in, the far form (`solid: false`) is out.
>   - `foldMaterial` wraps the far material's own shader edits and cache key, and applies only once (`detail.ts:144-159`).
>   - The look target and the card still find 22973: the e2e checks `label.id`, and `labels.test.ts:45` now aims at the proxy but checks the tag.
>   - The near form's box exceeds the far form's by 4.6 mm in x only, so the proxy also keeps the walker off the near form.
> - **The tests:** I found no weakened assertions.
>   - `timeline.test` now maps a detailed piece's stand-in geometry back to its source with `sourceOf`, which is equivalent.
>   - `placement.test` checks the proxy where it used to check the plinth, and leaves out the far form's footprint and volume. The proxy's box contains the far form (both run from y 0 to the far form's top), so coverage is unchanged.
>   - `closure.test` gains one sheet entry with its reason.
>   - `DETAILED_OBJECTS` goes from 0 to 1, as the test file's own comment requires, with an equality check.
>   - No budget cap changed.
>   - I read these red proofs and each would fail as recorded: the picker skipping an undrawn material, the cap filter, the proxy walks, `materials`, `DETAIL_PLACES` and the patterned-material checks.
> - **Records:** the spec, AGENTS.md's gate lines (29,878 bytes) and the Outcome otherwise match the code. The mesh and triangle totals in the spec and the Outcome are consistent with the census (2,560,545 + 3,938 + 12 − 588).
>
> **What I checked:** I read the whole code and test diff, the whole of the files listed below, and the three.js sources cited above. I ran these unit files and all passed: `kit`, `proxy`, `vec`, `mesh`, `ornament`, `forms`, `detail-layer`, `detail-builds`, `pick`, `section-cut`, `detail-walk`. My own checks of the first-build digest, the crease counts and the two forms' boxes ran as Node scripts in the scratchpad; I changed nothing in the repo.
> - Files read whole: `far.ts`, `form.ts`, `standing.ts`, `vec.ts`, `mesh.ts`, `metal-light.ts`, `detail-pattern.ts`, `detail-layer.ts`, `forms.ts`, `proxy.test.ts`, `kit.test.ts`, `detail.spec.ts`.
> - Scratch scripts: `first-build.mjs` and `boxes.mjs`, in the coordinator's scratchpad.
>
> **What I could not check:**
> - I ran no e2e tests, `verify` or `budgets`; I rely on your run on `e2938b3`.
> - Pixels: whether the far form visibly folds away under the near form.
> - The near form's bytes in a browser without V8.
> - The Apple M5's budgets.
> - A possible one-time shader compile when the first patterned form enters during a walk. The page precompiles no programs, and no gate measures that frame.
>
> The untracked `docs/work/35_artifacts-and-exhibits/reviews/1_implementation.md` that was there at the start has disappeared during my run. I did not touch it, so another session must have removed it. HEAD is still `8590d79` and the working tree is clean.

## Findings and disposition

- **F0** (reviewer agent, 1), the Outcome's count of creases: fixed in the records commit after `c8e187d`. `CREASES` in `kit.test.ts` sums to 1,203, which the coordinator added up again.
- **F1** (reviewer agent, 2), `Math.hypot` in the ornament tile: fixed in `d143959`. The stroke's distance is now a square root of a sum of squares, and the tile's SHA-256 holds unchanged, so its claim of the same bytes on every machine now stands.
- **F2** (reviewer agent, 3), the kit's first build never digested: fixed in `c8e187d`. `kit.test.ts` digests its first build before any other; a fault planted in `standingArmour`'s first call alone turns it red and passed the test as it was (docs/learning/gate-proofs.md).
- **F3** (reviewer agent, 4), the same bytes held only under V8: accepted and stated. The page's thread and its workers share Chrome's V8, as Node does; the spec's Detailed forms now says the digests are V8's and what another engine's rounding could change (nothing seen; a form past its declared triangles keeps its cheap form, per `detail-layer.ts`). Desktop Chrome is the platform the gates run.
- **F4** (reviewer agent, 5), Approach 4a's "sets the flag": corrected in the plan. The armour's landing set no sight distance, for the reason `src/model/sight.test.ts` gives.
- Not a finding, a gap in coverage the reviewer named: no gate measures the frame in which the first patterned form compiles its program during a walk. The next detailed object's landing measures it (work unit 35, the mounted armour 22874).
- The record the reviewer saw vanish was this file's first draft, written by the review runner when both lanes abstained; the coordinator moved it out of the tree before capturing renders and wrote this one in its place.

## Verification

- The reviewed revision `8590d79`: `npm run verify` (119 files and 935 unit tests, typecheck, lint, build, 128 e2e tests) and `npm run budgets` (every budget held; ready 1,653 ms after navigation) passed on `e2938b3`, the tree before its last, docs-only commit; its deploy (Pages run 50192959602) passed its build and deploy.
- The fixes: `ornament.test.ts` and `kit.test.ts`, typecheck and lint on `d143959` and `c8e187d`; F2's red proof as recorded. `npm run verify` (119 files and 935 unit tests, typecheck, lint, build, 128 e2e tests) and `npm run budgets` (every budget held; ready 1,726 ms after navigation) passed on `c8e187d`, with this round's edits to the spec and the plan in the tree, which no test reads.

## Round outcome

Approved with five minor findings, none blocking: F0, F1, F2 and F4 fixed, F3 stated in the spec; no material issue remains, and the Codex lane over the detail layer's engine (review 0) is still owed.
