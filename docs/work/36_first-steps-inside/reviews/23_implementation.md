# Review 23: implementation

## Target

How the visitors dress, move and talk on the steps and in the Great Hall. The clothing review used the seven proposed files in `style125.log`. The walking review used the fifteen files in `tryhinge125`, before the extended descent check. The folded arm review compared the proposed poses against `f87cc92`. The gesture and hair review used `185ec510247b86d792112d1a3750a9215c7bf727`.

## Reviewers and coverage

Five independent local readers used the source, measurements and existing pictures. The checks below distinguish the proposed changes from the later repairs. The visual references included the conversation in Night City's `friends.jpg`. External source review remained unavailable under the earlier permission decision.

## Reports

### outfits125

No blocking wardrobe issues. All seven files match the hashes in `style125.log`, which reports 123 passing tests. The brighter jacket and darker trousers read distinctly outdoors. The cuffs and waist trim stay aligned as the visitors gesture and raise their phones in the sampled frames. One coverage gap remains. `wear/piping.test.ts:26–36` checks the closest mesh only. I didn’t verify cap seams or under-jacket necklines through detail transitions. This was a read-only review of existing captures and code.

### treads126

No release blocker found in the walking changes. All 15 reviewed files match `tryhinge125`, where 60 visitors cleared the doorway in 58.2 seconds. Six seeds recorded zero violations across 9,188,979 standing-foot samples. **Medium** — `sim/heel.ts:27` reduces heel lift at low walking speeds. Seed 1 visitor 66 still reaches 34.7° and 39.2° at steps 1948 and 2080. Inspect these poses before claiming all ankles stay above 45°. **Low** — `sim/retreat.test.ts:19–23` checks heading and distance. Add a check that each foot stays on its own side of the hips. The original descent fixture failed because its time window missed the step. I didn’t run the extended fixture, browser checks, or performance gates.

### fold127

**Priority fix** — `cast/dress.ts:163` gives trench coats the jacket pose. Seed 1 visitor 118 starts with folded arms. The matching synthetic profile shows a 26.8 mm sleeve overlap. Visitors 60, 64 and 119 can also wear that pose. Among 38 eligible clothing and build combinations, only the three trench profiles crossed forearms at both tested detail levels. A separate trench pose and a sleeve-mesh regression would address the largest issue. The current test checks bone spacing and misses it. I checked the candidate against `f87cc92`, the geometry logs and eight seeded starts. No files changed or browser tests run.

### elbow132

At `185ec51`, the standing gestures work. In `meeting.png` and film frames 035 and 239, the speaker leads with one hand while the other relaxes. That’s closer to Night City’s `friends.jpg`, though the gestures stay lower and the fingers look uniformly curled. Across 414 samples, matched wrist heights and reaches fell from 414 to zero. Peak wrist movement fell from 43 to 40 mm per frame.

The main giveaway is the green-shirted speaker’s **right elbow**, screen left. A flat outer corner and pinched inner crease are visible in both versions. In `body/hand.ts`, try concentrating the existing `bareArm` mesh rings within 55 mm of the elbow, preserving the cuff, wrist and shared rig. Check both arms for inverted triangles through a full bend.

In `joke.png`, grey roots look subtly softer. Median transition width grew from 1.74 to 5.24 mm. The temple still has a distinct triangular peak.

### footcheck134

No blocker at `7dfe375e48524fe84111136a403f0765c17b907e`. All ten changed files match `break133.log`, which records 128 passing tests. The two one-minute trials peaked at 4.7 mm of step penetration and reached a minimum paused ankle angle of 46.7°.

- `rig/folded.test.ts:85–108` checks sleeve crossings only. The close-up of visitor 118 shows a small gap beneath the elbow. `chest132.log` gives the round trench coat a 3.6 mm right-hand gap and the stout sweatshirt a 19.7 mm gap. Add a nearest-hand-to-sleeve check at both detail levels.
- `rig/roll.test.ts:27` assigns `highTop` independently of `shoeOf`. A regression in `cast/guise.ts:75` could bypass the boot clearance while this test stays green. Check a dressed boot and a low shoe through `shoeOf`.

I reviewed the diff, recorded results and four full-resolution stills. I did not rerun tests or inspect continuous motion.

## Findings and disposition

- F23a (outfits125) recorded as a limit. The near view showed the edges at the sleeve and waist. Check the collar and cap through changes of distance.
- F23b (treads126) accepted. In `3855db0` each foot stays on its own side when backing up and the heel lifts during a slow climb. In `10cb9b6` that lift can continue through a pause with one knee still bent. The descent test follows 2,250 steps of the clock, including a complete stop.
- F23c (fold127) accepted. In `344f589` the pose follows the cut of the sleeve and the depth of the torso. Folded arms in a trench coat have their own targets. Test both sleeves against each other after applying the skin weights to the cloth.
- F23d (elbow132) accepted. In `9db7d6a194860226dd8d81804e2de129658b4c11` the skin over an exposed elbow has more rings near the bend and fewer along the straight. The inside of the bend takes the turn over a longer distance. The same reviewer provided a prototype and a test. The final weights came from a separate sweep.
- F23e (footcheck134) accepted for follow-up. Distinguish a hand gap from a crossing. Check a dressed boot and a low shoe as well as the isolated soles.

## Verification

At seed 1, visitor 66 could stop with an ankle at 44.65° after the slow climb correction. In `tmp/delivery/holdrun131.log` the same check following the pause correction gave 49°. One other person stopped with an angle of 43.4°. Shifting the landing of a foot can change the route and timing of the next person. The sample at a particular tick is useful only alongside the check over all walkers.

At toe-off the side of a boot went 15.6 mm into the stone on a diagonal climb. Giving every shoe the same extra clearance cost the test crowd one passage through the door. In `7dfe375` the high boot and the low shoe have separate limits. In `break133.log` all 128 checks passed. In `checksteps133.log` one minute each with seeds 1 and 11 gave 709,284 walking ankle samples and 8,847 more on the flight at rest. The smallest angles were 51.4° and 46.7°. The greatest penetration of a step was 4.7 mm. The two-minute trial of seed 1 kept 1,512,668 standing samples within the foot, pivot, slip and sink limits.

`chest132.log` and the repeat after the elbow change in `outfit134.log` each cover 38 eligible combinations of build and garments at each of the two closer detail levels. None of the opposite forearms cross. Hand and body contacts are approximate. Some hands compress a sleeve by up to 8.8 mm and others miss by up to 23.1 mm. The two views of the trench coat in `camera-fold132` show the finger gap. The arms no longer close through each other.

In `groupCheck131.log` two free speakers in the first 21 seconds with seed 1 went from matching both wrist heights and reaches within 11 cm in all 414 samples to none. The full speech sample in `exchange130.log` includes 49 visitors, some still using both hands. The comparison pictures keep the light, camera and instant fixed.

At 90° the old bare arm turned triangles inward on both figures. In `angles134.log`, case 19 passed through 120° on both sides, including folded arms, speech and a phone pose at all three detail levels. Forced bends at 135° and 145° still turn 16 triangles across those levels. In `arms134.log` the two new tests first failed at triangles 160 and 288. All 130 checks then passed, along with lint, type checking and a production build.

## Round outcome

Keep the longer heel lift, boot clearance, coat pose and rounded elbow. The elbow of the green dress in `portrait102-arms134/meeting.png` no longer has a sharp corner on each side. The hands and the temple still show the limits of the model.
