# Review 3: implementation

## Target

- Reviewed revision: `65fa8fbbb1b2e502ef04592e07c06afb8d0f7d2c` (met); repairs checked at `31dea3f630c4eeac847e09c5db8fa7cbb5c763f7`
- Scope: diff against `a99c2f8`: Landing 1 of the Arms and Armor Court, the mid forms (design A), 35936 out of the court and 22874's lance, `0dade3a`..`65fa8fb` (10 commits); the repairs `f2d875b`..`31dea3f` (8 commits)
- Question: does the landing do what work unit 35's plan (design A) and the spec's Detail layer and Detailed forms say, without side effects or regressions, and are its gates real?

## Reviewers and coverage

- Tree mutation audit: PASS (the reviewer reported the repository untouched after both passes; the coordinator's git status was clean)
- **claude** (ABSTAIN, not run): the standalone CLI's login has expired since review 0, as in review 2.
- **codex** (ABSTAIN, not run): it refuses its two newest models for this ChatGPT account, and `gpt-6.1-terra` is at its usage limit until 2026-12-21, as in review 2.
- **reviewer agent** (REPORT): one fresh Claude Opus 5.5 agent with no part in the work, given the code and the question. Read-only in the tree; it ran targeted unit tests, its own Node and headless-Chrome harnesses (the four digests on the page's thread) and planted mutations in a copy outside the tree; no e2e.
- **repair check** (REPORT): the same agent, bounded to whether each repair resolves its finding without side effects; 14 planted mutations, and four section cuts rendered in headless Chrome on the GPU before and after the repair.

## Reports

### Reviewer agent (verbatim)

### Review: work unit 35, Landing 1 (65fa8fbbb1b2e502ef04592e07c06afb8d0f7d2c against a99c2f8932a3ba84f86e915e6a80f3b5af8d9155)

Reviewer of record, independent of the work. Bounded to the brief: does the landing do what it claims without side effects, and are its gates real.

#### Verdict

Approve with findings. The tier rule, the layer's swaps and step-downs, the API's refusals, the forms' bytes and 35936's removal all do what the landing claims, and the new gates are real: each claimed red proof I reran failed. All eight findings are minor. None makes the page wrong today. Four are gaps in the gates or the spec that the next landing's fuller court (five riders and six standing armours, near the budget) will reach. One is a side effect of the lance under the Main floor's cut. Three are stale or trimmed documents.

#### Findings

##### F0 (minor): the spec's tier-rule guarantees are stated by distance and with no conditions, but they hold only by rank

Where: docs/design/spec.md:196 ("So a nearer object is never drawn coarser than a farther one, every object within its detailed form's reach is drawn in detail unless the detailed forms of nearer ones used up the budget…"). The rule: src/viewer/detail-near.ts:118-131. The precondition, a comment only: src/model/sight.test.ts:27.

Scenario: `nearSet` ranks by distance over outer reach (times 0.85 while drawn). An object with no mid form takes its detailed form as a first step, and first steps go on after the stop (detail-near.ts:122-127), as the spec's own rule says. So the guarantee fails by distance in three cases, all reproduced in my harness `review-near.test.ts`:

- (a) Budget 10,000. Three objects: 0.5 m off (mid 1,000, near 6,000), 1.5 m off (mid 2,000, near 6,000) and 2.5 m off (no mid form, 1,500). Result: near, mid, near. The 1.5 m object is coarser than the 2.5 m one, so for such objects the spec's rule and its guarantee contradict each other.
- (b) Two objects within 3 m: one 2.0 m off with mid reach 6, one 2.9 m off with mid reach 12. Result: the farther one in detail, the nearer one in its mid form.
- (c) While one object is drawn and the budget binds, its 0.85 keep lets it hold its detailed form at 2.9 m while an undrawn object at 2.6 m gets its mid form.

None of these happens on the page today. Both armours share 3 m and 12 m and both declare mid forms, and the court's worst set is 129,048 triangles, far under the budget. But the court in plan.md:118 reaches 249,998 triangles, so case (c) will occur while walking. Any later object with other reaches, or with no mid form, makes (a) or (b) possible. The court grid would flag (a) or (b) in the court loudly, but it would read them as `nearSet` faults even though `nearSet` follows its rule. No unit test pins the no-mid case: mutation N2 (skip a no-mid object once the near steps stopped) passes detail-near, detail-tiers and sight.

Fix:

- State in the spec that the guarantees hold in rank order (distance over outer reach, a drawn object's times 0.85). Rank order is distance order only among objects that share their reaches and have nothing drawn.
- Say what an object with no mid form does after the stop, or make its detailed form a near step if the coordinator wants the guarantee to hold for it.
- Assert in the court-grid test that the court's objects share their reaches and declare mid forms, so a broken precondition fails by name.
- Pin the no-mid case in detail-near.test.ts.

##### F1 (minor): no test holds a near step that lands exactly on the budget

Where: src/viewer/detail-near.ts:129 (`if (triangles + more > rule.triangles)`), and its tests in src/viewer/detail-near.test.ts.

Scenario: mutation N1 (`>` made `>=`) passes detail-near.test.ts, detail-tiers.test.ts and sight.test.ts. A later edit that refuses a near step filling the budget exactly would land green. A mid step at exactly the budget is pinned (the deterministic 10,000 case); a near step is not. The code is right today: in my harness an object of 2,000 mid and 10,000 near under a 10,000 budget is drawn in detail, 10,000 triangles.

Fix: add a deterministic case in detail-near.test.ts where a near step ends exactly on `rule.triangles` and is taken, and one a triangle over that sets the stop.

##### F2 (minor): no test holds the kept forms' users across tiers

Where: src/viewer/detail-layer.ts:405-413 (`leave`) and :432-438 (`evict`). The tests: src/viewer/detail-tiers.test.ts and detail-layer.test.ts.

Scenario: mutation L1 makes `leave()` take a user from the detailed form's key whatever tier was drawn. It passes both test files. Under that mutation:

- An object leaving its mid form leaves that form's users at 1 for good, so the form is never evicted and the 48 MiB cap can be passed.
- The same leave drives the detailed form's users to -1. The next time the object is drawn in detail, its form reads 0 users, and `evict()` can dispose the geometry of a mesh still in the scene.

The code is right today; the gate would not catch this regression.

Fix: a detail-tiers test with a small `cacheBytes` that takes an object near, then mid, then out, then near again, and checks each kept key's users. Or check that a drawn form's geometry is never disposed while an idle form is dropped.

##### F3 (minor): a failed detailed form leaves its object in the mid form, but the spec and the warning say the cheap form

Where: src/viewer/detail-layer.ts:374 (the mid form stands in for a wanted detailed form that is not there), and :255 (the warning "Its objects keep their cheap forms."). docs/design/spec.md:198 ("…is warned of once on the console, and its objects keep their cheap forms").

Scenario: in my harness `review-layer.test.ts`, an object 2 m off has a detailed kind that throws and a mid form that builds. It is drawn as `detail:0:mid`, the layer is settled, failed is 1 and the warning comes once. Within its detailed form's reach it stays in its mid form for good. That is a sensible fallback, but the spec and the console say otherwise, and no test pins it: detail-tiers.test.ts:121 tests only a failed mid form.

Fix: word the spec and the warning as "keep their mid forms where those are built, else their cheap forms", and pin the case in detail-tiers.test.ts.

##### F4 (minor): 22874's lance takes it out of the detail layer under the Main floor's cut

Where:

- The lance: src/model/collection/armour/mounted.ts, its top 4.24 m up in the armour's frame.
- The cut rule: src/viewer/detail-near.ts:104 (`if (cut !== null && object.box.max.y > cut) return;`).
- The Main floor's cut at 7.8 m: src/viewer/floors.ts:69.

Scenario: the lance raised 22874's world box top from 6.88 m to 8.71 m. With the floor picker's Main floor chosen, or any hand-set cut between 6.88 and 8.71 m, the near set never wants 22874. Zoomed in on the court, the court's centrepiece is drawn in its far form (4,281 triangles), clipped and capped at 7.8 m, while 22973 beside it is drawn in detail. My harness `review-lance-world.test.ts` shows it from the card's view (`FIT_OUT_VIEWS`, 2.17 m off): with no cut, 22874 is wanted in detail; with the cut at 7.8 m, nothing is wanted. Before the lance the box was wholly under the Main cut, so this is new, and neither the spec nor a test mentions it.

Fix: decide. Either record it as a known limit (spec, Detail layer: The cut, or Collection: Armours), or have the cut rule read a box that leaves the lance out, so the armour stays in the layer under the Main floor's cut.

##### F5 (minor): the lance clearance test reads only the detailed form, and only vertices

Where: src/model/collection/armour/mounted.test.ts:106-151.

Scenario: the test checks that no vertex of another part lies within 5 mm of the shaft's surface, and only in the detailed form. It would pass:

- a plate whose triangle crosses the shaft between that plate's vertices;
- any crossing in the mid and far forms, which it never reads. Their lance is the far form's square tube on five stations (`sc.far` is true for mid too), and their plates are coarser.

My harness `review-lance.test.ts` measured each form's clearance, by vertices and then by sampled triangle faces:

| Form | By vertices | By sampled faces |
|---|---|---|
| Detailed | 9.8 mm | 9.7 mm (to the right sabaton) |
| Mid | 27.1 mm | 19.9 mm |
| Far | 25.7 mm | 18.0 mm |

So today's forms are clear, but the gate would not catch a crossing between vertices or at the other levels.

Fix: run the same check on the mid and far forms (`mountedArmour(piece, {}, 'mid' | 'far')`), and test points inside each other part's triangles (centroid and edge midpoints), not only its vertices.

##### F6 (minor): stale counts and comments

Where:

- README.md:19 still says "94 placeholders"; after 35936's removal there are 93 (it said 94 correctly at a99c2f8).
- docs/design/spec.md:274 says mounted.test.ts holds "its 48 parts"; with the lance there are 49 (mounted.test.ts:45, and 49 at every level in my harness).
- src/viewer/facts.ts:66-67: the `detail` comment does not mention the count drawn in mid forms, which spec.md:236 and `DetailFacts.mid` do.

Fix: update all three.

##### F7 (minor): AGENTS.md dropped facts to stay under its 30,000-byte limit

Where: AGENTS.md:116 and :122 at 65fa8fb.

Scenario: to make room for the new detail-layer lines, 65fa8fb cut two facts that have nothing to do with this landing:

- The Capture line now says `npm run shots` "prints the revision, GPU and times". It no longer names the dirty flag or the build, ready and frame times; the dirty flag is what tells a capture of an uncommitted tree.
- The audit line no longer gives the two commands. In particular it no longer says `audit:runtime` is `npm audit --omit=dev --audit-level=high`.

An agent reading AGENTS.md now has less to go on.

Fix: put them back and trim words elsewhere, or accept the loss knowingly in the commit's record.

#### Checked and found sound

**The tier rule against the stated rule** (src/viewer/detail-near.ts):

- Objects rank by distance over outer reach (times 0.85 while drawn in either tier), ties broken by index.
- The first step is the mid form, or the detailed form when there is none, and costs one call. The run ends at the first first step whose triangles or calls do not fit.
- The near step is taken only by an object that has a mid form and is within its detailed reach (times 1.15 while drawn in detail). It costs the difference in triangles and no call. The first near step that does not fit stops every later near step, while first steps go on.
- "Ahead" lists the forms within 1.4 times their own reach that are neither chosen nor drawn in that tier, in rank order, mid before detailed.
- The edge cases:
  - An object with no mid form takes its detailed form as a first step (see F0).
  - A mid form larger than its detailed form cannot reach the rule: the API refuses mid triangles at or above the detailed form's, and a mid reach at or under it.
  - Equal ranks fall to index.
  - The budget hit exactly: right for both steps, but pinned only for mid steps (F1).
- The random 200-round test recomputes tiers, the stop and ahead exactly. Mutations N3 to N6 (rank by the detailed reach, ahead's order, drawn forms counted ahead, the first step's call not counted) each fail a test.

**The layer** (src/viewer/detail-layer.ts):

- A swap is a leave and an enter in one frame, the fold's byte back at 255 before the frame draws. The mid form stands in while the detailed form is not there.
- A step-down happens in the same frame, outside the two enters. Or, while the mid form is not there, the object goes out to its cheap form, which the spec says (spec.md:198); with the mid form built ahead that is the rare case. So "no frame draws neither" holds for swaps, and for step-downs with the mid form kept.
- `settled` waits for each wanted object's chosen tier, or for that tier's failure, and the shot-ready frame waits on `detail.settled` (src/main.ts).
- `dispose` frees the workers, the kept geometries, the materials and the state texture.
- Eviction drops only forms with 0 users. The users are right today (F2).
- The claimed red proofs P3 (a swap with a frame of the cheap form), P4 (settled by any form) and P5 (no step-down) each fail detail-tiers.test.ts.

**Hold and keep per tier:**

- The outer hold applies while the object is drawn in either tier; the detailed hold only while it is drawn in detail.
- The keep applies to any drawn object.
- Ahead skips the tier that is drawn (mutation N5 fails a test).

**The API** (src/build/detail.ts:71-104). It refuses:

- a mid form that is not an object, or is null;
- a bad mid record;
- mid triangles that are not whole numbers, are 0 or less, or are at or above the detailed form's;
- a mid reach that is not finite, or is at or under the detailed reach;
- an outer reach past the material's sight distance.

`frozenDetail` deep-freezes a `structuredClone` of each tier's record, and the layer refuses an unregistered mid kind. Six refusal tests and a freeze test hold these.

**Float32 and bytes:**

- The mid level builds through the same stored-value paths as the near forms: `storedDistanceSq` for the patch diagonal and `storedNormal` in sculpt.ts, and the float32 positions in sculpture/out.ts for the wrap drops.
- Headless Chrome 159 builds all four forms on the page's thread to the pinned digests: 22973 detailed 77fbaf73, 22973 mid 984fc786, 22874 detailed 031571eb, 22874 mid 9c2a6bf7.
- It does so in three orders: all four forward, all four backward, and the mid forms alone (and 22874's mid alone). So no build order or kit cache state changes the bytes.

**Far forms:**

- 09a04d4 (the mid level) leaves both far forms byte-identical.
- 4c3db7b (the lance) changes 22874's far form on purpose: 4,225 to 4,281 triangles, SHA-256 re-pinned, and its message says so.
- So "the timeline's far forms are unchanged" holds for the tier work, not for the landing as a whole.

**The court-grid test** (src/model/sight.test.ts:192-218) is a real gate. The claimed red proofs P1 (the near step within half the reach) and P2 (near by the detailed reach) each fail it. Over 0.25 m at two eye heights it checks:

- the budget;
- detail within reach unless used up, and mid only after a nearer object's detailed form did not fit;
- far only once the mid form does not fit;
- nothing beyond reach;
- the set stable when its own result is drawn;
- every court object within detailed reach of some point;
- `COURT_WORST`.

The budget never binds in today's court, so the unit tests, not real data, exercise the budget branches. The precondition caveat is F0.

**tests/e2e/detail.spec.ts** (read, not run):

- The link check while walking is now `toEqual([])`, stronger than before.
- The walk starts 14.25 m off (my harness). The mid form is wanted from 12 m. The detailed form is ahead from 4.2 m and wanted at 3 m, which leaves the 0.12 to 0.56 s worker builds the spec records time to arrive at the 2 m/s walk.
- From the first drawn frame on, it asserts that no frame draws neither form. Frames are classified by triangles without ambiguity, 22973's mid form included.
- The `shot=1` facts are exact on wanted, drawn, mid, triangles, calls and failed, and on kept plus building.
- The card view's "wanted 1" rests on 22973 standing 12.05 m off, 5 cm past its mid reach. The test's header says so, and it fails loudly if either armour moves.
- The four-digest test builds from the records the model declares, on the thread and in a module worker; my Chrome harness independently reproduces the thread half.

**35936's removal:**

- It is out of picks.ts, catalogue.ts and the spaces-a.ts placement.
- The tests' counts go from 94 to 93 (catalogue, labels, reach, artwork-tags), and the art card's from 99 to 98 (93 placeholders and 5 fit-out records).
- docs/research/collection.md is updated, and catalogue.test.ts's "the other 97" is right.
- The only other mention in source is a colour hex that happens to contain 35936, in src/model/galleries/objects-7.ts. README is F6.

**The lance:**

- 49 parts at every level. Detailed 110,106 triangles, mid 29,786, far 4,281; the lance itself is 200 triangles detailed and 56 mid and far.
- Nothing of the finished model stands where it rises: over the horse and rider, up to 8.76 m within the armour's plan, only the whole-site boxes of the terrain and park paths meet the region.
- The clearance test is real for vertices (F5).

**No test weakened:**

- The bound went from 110,000 to 110,500, but the exact count is still pinned by `PLACED_ARMOURS` and the digest, and 110,000 was no spec figure.
- The card view's e2e masks building and kept separately but holds their sum exactly, since forms are now built ahead.
- The e2e link check is stronger, and the random test's ahead check is now exact equality.
- `DETAIL_PLACES` is restated with the mid forms' exact sets.

**The documents-only tail:** `git diff --stat 9974c5e 65fa8fb` touches only AGENTS.md and docs/work/35_artifacts-and-exhibits/plan.md (see F7).

#### What I ran

**Setup:**

- Repository read-only throughout: no edits, commits, stashes or checkouts. HEAD was 65fa8fb and the tree clean when I checked.
- A copy of 65fa8fb made by `git -c core.autocrlf=false archive` into scratch (review-35-landing1/tree). It is byte-identical to the revision except that vitest.config.ts has its own `cacheDir`. Its node_modules is a junction to the repository's.

**Vitest on the copy, all passing:**

- detail-near, detail-tiers, build/detail and detail-layer: 4 files, 57 tests.
- sight, kit, mounted, catalogue, art-card, artwork-tags, placement, labels, met-catalogue-fit-out, forms, detail-builds, detail-walk, fit-out-labels and sequence: 14 files, 101 tests.
- reach, closure, fit-out, timeline, sight-cost, door-fit and the armour and sculpture kit tests: 14 files, 80 tests.

**Mutations on the copy** (tools/mutate.py: one unique replacement, the named test files run, the file restored and checked byte for byte against the revision):

- Passed (gaps):
  - N1, near-step `>` made `>=`: detail-near, detail-tiers, sight.
  - N2, no-mid object skipped after the stop: the same three.
  - L1, `leave()` users by the detailed key: detail-tiers, detail-layer.
- Failed (caught):
  - N3, rank by the detailed reach.
  - N4, ahead's order.
  - N5, drawn forms counted ahead.
  - N6, the first step's call not counted.
  - The claimed red proofs P1 and P2 (sight court grid) and P3, P4 and P5 (detail-tiers).

**Harnesses** (scratch copy only):

- `review-near.test.ts`: the edge cases in F0 and F1.
- `review-layer.test.ts`: the failed detailed form beside a mid form (F3), and a step-down.
- `review-places.test.ts`: distances and near sets at the e2e's places.
- `review-lance.test.ts`, `review-parts.test.ts`, `review-top.test.ts`: clearance by vertices and sampled faces at three levels, parts and triangles per level, the tops with and without the lance.
- `review-lance-world.test.ts`: what of the model stands where the lance rises, and the near set under the Main floor's cut.

**Headless system Chrome 159** with its own profile, on a rolldown bundle of the copy's form builders: the four digests on the page's thread, in three orders.

**Not run, per the brief:** `npm run verify`, `npm run budgets` and Playwright. The worker reports both gates passing on 9974c5e, and I confirmed the two commits after it change only AGENTS.md and plan.md. The e2e's worker half of the digests is therefore taken from the worker's run, not mine.

### Repair check (verbatim)

### Repair check: work unit 35, Landing 1, review findings F0 to F7 (65fa8fb..31dea3f)

Bounded to the coordinator's question: does each repair resolve its finding without side effects, and does a test hold it? I read the eight commits at 31dea3f630c4eeac847e09c5db8fa7cbb5c763f7 (f2d875b, 222dfe1, 9984de8, c84532e, ccf2b95, 8e25877, 329a8a5, 31dea3f).

#### Verdict

All eight are resolved. Each code repair is held by a test, and every mutation I planted against the repairs was caught: 14 of 14 red. F4's side effect is acceptable. A cut through an armour now shows its detailed or mid form clipped, and it opens exactly as the far form did under the same cut: hollow plate shells and a hollow horse. It exposes nothing new, and I saw no rendering defect in four views compared against the pre-repair page. Nothing blocks landing.

#### Common setup

- Repository read-only throughout; HEAD was 31dea3f and the tree clean.
- Two copies of 31dea3f made by `git -c core.autocrlf=false archive` into scratch: tree2 for tests and mutations, tree3 for serving. Each has its own Vite and Vitest `cacheDir` in scratch and node_modules as a junction.
- The pre-repair copy of 65fa8fb from the first review was served beside tree3 for comparison.
- Targeted Vitest on tree2: 16 files, 126 tests. All passed except one case in src/repo-conventions.test.ts, which runs `git ls-files` and fails only because the copy is not a git repository; its AGENTS.md size check passed.
- Mutations ran through tools/mutate2.py, which restores each file and checks it byte for byte. I confirmed the six mutated files equal 31dea3f's afterwards.

#### F0: the tier rule's guarantees stated by distance, holding only by rank — resolved

**Read:**

- docs/design/spec.md:196: "What this guarantees holds in rank order, not by distance…", the precondition named, and the three cases (longer mid reach, keep up to about 1.18 times, no mid form past the stop).
- src/viewer/detail-near.ts:11-17 (header).
- src/viewer/detail-near.test.ts:128 ("keeps its guarantees in rank order, not by distance…"). It holds my review's three harness cases: no mid form past the stop (9,500 triangles), mixed reaches, and keep while drawn, with the undrawn control.
- src/model/sight.test.ts:198-207: the court grid now asserts by name, before reading a place, that the court's objects declare mid forms and share their reaches.

**Ran:**

- Mutation N2 (skip a no-mid object after the stop), which passed before: now red in detail-near.test.ts:128.
- A new mutation, 22874's mid reach 11 m against 22973's 12 m (far.ts `armourDetail`): red in the court grid by the precondition's own message, "the court's objects with no mid form or reaches unlike 22874's: … '22973: 3 m, mid 12'".

**Side effects:** none. The change is documents, tests and one assertion.

**Verdict:** resolved; the spec now says what the rule keeps, and both the cases and the precondition fail by name.

#### F1: no test for a near step exactly on the budget — resolved

**Read:** src/viewer/detail-near.test.ts:119 ("takes a near step that ends exactly on the budget, and stops at one a triangle over it"). Its two cases:

- 2,000 plus 8,000 lands exactly on 10,000, and the step is taken.
- A step one triangle over the budget stops the near steps, so a second object's 100-triangle near step that would fit is also refused.

The rule it holds is src/viewer/detail-near.ts:136.

**Ran:**

- N1 (`>` made `>=`), which passed before: now red.
- A new mutation that drops the stop (`stopped = false`): red in the same test.

**Side effects:** none; tests only.

**Verdict:** resolved; both edges of the budget are pinned.

#### F2: kept forms' users not tested across tiers — resolved

**Read:**

- src/viewer/detail-tiers.test.ts:173 ("counts the objects drawn in each kept form…"). It has two parts:
  - A roomy cache, sized for one vessel's two forms, walked near, then mid, then out while the other vessel takes its mid form, then near again. Its trace asserts the forms kept at each place.
  - A one-byte cache holding two drawn detailed forms until they leave.
- A `vi.spyOn` on `BufferGeometry.prototype.dispose`, restored in `finally`, sends the same event and records any disposal of a geometry a layer mesh still draws. The test asserts there are none and that idle forms were dropped.
- The code it holds: src/viewer/detail-layer.ts:411-418 (`leave`) and :439 (`evict`).

**Ran:**

- L1 (`leave()` by the detailed key), which passed before: now red.
- A new mutation where eviction ignores users: red.

**Side effects:** none; test only.

**Verdict:** resolved; the regression I described now fails.

#### F3: a failed detailed form left in the mid form, while the words said cheap form — resolved

**Read:**

- The warning at src/viewer/detail-layer.ts:260 and the header at :15-16 now say the object is drawn in its mid form where that is built. The behaviour itself is unchanged (:379).
- docs/design/spec.md:198 says the same, and that a failed form is never asked for again. The Detailed forms paragraph no longer says the object keeps its cheap form.
- src/viewer/detail-tiers.test.ts:138: a vessel whose detailed kind throws is drawn as `0:mid`, settled, failed 1, warned once with the exact text, and stays in its mid form at 6.2, 2.2 and 1.2 m. The failed form is asked for once.
- src/viewer/detail-layer.test.ts's three exact warning strings were updated to the new full text; they were not loosened.

**Ran:**

- A mutation that asks for a failed form again: red (asked 5 times against 1).
- A mutation with no mid form in place of a failed detailed one: red.

**Side effects:** only the warning's wording.

**Verdict:** resolved; the words match the behaviour, and a test holds both.

#### F4: 22874's lance taking it out of the layer under the Main floor's cut — resolved

**Read:**

- src/viewer/section-cut.ts:63, `opensUnderCut`: not `capsMesh`, and every material cut by the section.
- src/viewer/detail-layer.ts:40, `nearObjectOf`, used at :184. The near set reads `open` once, from the cheap piece's mesh.
- src/viewer/detail-near.ts:44 and :96 (`open`), and :111: an open object is near while its box's bottom is under the cut; a capped one is ruled by its top, as before.
- src/model/collection/armour/far.ts:9-12 (comment) and docs/design/spec.md:199 (The cut).
- The tests:
  - src/model/sight.test.ts:79 and :208-223. It asserts that the Main cut passes through 22874 alone, so the check is not empty, and that at every court grid point the set under the Main cut equals the set with no cut.
  - src/viewer/detail-near.test.ts:145, including the bottom-meets-the-cut edge, and :174, the random rounds with open objects.
  - src/viewer/detail-tiers.test.ts:225, with two sheet vessels and a capped one through the real layer and src/viewer/detail-testing.ts's sheet block.

**Ran:** four mutations, all red.

- The cut read by the box's top alone: red in sight, detail-near and detail-tiers.
- Bottom `>=` made `>`: red.
- Every cheap form read as open: red in detail-tiers through its capped vessel.
- The layer not passing `open`: red in sight and detail-tiers.

**Ran, rendering:** headless system Chrome over the DevTools protocol, on the RTX 4090 through ANGLE D3D11, at 1280×720 with `shot=1&noui=1`. Each view was taken with the same `cam=` and `cut=` on my own Vite server of 31dea3f (port 5397) and of 65fa8fb (port 5398). Scratch: review-35-landing1/render/{new,old}. The four views:

| View | Cut | Repaired page (31dea3f) | Pre-repair page (65fa8fb) |
|---|---|---|---|
| Through 22973's torso | 5.3 m | 22973 in detail and 22874 in mid: wanted 2, 85,144 triangles | both far forms: wanted 0 |
| Through the rider and the horse's neck | 6.1 m | 22874 in detail, 110,106 triangles | far form |
| Through the horse's body | 5.4 m | 22874 in detail | far form |
| Main floor, through the lance | 7.8 m | 22874 in detail, its lance clipped flat | far form, its square lance clipped |

**Side effects:**

- **The claimed one** (a hand cut through either armour now draws its detailed or mid form clipped, where it dropped to far): acceptable.
  - What the cut opens is what the far form already opened under the same cut. The plates are hollow shells with their inner faces lit, the shoulder and arm tubes are open rings, and the horse is an open shell seen from above.
  - In the detailed form the opening is smoother and finer. I saw no black holes, no z-fighting, and no stray inner geometry beyond what the far form showed.
- **A further one, cost only:** any cut whose plane lies between an armour's bottom and top keeps it near, even a cut a few centimetres over the platform. There the 110,106-triangle form is drawn for the last few centimetres of its hooves. This is within the budget, the spec says so ("the plane passing through it or not"), and nothing draws wrong.
- **Pre-existing, not introduced:** a cut through the horse's body shows it hollow in either form, by the far form's sheet design. That design reads better for a hollow armour than for a horse; it is a judgment for the owner, not a defect of this repair.

**Verdict:** resolved, with an acceptable side effect.

#### F5: the lance clearance test read only the detailed form and only vertices — resolved

**Read:**

- src/model/collection/armour/shaft-testing.ts (new, 120 lines). Each triangle is clipped into one-centimetre slabs across the shaft's axis, and the distance is measured exactly in the plane across the axis: zero when the axis passes through, else the nearest edge. The cull bound (nearest corner less longest side) is a valid lower bound.
- src/model/collection/armour/mounted.test.ts:106. It holds the reading on a fixture: a plate across a 1 cm rod reads -0.010, and a rail's edge 2 mm off reads 0.002, with every corner 0.5 m away. It then holds near, mid and far forms each clear by 5 mm or more.

**Ran:**

- Blinding the reading to an axis through a face: red, the plate reading 0.281 against -0.01.
- Swelling the mid and far lance by 3 cm: red at mid. This is the case the old vertex test of the detailed form passed.
- The test takes 0.99 s, well inside the 10 s headroom.

**Side effects:** none; a test helper imported only by the test. The clearances the worker reports (9.7, 19.9 and 17.9 mm) match my face sampling from the first review.

**Verdict:** resolved.

#### F6: stale counts and comments — resolved

**Read:**

- README.md:19 now says 93 placeholders.
- docs/design/spec.md:274 says "its 49 parts", and now also names the lance check and shaft-testing.ts.
- src/viewer/facts.ts:66-68 names the objects drawn in their mid forms.

**Side effects:** none.

**Note:** README.md:19 still says "Four pieces of the building's own fit-out" while the catalogue holds five fit-out records (22874 among them). That was already stale before this landing and is outside F6.

**Verdict:** resolved.

#### F7: AGENTS.md dropped facts — resolved

**Read:**

- AGENTS.md:116: shots "prints the revision, dirty flag, GPU and times".
- AGENTS.md:122: "`npm run audit:runtime` (`--omit=dev`) and `npm run audit:full` … at `--audit-level=high`".
- The other tightenings (the port-pool test named as "its test", the Deploy and "not in `verify`" notes) lose nothing an agent needs.

**Ran:** the conventions test's AGENTS.md size check passes on the copy; the file is 29,858 bytes with LF line endings.

**Side effects:** none.

**Verdict:** resolved.

#### Not run, per the brief

`npm run verify`, `npm run budgets` and Playwright; the worker reports both gates passing on 329a8a5, and 31dea3f changes AGENTS.md alone. My two Vite servers and Chrome were stopped by their process ids, and their caches stayed in scratch (none under the repository's node_modules/.vite-met).

## Findings and disposition

- F0 (minor), the spec's "never coarser" promise was unconditional and its precondition only a comment: fixed in `222dfe1`; the guarantees are stated in rank order and the court's shared reaches and mid forms asserted by name.
- F1 (minor), no test of a near step landing exactly on the budget: fixed in `9984de8`.
- F2 (minor), no test of the kept forms' use counts across tiers: fixed in `c84532e`.
- F3 (minor), a failed detailed form was said to fall to the cheap form but stays at its mid form: fixed in `ccf2b95` (warning, spec, test).
- F4 (minor), the lance lifted 22874's box past the Main floor's 7.8 m cut so the floor view drew it only far: fixed in `f2d875b`; an object whose cheap form the cut would not cap stays in the near set and is drawn clipped. Side effect accepted after the repair check's renders: a hand cut through an armour shows its detailed or mid form open, as its far form already was.
- F5 (minor), the lance clearance test read only the detailed form's vertices: fixed in `8e25877` (every form, every point of the other parts' triangles).
- F6 (minor), stale counts and a comment: fixed in `329a8a5`.
- F7 (minor), AGENTS.md's tightening dropped capture's dirty flag and `--omit=dev`: fixed in `31dea3f`.
- Left: a cut through the horse shows it hollow in any form (an owner's judgment, not new); README.md:19's "Four pieces" stands: it counts the building's own fit-out, and 22874 is a fit-out record of the catalogue but not part of the building.

## Verification

- `npm run verify` on `329a8a5`: 123 files and 969 unit tests, typecheck, lint, build and 131 e2e tests, all passing.
- `npm run budgets` on `329a8a5`: every budget held; ready 1,734 ms after navigation.
- `31dea3f` changes AGENTS.md only; `src/repo-conventions.test.ts` passes on it.

## Round outcome

Approved with eight minor findings, all fixed and confirmed by the repair check; shipped with this record.
