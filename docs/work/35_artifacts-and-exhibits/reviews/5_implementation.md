# Review 5: implementation

## Target

- Reviewed revision: `0f4a21f7ff8a1b75367bd9d81af171a4741abd9a` (met)
- Scope: diff against `01faae88814adc607468b908a74c7d4b2dab431a` (origin/main): the armour for man and horse 35739 ported from the studio into src and placed in the Arms and Armor Court's parade, front rank right (work unit 35), `3b916c9`..`0f4a21f` (10 commits, 71 files, about 5,250 lines added, most under `src/model/collection/armour/`)
- Question: does the landing do what work unit 35's plan says for this port (its landing record for 35739) and what the spec's Page: Detail layer, Materials, Budgets and Armours say, without side effects or regressions, and are its gates real?

## Reviewers and coverage

- Tree mutation audit: PASS (`git status --short` empty and HEAD `0f4a21f` before the review and after every run; scratch files only under the session's temp directory; this record is the only new file, left untracked for the coordinator)
- **claude** (ABSTAIN, not run): the standalone CLI's login has expired, as review 4 records.
- **codex** (ABSTAIN, not run): it refuses its two newest models for this ChatGPT account, and `gpt-6.1-terra` is at its usage limit until 2026-12-21, as review 4 records.
- **reviewer agent** (REPORT): the in-session fallback, one Claude Opus 5.5 agent with no part in the work, given the revision and the question. It read the target through git, ran 8 unit test files (46 tests), and ran scratch probes that load the repo's own modules through Vite's SSR loader outside the tree (a config and cache folder of their own) to build 35739's far form with and without candidate fixes; no e2e, no `npm run verify` and no `npm run budgets`, as its brief says.

## Reports

### Reviewer agent (verbatim)

### Review 5: the armour for man and horse 35739 ported and placed (01faae8..0f4a21f)

Reviewed: `01faae8..0f4a21f`, ten commits, every file as at `0f4a21f`. Runs: `npx vitest run` on kit, mounted, lochner, ornament, grid and proxy tests under `src/model/collection/armour/` (6 files, 27 tests) and on `src/repo-conventions.test.ts` and `src/cited-images.test.ts` (2 files, 19 tests), all green; scratch probes outside the repo, below. Not run: e2e, verify and budgets (the caller ran them on this tree: 985 unit tests, 139 e2e tests, every budget held). The items the brief lists as known are not reported again.

#### Verdict

Fix before pushing. Most of the landing does what the plan says: 22973's and 22874's forms keep their pinned bytes, 35739's three forms are pinned and built to the same bytes by both paths, no cap or bound was loosened, detail-aa.spec fails closed and has its red proof, and the placement and walk checks hold. But the far form's bands drawn as their mean tone, which the plan's choice (a) and the spec rest on, are not drawn on 11 of 35739's parts, and the test named for it passes with no band tone at all (M1); a second defect in the same path, hidden behind the first, would put the pauldrons' band tone on the wrong cells once M1 is fixed (M2). Both fixes are small and reach 35739's far form alone.

#### Material findings

##### M1. 35739's far form draws 11 parts with no band tone: `meanBands` reads a plate whose lines run downward as negative area

Where: `src/model/collection/armour/grid.ts:87` (the signed area) and `:99-100` (`most` and `cover`); the gate `src/model/collection/armour/lochner.test.ts:106-110`; the fixtures `src/model/collection/armour/grid.test.ts:23` and `:40`; the claims in `docs/design/spec.md:276` and the plan's landing record (`plan.md:150`).

What is wrong: `area = (fts[fj + 1] - fts[fj]) * (aOf(fi + 1) - aOf(fi))` is negative on a plate whose `ts` (or `as`) run downward, as many of 35739's do: the pauldron's main plate sorts its `ts` descending (`pauldron.ts:139`) and its lames run from `split` 0.031 down to `low` −0.066 (`pauldron.ts:130`). Then `own` is negative, `cover: own > 0 ? etched / own : 0` gives 0 at every corner, Sculpt blends nothing toward the band's far tone, and the part draws as plain steel. On such a plate `most`, seeded at −1, also picks the role with the least area in a mixed cell; no cell of 35739 has two non-etched roles there today (no vertex changes role under the fix), so that half is latent.

Failure scenario: beyond 12 m, where the layer swaps to it, 35739's far form draws its crinet, shaffron, saddle steels, fauld, pauldrons, couters, poleyns and bevor without their bands' tone: 287 of its 3,530 vertices keep plain steel's colour where Sculpt should blend them toward the band's far tone (it blends colour, roughness and metalness by that share), all 46 of the fauld's and 66 of the crinet's 122 among them. Their mean stored colour is 190.4 against 163.5 of 255 with the fix (16% brighter), up to about 25% on the crinet, shaffron and saddle (187, 191, 194 against 149, 151, 154 to 150, 153, 155). Where the mid form draws those bands' tone up to 12 m, these parts brighten at the swap, the step choice (a) was judged to avoid (not rendered here). The whole-object luminance at 12 m in the plan (126.4 against 127.6) could not show it, since the parts are a small share of the silhouette, and the readings in `372586a`'s message are of the peytral and crupper, which this does not reach, and of the rider as a whole. Gate gap: lochner.test.ts's test "draws its far form's bands as their mean tone" asserts only that no role carries `~` (no stripe), which passes with every band dropped, a check keyed on absence; grid.test.ts's fixtures all run upward (`lines` 0 to 1, the closed plate's `ts` [0, 1]), so neither test meets a downward plate.

How confirmed: a scratch build of 35739's far form through the repo's own modules (Vite SSR, outside the tree) gives the pinned SHA-256 `656afc20…`. With each cell's area taken as its magnitude it gives the same positions, normals and index, 22874's far form is unchanged, and 287 vertices change colour, by part: crinet 66, fauld 46, each pauldron 30, saddle 24, each poleyn 24, shaffron 18, bevor 9, each couter 8; none changes role. A probe on the real `lames` with 35739's pauldron numbers reads every row's cover as none.

Suggested fix: take each cell's area as its magnitude (`Math.abs`) in `meanBands`; add grid.test.ts fixtures whose `ts` run downward, and whose `as` do, with their expected roles and shares; make lochner.test.ts's mean-tone test positive, for example a crinet or fauld vertex of the far form carrying band tone (a colour off its plain steel's), or the far form's band share summed per part over a floor; re-pin 35739's `FAR_SHA256`. 22973's and 22874's far forms are untouched, since they do not set `meanFarBands`.

##### M2. In the far form, lames with `border.from` pair each kept band edge with the wrong lame's proud edge

Where: `src/model/collection/armour/loft.ts:443-447`.

What is wrong: `edges` is filtered to the lames from `border.from` on, and `inBorder` then pairs `edges[k]` with lame k's proud edge, k being the index in the filtered array, not the lame's. With 35739's pauldron (`down: 3`, `share: 0.42`, `etchFrom: 2`, riders.ts), the one kept edge, lame 2's at −0.0524, is paired with lame 0's proud edge at −0.0013, so the far grid marks as etched the three cells from 0.0067 to −0.0524, above the strip, and leaves the strip itself, −0.0524 to −0.066, plain. The near and mid loop (`loft.ts:461`) tests the lame's own k and is right.

Failure scenario: today it draws nothing wrong, only because M1 drops this plate's cover. With M1 fixed alone, each pauldron's far form puts its band tone on the three cells above the lowest lame's strip and none on the strip: 24 vertices of each pauldron differ between the M1 fix alone and both fixes. Any later armour whose lames set `border.from` meets it too; 22973's and 22874's pauldrons leave it unset, so their bytes are unchanged.

How confirmed: a probe on the real `lames` (an upright cylinder with 35739's pauldron numbers) printed the far border rows 0.0067 to −0.0175, −0.0175 to −0.0418 and −0.0418 to −0.0524 with `border.from` 2, against the near loop's −0.0524 to −0.0660; the scratch far build with both fixes against the M1 fix alone differs on 24 vertices of each pauldron (169, 172, 175 under the M1 fix alone against plain steel's 187, 191, 194 at y 2.0).

Suggested fix: take the lame as `k + (border.from ?? 0)` in `inBorder` (or filter after pairing), held by a unit test: a lames run with `border.from` whose far plate's etched rows are the near loop's strip.

Aside, not this landing's: `span(from, to, count + 1)` at `loft.ts:444` returns count + 2 lines (span(a, b, n) gives n + 1), so the far rows miss the lame boundaries; it came in at `68af2c9` and is pinned in 22973's and 22874's far bytes.

#### Minor findings

- m1. The shared patterned shader's changes reach the two armours already live: `src/viewer/detail-pattern.ts:185` (the flutes' shade box-filtered), `:188-196` (each mail link's edge smoothed over a pixel) and the flutes' relief taken as an analytic box-filtered slope change how 22973 (3,643 flute or rope vertices in its detailed form) and 22874 (2,969 flute or rope vertices, 1,847 mail) draw too: the same close up, filtered further off. The landing record says their forms keep their bytes, which is true, but not that their drawing changed, and only 22973's breastplate is read in the browser after it (detail.spec's speckle check, passing). The clamped `sin(πw)/(πw)` also lets the shade back in at up to 12.7% of its swing where a pixel spans 2 to 3 flutes (about 1.4% of the colour), where the old code drew it flat; negligible. Suggest a sentence in the record and the spec, and a look at 22874's mail and ropes at 3 to 6 m.
- m2. `AGENTS.md:89`: "each form Node's bytes in Chrome, page and worker" overstates: detail.spec's last test builds each placed armour's detailed and mid forms (`spec.md:206`), and the far forms are held by SHA-256 under Node alone. The old line's "the four forms" was exact; "the six forms" or "each detailed and mid form" would be.

#### Checks that pass

1. 22973's and 22874's forms keep their bytes: kit.test.ts and mounted.test.ts are not in the diff, so their far SHA-256 pins are unedited; `NEAR_DIGESTS` and `MID_DIGESTS` in digests-testing.ts keep 22973's and 22874's entries and add 35739's (`614118b5`, `34261ccb`); the armour test files pass.
2. 35739's near and mid digests are pinned through the page's path, the worker's path (structured clone and transfer) and a fresh kit (`vi.resetModules`), its far form by SHA-256 `656afc20…` (lochner.test.ts), and detail.spec's Chrome test is keyed on `PLACED_ARMOURS`. No randomness or clock in the builders (only sculpture/out.ts's phase timing); the module-level vectors are never written; wrap.ts's caches are keyed by each build's lofts in a WeakMap and cleared by `fitTo`; far.ts's geometry map holds one deterministic build per id. The determinism contract holds.
3. No bound loosened. Each changed expectation is a count the new object moves (`DETAILED_OBJECTS` 2 to 3, the parade's closure count 1 to 2, the card count 98 to 99, `FIT_OUT` 5 to 6, the reach and fit-out rows, the court's worst near set now "35739 near, 22874 mid, 22973 mid, 193195 triangles in 3 calls", detail.spec's forms). The caps are unchanged: mmw.test.ts (500,000 triangles, 162 meshes) and detail-near.ts (`NEAR`, 250,000 triangles and 32 calls) are not in the diff, and sight.test.ts keeps `MAX_SIGHT_TRIANGLES = 300_000` (line 85).
4. detail-aa.spec can fail: six fixed views, each asserting the camera and the layer's forms in both the frame and the 4x reference, the reference's canvas within `MAX_PIXELS`, and its comparisons written `!(d <= bound)`, so a missing pixel (NaN) counts against it and an empty window gives NaN, which fails; no skip. Its red proof is in gate-proofs.md.
5. Placement: the four riders stand on the platform that was there (x 61.5 to 88.5, z within 2.2 m of the court's axis; the riders within about 1.5 m of it), each with its walk proxy before its far form; proxy.test.ts holds the walker off both kit riders, and reach.test.ts and fit-out-labels.test.ts reach and look at 35739 from its card's view.
6. AGENTS.md: 29,979 bytes counted as the convention test counts them (29,843 UTF-8 bytes and 136 newlines), from 30,000; the shortening drops the phrase "on what it checks" and folders repeated within a line (all 19 shortened paths exist), no fact; the new and changed gate lines are true of their tests but for m2.
7. Conventions: the longest changed file under src/, scripts/ or tests/ is 496 lines (reach.test.ts, sculpt.ts); no `import.meta.env` or `process.env` under src/; repo-conventions.test.ts and cited-images.test.ts pass.
8. Shared code otherwise: sculpt.ts's new encoding keeps the first four kinds' values (z 1, y 2k plus across), which the unchanged 22973 and 22874 digests confirm; the normals moved unchanged to patch-grid.ts; `storedPattern` makes Chrome's detailed form Node's; mounted.ts's 35739 entry shares no state with 22874's build.

## Findings and disposition

- M1 (material), 35739's far form draws 11 parts with no band tone, since `meanBands` reads a downward plate's area as negative, and lochner.test.ts's mean-tone test is keyed on absence: fixed in `f181cafc89a7a38b06165b875523e09562f4bf81`. Each cell's area is taken as its magnitude. grid.test.ts runs the open plate with its rows, and with its columns, downward and requires the same covers and roles as upward, and requires a cell a quarter velvet to take the plate's own role either way. lochner.test.ts now requires band tone on every part of the far form whose mid form is etched, except the helmet, gauntlets and sabatons, whose far shapes take no band in any armour. On the signed area both fail, the second naming the crinet, fauld and both pauldrons. The geometry, the triangles by role and part, and 22874's far bytes are unchanged; 287 vertices change colour, as counted here.
- M2 (material, latent until M1 is fixed), the far form's lames with `border.from` pairing each kept band edge with the wrong lame's proud edge: fixed in `7f85abdde89754bc05821efd660035c83141815f`. Edge n is paired with lame `first + n`. grid.test.ts runs four lames with the border from lame 0, 1 or 3, both ways and with the proud edge either way, requiring at least one far stripe, each inside a named lame's strip. It also requires 35739's pauldron run to give exactly the row [−0.066, −0.05242]. Both fail on the old pairing. 35739's `FAR_SHA256` is re-pinned to `81cb7c26…`; its near and mid digests and 22973's and 22874's bytes are unchanged.
- m1 (minor), the shared shader's mail and flute changes reach 22973 and 22874 unrecorded: checked and recorded in the plan's landing record (`0772d2b1dc03d2c17ddfb681da6f030e88fd887e`). Page renders at 1 and 2 m of 22973 and 22874 were compared between `01faae8` and the repaired tree. 22973's flute edges lose their dark dashes at 1 m. 22874's ropes read a little softer at 1 m (3.1% of a rope crop's pixels moved more than 8 levels). Its mail is identical at 1 m, and at 2 m has the same mean (53.8 against 53.6) at lower contrast (0.03% of pixels moved more than 24 levels).
- m2 (minor), AGENTS.md's "each form Node's bytes in Chrome": fixed in `e8d6bffcae3207fc9ee03d4724dec0e068fab2b4`, "each near and mid form Node's bytes in Chrome" (29,992 bytes).
- The aside on `loft.ts:444` (the far rows miss the lame boundaries, and the worker found that a run can lose a lame's far stripe altogether, for example the second of four lames at share 0.35): left. It is not this landing's: it came in at `68af2c9` and is pinned in 22973's and 22874's far bytes. It goes to the next change of the far forms, which first checks whether any placed armour loses a stripe.

## Verification

- The reviewer, at `0f4a21f`: `npx vitest run` on `src/model/collection/armour/{kit,mounted,lochner,ornament,grid,proxy}.test.ts` (6 files, 27 tests) and `src/repo-conventions.test.ts` and `src/cited-images.test.ts` (2 files, 19 tests), all passing.
- The reviewer, outside the tree: scratch probes through Vite's SSR loader built 35739's far form to its pinned SHA-256 `656afc20…`, then with M1's fix (same geometry, 22874's far form unchanged, 287 vertices' colour changed) and with both fixes (263 vertices; the two differ on 24 of each pauldron's); a probe on `lames` printed the far border rows of M2.
- Not run by the reviewer: `npm run verify`, `npm run budgets` and e2e; the caller reports both gates passing on this tree (985 unit tests, 139 e2e tests, every budget held).
- Repairs, checked once by the coordinator at `0772d2b1dc03d2c17ddfb681da6f030e88fd887e`:
  - I read both source changes against the suggested fixes: `Math.abs` on the cell's area, and the lame `first + n`.
  - `npx vitest run` on grid.test.ts and lochner.test.ts: 2 files, 12 tests passing.
  - I read the redone far check at native size and at 4x. The mid form is unchanged pixel for pixel. The far form's crinet now carries the band tone the mid form shows.
  - The worker ran `npm run verify` on `e8d6bff`: 126 files, 989 unit tests, typecheck, lint, build and 139 e2e tests. It also ran `npm run budgets`, where every budget held: page ready at 2,023 ms, the model's build 558 ms of it. The plan commit after `e8d6bff` is docs only.

## Round outcome

Pass after repairs. Both material findings are fixed, each held by a test that fails on the old code, and both minor findings are addressed. The aside is left, with its reason, for the next change of the far forms. Not a finding of this review but noted with it: at 12 m the far form's peytral and crupper still read flatter and whiter than the mid form's etched grey-white. That is recorded in the plan for the court-colour pass.
