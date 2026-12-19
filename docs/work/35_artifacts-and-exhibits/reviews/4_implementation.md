# Review 4: implementation

## Target

- Reviewed revision: `f552d49e8876325f10dc1a29045afca1eb7713e8` (met); repairs checked at `d97dc95423e446d5a1820038c13426e68821b6c4`
- Scope: diff against `4f91054`: the armours' polished steel (work unit 35, 6(a) and 6(b)): detail.spec's speckle check read against a supersampled reference, the steel's roughness 0.22 and the gilt's 0.30, and the court the steel mirrors, `0338f72`..`f552d49` (3 commits); the repairs `9f7db5b`..`d97dc95` (7 commits); the repair check's notes, fixed after it, `52840d8` and `81830d2`
- Question: does the landing do what work unit 35's plan (the fourth checkpoint's 6(a) and 6(b)) and the spec's Page: Detail layer say, changing only how the armours' polished steel mirrors, without side effects or regressions, and are its gates real?

## Reviewers and coverage

- Tree mutation audit: PASS (the reviewer reported the working tree clean after both passes; the coordinator's git status was clean)
- **claude** (ABSTAIN, not run): the standalone CLI's login has expired since review 0, as in reviews 2 and 3.
- **codex** (ABSTAIN, not run): it refuses its two newest models for this ChatGPT account, and `gpt-6.1-terra` is at its usage limit until 2026-12-21, as in reviews 2 and 3.
- **reviewer agent** (REPORT): one fresh Claude Opus 5.5 agent with no part in the work, given the code and the question. Read-only in the tree; it ran `src/viewer/steel-environment.test.ts` and one scratch estimate of the court's and the room's cosine-weighted radiance outside the repo; no e2e.
- **repair check** (REPORT): the same agent, bounded to whether each repair resolves its finding without side effects; 8 unit test files (49 tests), and three.js r186's environment chunks read from `node_modules` with the room copy `roomReading()` prints; no e2e and no budgets.

## Reports

### Reviewer agent (verbatim)

### Review: work unit 35, 6(a) and 6(b), the armours' polished steel (origin/main..f552d49)

Reviewed: `4f91054..f552d49`, three commits: `0338f72` (detail.spec's speckle check read against a supersampled reference), `fbffc4d` (roughness 0.22 and 0.30, digests re-pinned), `f552d49` (the steel environment). HEAD has since moved to `ad8d64e`, which changes AGENTS.md alone; every source file read here is as at `f552d49`. Run: `npx vitest run src/viewer/steel-environment.test.ts` (3 of 3 green). Not run: e2e, budgets, the full gate (the caller ran them). One scratch estimate, the court's and the room's cosine-weighted radiance, outside the repo.

#### Verdict

Changes needed, small. The wiring is correct: the court is made before any material is attached, by the room's generator at the room's size (the blur and GGX programs and the ping-pong target reused), its scene disposed, the generator disposed after; three.js picks `material.envMap` over `scene.environment` with `material.envMapIntensity`, at the same cube-UV height, so the armours' programs keep their keys and the stand-ins link the programs the forms draw with; the far form and the patterned material take the same court at the same strength with the same 1.8 gain and shoulder, so no tone change at a swap; with no room reflections nothing is attached; nothing writes the meshes after the build. The speckle test still fails the faults it is meant to fail. But the change reaches surfaces it says it leaves alone, and two gate gaps leave its main outcome unchecked.

#### Material findings

##### M1. Each armour's non-steel surfaces, the horse among them, now take their image-based light from the court

Where: `src/model/collection/armour/far.ts:111`, `src/viewer/detail-material.ts:43`, `src/viewer/steel-environment.ts:98-106`; claims in `docs/design/spec.md:92` and `:201`, the `f552d49` message.

What is wrong: the flag is set on a material, but each flagged material draws the whole object: the far form is "the armour's open plates and its stand" (far.ts:9), and 22874's includes the horse's body (mounted.ts:394-397, roles coat, hair and hoof), saddle, velvet, leather reins and lance; 22973's includes its stand (`base`, #d8d2c4), the mannequin's felt and its velvet straps. The patterned material draws the same in the mid and near forms. In three.js r186 a MeshStandardMaterial's envMap supplies its diffuse light as well as its reflection (`lights_fragment_maps` `iblIrradiance`, added to `indirectDiffuse` in `RE_IndirectSpecular_Physical`). So every non-metal surface of both armours now gets its ambient light from the court at 1 in place of the room at 0.35. The spec and the commit say only polished steel changes, and the photograph readings in the commit are over the steel alone.

Failure scenario: a rough estimate of the cosine-weighted radiance (court from `steelRadiance` and its panels; room from RoomEnvironment's geometry, no interreflection) gives, per unit albedo, about 0.91 against 0.58 for a surface facing up (x1.6), 0.19 to 0.32 against 0.51 to 0.53 facing sideways (x0.35 to x0.64), and 0.044 against 0.19 facing down (x0.24). So the horse's flanks, legs and belly, the saddle's sides and the straps go darker, and the tops of the saddle and of 22973's pale stand go lighter. None of this is measured or recorded, and the four generic riders beside 22874 keep the room.

Suggested fix: decide which is wanted. Either (a) keep the court for the metal: leave `envMap` as the room and, in the shared `surroundingsLight`, take the indirect specular from the court through a sampler of its own (`textureCubeUV` at the same cube-UV size), weighted by metalness, so diffuse light stays the room's; or (b) accept it, and say so in the spec, steel.ts and far.ts ("every surface of an armour's forms, the horse's coat, stand and straps included, is lit and mirrors the court"), with a reading of 22874's coat and saddle and 22973's stand beside their photographs, as the steel was read.

##### M2. Past 2 m the speckle check no longer bounds what the frame shows, only what the reference does not

Where: `tests/e2e/detail.spec.ts:276-282` and `:297-299`; `docs/learning/gate-proofs.md:680-690`.

What it still catches: the fade removed is red, 0.071 and 0.104 against 0.03, recorded. A late fade (0.36 to 0.72, the old proof) gives blur 0 at 0.27 and 0.21 of a band, the same as no fade, so it is red too. A rewritten fade line is red through the served count, and the module counter makes it fail closed. `detail-layer.test.ts` pins the mixes that read `blur`, so the held line cannot quietly stop governing the bands. Misregistration can only raise the reading, since the reference's camera, forms, window and canvas are asserted equal to the frame's.

What is wrong: the measure excuses any speckle the 4x reference shares, and nothing bounds the reference's own share or the frame's own share at 2.9 m and 4.5 m. The frame's own share is already 0.041 at 2.9 m, over the old ceiling of 0.03, and is printed but never asserted. The test was changed when the new environment failed the old bound; the new relative measure is sound for aliasing, but the absolute ceiling went with it.

Failure scenario: a later change that adds pixel-scale contrast that survives a 4x4 box filter: band means darkened against the plate (thin bands at 6 m reading as dark strokes, the complaint that started this check), narrower or brighter openings or lamps in the court, or noisier normals on the forms. The frame and its reference then both speckle at, say, 0.10. `added` stays near 0.016, and the test passes a breastplate that reads speckled at the distance it guards.

Suggested fix: keep a ceiling on the frame's own share past 2 m, set from today's readings with margin (for example at most 0.06 at 2.9 m and 0.03 at 4.5 m), or on the reference's share (for example at most 0.05). Add a red proof (the court's openings narrowed, or a band mean darkened) and update the spec sentence.

##### M3. Nothing fails if the page stops giving the armours the court

Where: `src/viewer/viewer.ts:81-85`, `src/viewer/environment.ts:147-155`; `src/viewer/steel-environment.test.ts:7-8` (the coverage claim).

What is wrong: the unit test calls `mirrorSteel` itself on the timeline's and the layer's materials, and `detail-walk.test.ts` checks only that main.ts calls `viewer.attach(detail.materials)`. No test reaches `Viewer.attach`'s body or `createEnvironment`'s `steel`. The test header says the drawing is "held in the browser by tests/e2e/detail.spec.ts's readings of the armours", but those readings pass either way.

Failure scenario: delete `mirrorSteel(all, this.env.steel)` from `Viewer.attach`, or make `createEnvironment` return `steel: null`. npm test stays green. detail.spec stays green: its frame-only share falls toward the room-lit 0.006 to 0.007, and 2 m stays about 0.115. The digests and the walk's program count are unchanged. The armours go back to pale mirrors with every gate green.

Suggested fix: a real-runtime check. For example, publish the environment the armours' materials mirror as a fact (the far material's and the layer's `envMap?.name`) and assert `'steel-environment'` in detail.spec where room reflections are on. Or assert a reading over the breastplate that only the court gives (its p50 fell from 0.59 to 0.44 by the commit's own numbers). At the least, add a source check of viewer.ts as detail-walk.test.ts does for main.ts, and correct the header's claim.

#### Minor findings

- m1. `src/viewer/detail-material.ts:43` flags the plain `detail-form` material too. Both registered kinds are patterned (`src/build/form-kinds.ts`), so it draws nothing today, but it lacks the 1.8 gain and the shoulder (`detail-material.ts:56`). A future plain kind (a sculpture's form, say) would mirror the steel court, and an armour drawn by it would change tone at its swap. `steel-environment.test.ts:81-84` requires every layer material to be steel, which fixes this in place. Suggest flagging only the patterned material, or flagging by kind, and keying the test on the material that draws each armour's forms.
- m2. "links no program of its own" (`steel-environment.ts:26-27`, `environment.ts:152`, `spec.md:201`, the `f552d49` message) is not literally true. The court's sphere (MeshBasicMaterial, vertex colours, BackSide) and its panels (MeshBasicMaterial, FrontSide) are programs the room's pass never linked, since the room uses Standard and Lambert materials and the background box is BackSide without vertex colours. What it shares is the PMREM's blur and GGX programs. Both are cheap, and the 32 to 47 ms includes them; reword as "no PMREM filter program of its own".
- m3. At 4.5 m the reference canvas is 5120 x 2880 (14.7 MP), over contact shading's `MAX_PIXELS` (3840 x 2160, `src/viewer/contact-shading.ts:146`). So the reference is drawn on the direct path without the SSAO the 1280 x 720 frame has, and costs about 0.5 GB with 4x MSAA and `preserveDrawingBuffer`. This only adds frame-only speckle, so it is not lenient, but the reference there is not "the page opened again" as the spec says. Supersampling 3x at 4.5 m (exactly `MAX_PIXELS`, so contact shading stays on) keeps one path; otherwise say so in the spec.
- m4. Stale wording: `src/model/collection/armour/metal-light.ts:4` and `:9` ("the room's reflection raised", "How much more of the room polished steel reflects") and `far.ts:12` ("the room's reflection raised") now describe the court at 1.

### Repair check (verbatim)

### Repair check of review 4: armour-2's fix commits ad8d64e..d97dc95

Reviewed at HEAD 6836c25. The two commits after d97dc95, d3589e7 (AGENTS.md) and 6836c25 (docs/work/35 plan), change no source and are outside this check. The working tree was clean.

Runs: `npx vitest run` on src/viewer/steel-environment.test.ts, detail-walk, detail-layer, detail-tiers, repo-conventions, facts, environment and armour/kit: 8 files, 49 tests, all passed. No e2e and no budgets were run, as instructed. I read three r186's `envmap_physical_pars_fragment` and `lights_fragment_maps` from node_modules and printed the room copy `roomReading()` produces.

#### Verdict

Approve with minor notes. Each of the 4 material and 4 minor findings is resolved. No fix adds a material defect. Three minor items stay open: one in the test (a gap in M3's facts) and two in the docs.

#### Per finding

**M1 (non-steel surfaces of the armours lit by the court): resolved.**

The rewrite does what it claims.
- The room copy renames `getIBL*`, `envMapIntensity` and `envMap`. The only names it leaves shared are the local `envMapColor` and the uniform `envMapRotation`. That uniform holds the material's own rotation, the court's, not `scene.environmentRotation` (see open item 4).
- The cube-UV defines come from the court's height. Both PMREMs are 256, and `mirrorSteel` throws if the two heights differ. Every define three derives (texel width and height, max mip) follows from the height alone, so one check covers the layout.
- The guard throws, naming the missing piece, if either replaced line is not in `lights_fragment_maps` exactly once, or if either anchor is not in the material's shader exactly once. The pars chunk's contents are not guarded. A three.js change there would still turn the unit test red: its `sampled` regexes read the installed chunk.
- `metalnessFactor` is in scope where the radiance line sits. With smoothstep at 0 or 1, `mix` returns the room's or the court's sample exactly. That fits "the same to the byte" for the coat.

Pattern metalness: no fragment lands in 0.40–0.55 today.
- `inside` and `gilt` are steps, so `etchGilt` is 0 or 1 everywhere except at a strewn figure's anti-aliased edge.
- No palette sets `etched: 'gilt'` or `'strewn'`; only mail is set. So `etchGilt` is 0 on every current armour, and `PATTERN_METALNESS` reduces to the vertex's own value.
- The sculpt loft keys plain vertices by role (`sculpt.ts` `plainVertex`), so no triangle mixes two finishes.
- The horse kit's finishes are 0.25 to 0.35.
- A gilt or strewn etching on a metal role only mixes toward 0.9 and stays metal. A fragment could reach the band only if such an etching were put on a non-metal role: latent and unphysical, so not an item.

No load-order or leak problem: the change adds only uniform references to the existing room texture. The determinism contract is untouched, since uniforms are written and meshes are not. Far, mid and near forms take the same irradiance and radiance lines, so no tone change at the form handover.

**M3 (nothing failed if the page dropped the court): resolved for both named drops, with one minor gap (open item 1).**
- `Viewer.attach` without `mirrorSteel`, and `createEnvironment` returning `steel: null`, each read court 0 and room 0. detail.spec expects 2 and 2, so both are red.
- Dropping `viewer.attach(detail.materials)` in main.ts reads court 1 and room 1: red in detail.spec, and in detail-walk.test.ts too.
- Dropping `roomIrradiance` from either material's `onBeforeCompile` is red in the unit test's linked-shader reading. So is `mirrorSteel` not setting the room uniforms, or giving the room's sampler the court.

**M2 (no ceiling on the frame's own share past 2 m): resolved.**
- Ceilings: 0.06 at 2.9 m and 0.03 at 4.5 m, against readings of 0.048 and 0.015.
- Red proof: band means a fifth darker read 0.110 and 0.045, red at both ceilings. The added share for that plant was 0.027 and 0.021, so the old measure alone would have passed it.
- Both bounds can only tighten the gate, so the fade-removed proofs of 0338f72 still hold.
- A brighter court passing at 0.041 and 0.023 is recorded honestly. It is not a speckle defect: it reads lower at 2.9 m than the frame does today.

**m1 (plain detail material flagged): resolved.**
- Only the patterned material is polished steel now. The unit test keys each armour's mid and detailed forms on the material its kind takes, and requires the layer's polished steel to be exactly those materials.
- Program-cache keys stay distinct ('met-detail-form' and 'met-detail-form-patterned'), so no program is shared between a modified and an unmodified material.

**m2 (wording "links no program of its own"): resolved.** The text now says "no PMREM filter program of its own" plus "two cheap ones" for the sphere and panels. That is accurate: one vertex-coloured MeshBasic program and one plain MeshBasic program.

**m3 (4.5 m reference over contact shading's limit): resolved.**
- 3× gives 3840 × 2160, exactly `MAX_PIXELS`. Contact shading turns off only when the pixel count is greater (`contact-shading.ts:184`), so the reference is drawn on the frame's path.
- The new assertion uses `<=`, which matches that comparison.
- The box filter in `readWindow` is generic in `s`; with s = 3 the canvas divides to 1280 × 720 exactly.

**m4 (stale "room's reflection" wording): resolved** in metal-light.ts, far.ts and detail-pattern.ts. The phrases left in the tree are accurate.

#### Open items (all minor)

1. **minor: `src/viewer/viewer.ts:90` (`Viewer.steelFacts`), with `src/viewer/steel-environment.ts:134`.**
   - What is wrong: `room` is counted against `this.env.steel`, the light the page itself built, not against the scene's live environment and strength.
   - Failure scenario: environment.ts hands the steel a room or a strength other than the scene's, for example `steel = {...}` moved above `scene.environmentIntensity = 0.35` (environment.ts:156-158), leaving `roomIntensity` at 1. detail.spec still reads room 2, and the unit tests pass with their own `lightOf()`. The armour's diffuse light would then be about 2.9× the rest of the page's, against the claim "at the room's strength, as every other material".
   - Fix: count `room` where `steelRoom.value === this.scene.environment` and `steelRoomIntensity.value === this.scene.environmentIntensity`.
2. **minor (docs): `src/build/steel.ts:3-5`.** The header still says "and so do the detail layer's materials". Since m1 only the patterned one carries the flag.
3. **minor (docs): `docs/learning/gate-proofs.md:716`.**
   - The M1 entry says the detail-material drop is red "for "detail-form"". That was proven before m1 (8297194). On the tree as pushed the red names "detail-form-patterned".
   - Similarly, `docs/design/spec.md:92` says polished steel mirrors the steel environment "in place of the scene's room". Since M1 that holds only for the reflections of its metal finishes; the Detail layer section it points to states this correctly.
4. **minor (latent, no action needed now): `src/build/steel.ts:64` (`roomReading`).** The room copy samples with `envMapRotation`, which three sets from the material's own `envMapRotation` because the material has an `envMap`. Everything else reads the room through `scene.environmentRotation`. Both are identity and the page sets neither; if one is ever set, the steel's room light turns away from the room's. A comment in `roomReading` would cover it.

## Findings and disposition

- M1 (material), each armour's non-steel surfaces, the horse's coat among them, took their image-based light from the court: fixed in `9f7db5b`. Every armour material takes its diffuse light from the room at the room's strength, through a sampler of the room's PMREM of its own (`src/build/steel.ts` `roomIrradiance`), and mirrors the court only where its finish is metal, metalness 0.55 and over, and the room where it is 0.40 and under; a unit test holds every finish of every placed armour, in each of its forms, outside that band, and five red proofs hold the rest. The band went past the coordinator's instruction, which moved the diffuse light alone: with only that, 22874's coat (metalness 0.25) still mirrored the court and read 7.7% darker. The coordinator kept it: from its card's view the coat reads as before the landing, a mean of 0.1158 over 49,854 pixels at `4f91054` and at `d97dc95`.
- M2 (material), nothing bounded the frame's own speckle past 2 m: fixed in `090eeb6`, at most 0.06 at 2.9 m and 0.03 at 4.5 m; its red proof, the bands' means a fifth darker, reads 0.110 and 0.045, which the added share alone (0.027 and 0.021) would have passed.
- M3 (material), nothing failed if the page stopped giving the armours the court: fixed in `6093c0a`. `window.__met.steel` publishes the polished-steel materials the page draws and how many mirror the court and take the room's light, and detail.spec holds `{reflections: true, materials: ['collection-armour', 'detail-form-patterned'], court: 2, room: 2}`; both drops the review named read court 0 and room 0.
- m1 (minor), the plain detail material flagged: fixed in `8297194`. m2 (minor), "links no program of its own": fixed in `73fd5c2`. m3 (minor), the 4.5 m reference over contact shading's limit: fixed in `426df65`, 3x there, asserted within `MAX_PIXELS`. m4 (minor), "the room's reflection": fixed in `d97dc95`.
- The repair check's first note (minor), the fact's room counted against the light the page built rather than the scene's own: fixed in `52840d8`; the steel given the room at strength 1 where the scene's is 0.35 now reads room 0 in detail.spec, planted and undone, and a unit case holds the rule.
- Its second and third notes (minor, records) and its fourth (latent, the room copy turned by the material's `envMapRotation`): fixed in `81830d2`, comments and records only; M1's red for the detail material proved again after m1, now for "detail-form-patterned".
- The repair check's verdict counts four material findings; the review had three, M1 to M3.

## Verification

- `npm run verify` on `d97dc95` (the worker): 124 files and 975 unit tests, typecheck, lint, build and 132 e2e tests, all passing; detail.spec's speckle 0.111 at 2 m, and 0.015 and 0.009 speckled in the frame alone at 2.9 and 4.5 m (the frame's own share 0.048 and 0.015).
- `npm run budgets` on `d97dc95` (the worker): every budget held; the page ready 1,757 ms after navigation, the model's build 428 ms of it. `52840d8` changes only what `window.__met.steel` counts when read and `81830d2` comments and records, so neither can alter what a frame, the build or a test costs, and the budgets were not run again.
- `npm run verify` on `81830d2be452a8e14a8eefb4cb4e974d0e3e72e1` (the coordinator), the landing's final code: 124 files and 975 unit tests, typecheck, lint, build and 132 e2e tests in 11.6 min, all passing; detail.spec's speckle 0.111 at 2 m, and 0.015 and 0.009 speckled in the frame alone at 2.9 and 4.5 m (the frame's own share 0.048 and 0.015, the reference's 0.043 and 0.008); the page ready 1,949 ms after navigation.
- `ad8d64e` and `d3589e7` change AGENTS.md alone, which `src/repo-conventions.test.ts` passes at 30,000 bytes; `6836c25` changes the plan alone.

## Round outcome

Changes needed: three material findings and four minor, all fixed and confirmed by the repair check, whose four minor notes were fixed after it; shipped with this record.
