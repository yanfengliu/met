# Review 1: integration

## Target

- Reviewed revision: `3bc06c84db3afded2739a4fc8e8f19516ea85284` (met)
- Scope: full tree

## Reviewers and coverage

- Tree mutation audit: PASS (git status and git diff HEAD unchanged)
- **codex** (KEEP): model `gpt-6.3-astra` · effort=max
- **claude** (KEEP): model `claude-opus-5-5` · effort=max · contextWindow=1000000 · cost=$1.4835 · tools: Bash=8, Read=14, Grep=12

## Reports

### codex (KEEP)

**Verdict: Abstain.** Local source inspection was unavailable. I could not verify either commit or inspect the release candidate.

No release approval or regression assessment is possible. No files were changed, and no tests or builds were run.

### claude (KEEP)

**Verdict: approve.** I found no material defect in the parts I read. HEAD is 3bc06c8, origin/main is d29eee4, the merge base is origin/main, and the range has 107 commits. I only read source and diffs. I ran no tests, builds or browser, so the release still needs its own gates.

**What I checked**

- **Triangle ceiling and sequence:** `src/build/sequence.test.ts:25` still caps the model at 3,000,000 triangles, asserted at `:178`. The only change in that file is the approved detailed-object count, 22 → 2497 (`:32`). `Timeline` can now take steps prepared earlier, but it still batches them in sequence order (`src/build/timeline.ts:87-93`, `:153`).
- **No runtime fetch:** there is no `fetch`, XHR, WebSocket or remote import under `src/`. The light field loads as local bundled chunks (`src/viewer/light/field-shape.ts:8`).
- **Failed helper workers:**
  - When a helper fails or errors, its question goes back to the page (`src/viewer/helpers.ts:102-109`, `:124-133`). If the browser refuses workers, the page's own thread does the work (`helpers.ts:49-56`, `src/viewer/head-start.ts:21-25`).
  - The light download can't deadlock on a machine with no helpers. The first `finish` runs during the build (`src/viewer/first-model.ts:107`), and after it `duringBuild` answers on the page thread (`helpers.ts:70-72`).
  - The visitors' workers fail cleanly (`src/life/cast/factory.ts:78-81`): the page logs the error and shows no people (`src/life/visitors.ts:220`).
- **Requests while programs arrive:** a floor, cut or preset chosen before the rooms are linked is held and applied once (`src/viewer/first-choice.ts:28-41`). Esc and moving the camera cancel it (the Escape handler and `rig.onUserMove` in `src/main.ts`). A cut asked for during loading is applied once everything has arrived, not dropped. Walk mode holds an interior spawn until the rooms are there; the plaza spawn places at once (`src/walk/walk-mode.ts:257-258`).
- **Layer masks and collision:**
  - The page holds back only meshes the section cut clips (`src/viewer/early-links.ts:69`).
  - The floor view only handles meshes the cut does not clip: `isLandscape` is `!cutBySection` at `src/viewer/floor-view.ts:35-36`, which this range doesn't change. So the masks it saves and restores (`:86`, `:115`) can never be the waiting mask.
  - The sight filter skips waiting meshes (`src/viewer/sight-view.ts:171`).
  - Collision reads no layers (nothing under `src/walk/` touches them), so a wall that isn't drawn yet still blocks the walker.
- **No hang on program readiness:** a kind with no new programs counts as ready (`early-links.ts:120`). `__shotReady` waits for every batch to arrive only when the page opens on its own view.
- **Visits test different crowds:** each replay writes `seed=` into the query once (`scripts/visit/run.ts:54`). The control run uses the other seed (`:200`). It must agree 0 with the main run, while same-seed runs must agree 1 (`:169-173`, `scripts/visit/checks.ts:62-71`). A crowd that ignored its seed would fail.
- **Doors shared by walker and crowd:** when the walker uses a door, the crowd loses its hold on it (`src/viewer/doors.ts:237`). The crowd only shuts doors it opened itself (`:248-255`).

**Not inspected:** the crowd simulation and cloth internals, the light bake and room survey scripts, geometry and shaders inside the model chapters, gallery data, and the e2e test bodies. I didn't measure the triangle total, frame times or the 4 s cold start; the gates have to show those.

**Residual, not a finding:** in a `?shot=1` capture, if the visitors' worker fails, the crowd never counts as settled, so `__shotReady` is never set (`visitors.ts:224-226`). The capture fails with a timeout, which is visible, and the live page is unaffected.

## Findings and disposition

Claude approved the parts inspected and raised no blocking finding. The capture timeout on a failed visitors worker is deliberate. A still with the whole crowd missing should fail. The live page reports that error and the visitor can continue. Codex could not read the tree and abstained. The runner's KEEP means a report was saved. Only Claude assessed this change.

The count in origin/main was 22. At the start of the handoff it was 23. The owner's approval covers the one line from 23 to 2,497, checked with `git diff 68212766..3bc06c8 -- src/build/sequence.test.ts`. The three million triangle ceiling stands.

## Verification

Pre/post `git --no-optional-locks status --porcelain` and `git diff HEAD` matched with zero mutations.

The coordinator compared builds from Node, Chrome, their workers and the order used by the page at 195ef58. All produced 2,732,973 triangles and 840 meshes. The focused opening, helper, texture, deterministic construction and visit checks passed. The final unit and browser gates, performance measurements and visual assessment are separate. See [the work record](../plan.md).

## Round outcome

One approval on the stated coverage and one abstention. No code change requested. Release still depends on the gates.
