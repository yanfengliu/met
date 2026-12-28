# Review 18: implementation

## Target

Visitors on the steps, at an entrance and in the Great Hall. The owner asked for more realistic people on 28 December and named the SF, Airport and Night City projects as examples. The tested museum still makes its own people. No mesh, skin texture, code or motion from those three projects came across.

The base is `18de9e211999f17b0f9bf08628e61ea8938bf68d`. The two exact code reviews have retained patches against it. Under `tmp/delivery/`, `review-walk101.patch` (SHA-256 `b01f7eefbe6a5c6b5611978a0404f6d5794882ebf63545121c4a5c587c6f2b90`) contains the 41 changes in `timed-grasp99/src/life/`. `review-pupil101.patch` (SHA-256 `463b8466448d33dab72b92be4b8a1598cc39921e4aa080ebd10fb0d565080913`) includes the six later files in the posing and expression trials `photo100` and `speak100` along with their tests. See the adjacent JSON files for individual sources and hashes. Each patch includes new files. Later repairs have separate evidence.

## Reviewers and coverage

Three local agents reviewed work they did not make. They could read the source, logs and images. The first two reviewed the first patch. The third reviewed the second. The first checked simulation and the crossing trace. The second checked geometry and three pairs of images. The third checked the gaze, clock, shader and camera code. They did not run builds. See [review 5](5_implementation.md) for why the external review did not run. These reviews are separate from the blind photographic comparison.

## Reports

### Waiting at a crossing (arrival82)

**P2 – A waiting walker can enter a full lane.** `sim/walkers.ts:148–158` allows residual speed and steering after a denial. `sim/permits.ts:73–78` then grants a pass to anyone inside. The saved trace shows three occupants in the hall at ticks 360–525 and on the plaza at 2175–2190 and 2685–2745. At 360, walker 69 was inside by 1 mm, waiting without a pass.

Guard unpermitted boundary crossings through movement and collision correction while retaining lateral movement and visitor priority. Test diagonal approaches with `Walkers` and `Permits` together. `crowd.test.ts:109–137` currently checks average occupancy.

The relevant candidate hashes match the trace log. The baseline had the same underlying risk. No other material findings from this read-only review.

### Seams and hair (absorb56)

- **Medium** — `hair/shell.ts:86–94` shortens loose hairs but still computes their bone weights and normals from the original row. `hair/drape.ts:56–62` uses height to blend head, neck and torso motion. Loose strands can separate from longer hair when the head turns. Sample the weights and normals at the shortened position and check both near LODs in motion.
- **Low** — `hair/locks.test.ts:12–15` gives every haircut the `soft` skull, including `tousled` and `mop`. Use `FACES[style.on]` so coverage checks exercise the actual hairlines.

The three native `glove99` pairs show cleaner cuffs and phone contact. They don’t verify the final `grasp99` grip adjustments. No additional blocking issue found in the face, sleeve, hand or atlas changes. Performance and motion remain unverified.

### Screen and subject (admit75)

- **Camera aim** can drift from the subject. `rig/framing.ts:30–32` uses only the head rotation, which `sim/manners.ts:101–110` deliberately reduces. A 1-radian horizontal target leaves the camera about 9° off. `draw/eyes.test.ts:35–55` checks the eyes against the phone, leaving the subject’s bearing untested.
- **Convergence** uses a fixed half-eye spacing in `draw/eyes.ts:51`. Scale it by the posed head’s X-axis length to match `rig/skin.ts:219`.
- **Coverage** omits maps and intermediate two-hand transitions. `draw/expression.test.ts:8–13` also uses identical clip and blink times, so it cannot detect a clock mix-up.

The texture layout, clock use, and visible/shadow deformation look consistent. The hair vertex programs retain an unnecessary face branch in `draw/material.ts:56–69`. GPU cost and animation continuity remain unverified. Read-only review, no builds or tests.

## Findings and disposition

- F18a (arrival82) accepted. Check the actual path through the lane edge after the solver has kept apart people who meet. Keep the direction along the edge, and give the player room to move.
- F18b (absorb56) accepted. Sample both the normal and the influence of the neck at the final position of the loose hair. Check each cut on its intended head.
- F18c (admit75) accepted. Turn the camera toward the subject with the share of the turn that the eyes take as well as the head's. Limit how far an arm reaches.
- F18d (admit75) accepted. Take the scale across the eyes from the drawn head. Check both rays against the actual handset, including during a change of stance.
- F18e (admit75) accepted. Change the time of the blink independently of the clip in the speech check. Omit the face calculation in both hair programs.
- F18f (admit75) accepted for measurement. Measure time taken by the simulation and drawing separately. Inspect a person speaking beside a listener and check the change of detail while a visitor turns.

## Verification

On the test landing at seed 31, step 381, the first reader held the phone 89 mm in front of her eyes and 433 mm below them. The angle between the pupils' direction and a ray from between the eyes to the centre of the handset was 41.3°. The first adjustment to the arms and gaze brought the phone 230 mm forward and gave 0.08° at this instant. Median error in 1,178 fully held one- and two-handed poses was 0.7°. The figure still looked over the phone in some camera poses and a fingertip came through the glass. See `glance97-combined94.json`, `glance97-sight98.json` and `visits97-sight98/profile.png`.

The first fitted grip failed both figures. The largest hand allowed 4.35 mm between one pad and the case where the test requires 4 mm. In the distant figure a small thumb cut through the display. Moving the index pad and keeping the thumb's bend at all three distances passed the two checks with unchanged thresholds. `grasp99.log` records 28 passing tests including the two hands, cuffs and faces, then lint and typecheck. This run preceded the changes to how the second hand steadies the phone.

Walker 96 waited more than 43 s in a sample of seed 31. Requests from people with smaller numbers kept taking the next free place. Giving it to the earliest eligible walker brought them across by step 1,200, but left the defect in F18a. The first shoe sweep found 147 points of contact across the sampled steps. After adding room for a stride in single file it found none. The separate restart test caught four numbers belonging to an earlier foot position on a mark now meant for a body. Clearing those numbers whenever a different shadow takes the place restored the same data after restart. See `stride98.log` and `sight98.log`.

The next trial (`focus101.log`) passed all 82 checks in twenty files, lint, type checking and a production build. The median angular miss for 562 single-handed readings was 0.7°, with 1.5° at worst. For 618 readings with both hands the figures were 0.9° and 2.6°. In 540 posed photographs the screen centre was 240 to 305 mm ahead of the eyes, with a median error of 0.7° and worst of 3.4°. The second hand steadied a phone with its thumb, but looked disconnected from the rear in the shot taken near the desk. Two people there held their cameras almost identically.

The six alternating bursts at 1600 × 900 in `ab102.log` compared the earlier build of `18de9e2` and this visitor trial. The least summed times of the passes, in milliseconds, were 10.67 and 10.81 on the landing, 13.31 and 12.33 from the avenue, 14.49 and 15.00 looking north in the hall and 16.48 and 15.45 toward the doors. These minima are from different frames. They measure the visitor change in a full scene, not the complete cost of adding the crowd.

The combined visitor and pavement version in `join102.log` passed 93 tests across 24 files, typecheck, targeted lint and the build. The simulated shoe sweeps found no contacts over the first 540 steps of seeds 1, 2, 7 and 31. Across seven 3,000-step runs the worst incursion into a seated visitor's reserved space was 4.78 mm at seed 18, measured with discs swept along the legs. The closest visitor spent 1,155 consecutive steps below 0.1 m/s in seed 26. Waiting and standing still are allowed. A geometric check alone cannot tell whether a wait makes sense. The pictures in `portrait102-join102/` include the listener at step 366, two close views of the speaker at step 225 and two seated people 22 steps apart in time. Their mouths move. One visitor looks past a companion.

## Round outcome

Keep the circulation, poses, eyes, hair and clothing through `6a78ead`. Check the alignment of the eyes during a conversation, the gap beside the phone and the long fingers on the seated figure. Measure the cost of making, posing and rendering the visitors against a pinned source copy. The timing checks and the change of detail in F18f remain open.
