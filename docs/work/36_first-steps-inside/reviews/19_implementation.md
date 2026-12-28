# Review 19: implementation

## Target

Conversation, faces, hands and accessories in `src/life/` from the light bake at `d3e1770f488a5416a718cf728a266c83b821d77f` to `b5639b405040e184d0595fdf6d23c6697edb0480` and then to `68bccc9af8befa34cfe1bb3d6eac963bb29c4528`. The last revision also provided the failing run of `tests/e2e/doors.spec.ts` and its recorded door states. This review includes a correction to the description of two timeouts at `18de9e211999f17b0f9bf08628e61ea8938bf68d` in [review 15](15_implementation.md).

## Reviewers and coverage

Local reviewers inspected the changes and recorded evidence without making changes to the targets. The geometry review covered the hands and resting poses through `b5639b4`. The second review covered the eyes and expression from there to `68bccc9`, the third the draw slots at that revision. The timing review covers the earlier traces. The last two reports cover the transitions and the door. The reviewers did not rerun the browser suite. The external review remains unavailable for the reason in [review 5](5_implementation.md). The photographic comparison is separate.

## Reports

### shapereview104

### Visitor geometry review · `b5639b4`

The revised relaxed fingers, separate supporting grip and thigh-relative wrist placement improve contact while preserving the existing clasp tolerances (`body/hand.ts`, `rig/lap.ts`, `rig/clasp.test.ts`). The new `rig/fingertips.test.ts` reproduces the previous trouser penetration and checks actual posed triangles on steps and benches.

The recorded candidate passed 84 tests across 19 files. Phone checks found no surface intersections in 242 samples, with maximum measured pad gaps below 0.42 mm (`tmp/delivery/grasp105.log`).

**Residual risks.** Broader lap samples retained occasional crossings up to 1.1 mm. Visitor 25’s forward-leaning pose still shows roughly 18–27 mm of sleeve overlap with shorts and visibly suspended hands (`tmp/delivery/arc106.log`, lines 13 and 18). Motion between sampled poses remains less thoroughly covered.

### releaseeyes105

**Implementation review, `b5639b4..68bccc9`** — No high-severity defect found. `src/life/draw/eyes.ts:83–84` now blends prior convergence, resolving the discontinuity at the gaze boundary. `src/life/visitors.test.ts:99–148` integrates the proposed frame-level check for seated eye contact, held redraw, skipped poses and restart. `src/life/draw/expression.ts:29–39` gives speakers individual phrase timing, with corresponding asymmetric cheek lift and eyelid movement in `material.ts:64–70` and `surface-shader.ts:182–190`.

Residual risks include simultaneous phone-to-conversation transitions and eye contact when only the listener skips an update. The tests cover these mechanisms separately. Static review only, without rerunning tests or inspecting rendered frames.

### keptreview107

Approved `68bccc9` after static review. No blocking defects found. The accessory regression could also check hair identity, detail level, and disappearance during the camera turn. I ran no tests or browser checks.

### waitcheck107

One correction to review 15: Weston’s second navigation began 24.64 seconds into the test and took 2.09 seconds. Its readiness wait never finished. The two armour navigations totaled 11.23 seconds. These figures come from the existing Playwright traces.

### eyeshift109

Confirmed a one-tick gaze flicker. In tmp/delivery/addr104-grasp105.json (meet104.mjs, line 226 of grasp105.log), seed 31 visitor 32 remains in `talk` on ticks 378, 379, 380. His target is 31 → −1 → 31, iris x +1.188 → −1.366 → +1.764 mm and convergence .492 → 0 → .494 mm, eyelids open. crowd.ts:299–303 calls talk before nextAct resets p.who and p.talking at sim/group.ts:107–109 even when the new act is talk again. Only clear these when ending a previous talk or entering from a different act (`const continuing = p.act === 'talk' && act === 'talk'` before begin; existing kneel branch still clears talking). Better extract group sight assignment from talk and run it again after all nextAct calls only for changed groups, preserving RNG. Test ticks 378–380 on the real seed, p.who === 31 throughout, plus near-camera live eye convergence >0.45 mm. No change in the subsequent convergence patch for these previously zero prior values.

Two more real events in the same recording. Visitor 79 seed 1 steps 378→379 changes talk→photo while the phone is still 0.71 m downrange. Convergence goes .696→0 mm, the case moves ~23 mm and the eyes start to leave the friend. Visitor 131 seed 31 at 385→386 changes 130→129, pupils jump +2.450→−4.600 mm despite a ~0.13° head turn. The precise discontinuity is `Visitors.frame` using current p.act/who/glance even at share 0, where `doing` draws the prior pose. Probe the real bone rows at step 385 share 1 versus step 386 share 0 and at 378 share 1 versus 379 share 0. Same draw time should produce identical LIVE x/y/+4 even with the new target. Store previous/current close-look target with each `Person.record()` and blend both `meetEyes` corrections from the same pre-correction eye triplet across the share, independent of rendered frame count. This addresses switches and glances, apart from the one-step group defect.

### doorfact109

**Door review at `68bccc9`.** The warning was correct. The test confused initial door placement with the finished still. Visitors 57 and 58 straddle the north threshold at step zero, so the crowd holds that door open at −90°. The failed trace confirms only that door opened.

Keep the original URL and verify all doors start closed, then check the north door alone opens by capture readiness. Add the same malformed query with seed 2 to retain the all-closed check. The existing tests cover valid explicit overrides. I found no other conflicting door expectation. Read-only review, no test runs.

## Findings and disposition

- F19a (shapereview104) accepted. Check the inside of the elbow against the shorts and both hands against the knee before keeping a new leaning pose. The fingertip check does not cover sleeves.
- F19b (releaseeyes105 and eyeshift109) accepted. A speaker can lose the listener for one step when taking the next pose. Decide whom to look at after the acts change, leaving the order of the random choices intact. When changing listeners or reaching for a phone, test the end of one interval against the start of the next. Also check a picture in which the listener alone missed an update.
- F19c (keptreview107) accepted. Compare the identity and level of the hair with the rest of the outfit, including a turn away and back.
- F19d (waitcheck107) accepted. The 24.64 seconds in review 15 were the time since the start of the test at which the navigation started. The load took 2.09 s before the wait for readiness. The two navigations for the armour took 11.23 s together. Both tests still timed out.
- F19e (doorfact109) accepted. Check the initial drawing separately from the drawing after the people arrive. Keep the malformed value and all the closed-door assertions with a clear threshold. A valid explicit state still overrides both parties in a still.

## Verification

The earlier visitor source at `6a78ead` failed the new checks on the bridge of the nose, grey hair, a seated gaze and both camera lenses. The separate fingertip fixture reproduced the left fingers through the trousers. At `b5639b4`, 84 tests passed across 19 files, followed by lint, type checking and the build. In the phone study, both finger pads stayed within 0.42 mm of the case over 242 sampled poses. Gaps were measured against the surfaces. Tests using the relaxed grip cannot establish the position of a fingertip in the supporting grip.

The eye and expression changes reproduced two more failures before the repairs. At the last stage the tenth item of clothing, a pair of dark glasses, disappeared under the hair entry. The case failed before `68bccc9` and the last 68 checks in 14 files passed after the repair, with targeted lint, type checking and a build. The full run at that revision passed 1,936 unit tests in 295 files, type checking, lint and the build. Of 186 browser checks, 181 passed. The invalid door state, the cut and the walk prompt failed assertions. One staircase load ran out of its 20 s and the tour of the numbered galleries ran out of its 150 s.

Look under `tmp/delivery/` for `natural103.log`, `grasp105.log`, `arc106.log`, `line107.log` and `verify89.log`. In `portrait102-arc106/listening.png`, the woman's gaze has dropped toward her companion. In `joke.png`, the older man's grey hair joins over the ear but the boundary is still sharp. The mouth changes as he talks. The blue cap still looks moulded.

The door test read the north door alone open at −90° at frame 10 and the expected warning. In `threshold94-fitted94.json`, visitors 57 and 58 stand at Z −1.179 and −1.770 m on either side of the north leaves at −1.655 m. Their request has held since 116 steps before the start. Seed 2 has neither request. The new test at `645774b` checks both seeds, from the first frame through the drawing at rest. Both passed with the two existing checks on valid states.

## Round outcome

Keep the controls, face and hand work through `68bccc9`. The light bake is complete. The gaze between acts, the leaning pose and the full browser suite still need work.
